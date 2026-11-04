import { z } from 'zod';
import { parse as parseJs } from 'acorn';
import { parse, serialize, type DefaultTreeAdapterMap } from 'parse5';

export const questionSchema = z.object({ question: z.string().min(1).max(300), options: z.array(z.string().min(1).max(150)).min(2).max(4) });
export const projectPlanSchema = z.object({ title: z.string().min(1).max(120), brief: z.string().min(1).max(6000), questions: z.array(questionSchema).max(10) });
export const filePathSchema = z.string().max(180).regex(/^(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_.-]+\.(html|css|js|json|svg|txt)$/).refine(p => !p.includes('..'), 'Ruta no válida');
export const projectFileSchema = z.object({ projectId: z.string().uuid(), path: filePathSchema, content: z.string().min(1).max(350000) });
export type ProjectFiles = Record<string, string>;
export type ProjectQuestion = z.infer<typeof questionSchema>;
export function requireApproval(approved: boolean) { if (!approved) throw new Error('Primero acepta el plan de la web.'); }
export function assertProjectSize(files: ProjectFiles) {
  if (Object.keys(files).length > 40 || new TextEncoder().encode(JSON.stringify(files)).length > 2_000_000) throw new Error('El proyecto alcanzó su límite; simplifica los archivos.');
  for (const [path, content] of Object.entries(files)) {
    filePathSchema.parse(path);
    if (/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|\b(?:sk_live_|sk-proj-|gsk_)[A-Za-z0-9_-]{16,}/.test(content)) throw new Error('No incluyas claves privadas en los archivos.');
  }
}
function resolvePath(from: string, ref: string) { return new URL(ref, `https://project.invalid/${from}`).pathname.slice(1); }
type Node = DefaultTreeAdapterMap['node'];
function visit(node: Node, fn: (el: DefaultTreeAdapterMap['element']) => void) {
  if ('tagName' in node) fn(node);
  if ('childNodes' in node) for (const child of node.childNodes) visit(child, fn);
}
export function checkProject(files: ProjectFiles) {
  const errors: string[] = [];
  if (!files['index.html']) errors.push('Falta index.html.');
  for (const [path, content] of Object.entries(files)) {
    if (path.endsWith('.js')) { try { parseJs(content, { ecmaVersion: 'latest', sourceType: 'module' }); } catch (e) { errors.push(`${path}: ${e instanceof Error ? e.message : 'JavaScript inválido'}`); } }
    if (path.endsWith('.html')) visit(parse(content), el => {
      const ref = el.attrs.find(a => a.name === 'src' || (el.tagName === 'link' && a.name === 'href'))?.value;
      if (ref && !/^(?:https?:|data:|#|\/\/)/.test(ref) && !files[resolvePath(path, ref)]) errors.push(`${path}: falta ${ref}`);
      if (el.tagName === 'script' && !el.attrs.some(a => a.name === 'src') && !el.attrs.some(a => a.name === 'type' && !['module','text/javascript'].includes(a.value))) {
        const source = el.childNodes.map(n => 'value' in n ? n.value : '').join('');
        try { parseJs(source, { ecmaVersion: 'latest', sourceType: 'module' }); } catch (e) { errors.push(`${path}: ${e instanceof Error ? e.message : 'JavaScript inválido'}`); }
      }
    });
  }
  return { errors: errors.slice(0, 20), checked: ['Sintaxis JavaScript', 'Archivo de entrada', 'Referencias HTML locales'] };
}
export function bundleProject(files: ProjectFiles, nonce = '') {
  const doc = parse(files['index.html'] ?? '<html><body>La web aún no está preparada.</body></html>');
  const escapeScript = (s: string) => s.replace(/<\/script/gi, '<\\/script');
  const dataUrl = (path: string) => {
    const bytes = new TextEncoder().encode(files[path] ?? '');
    let binary = '';
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return `data:${path.endsWith('.svg') ? 'image/svg+xml' : path.endsWith('.css') ? 'text/css' : 'text/javascript'};base64,${btoa(binary)}`;
  };
  visit(doc, el => {
    // Remove CSP/base directives from untrusted markup; our policy is inserted first.
    if (el.tagName === 'base' || (el.tagName === 'meta' && el.attrs.some(a => a.name === 'http-equiv'))) { el.tagName = 'template'; el.attrs = []; }
    if (el.tagName === 'script') {
      const src = el.attrs.find(a => a.name === 'src');
      if (src && files[resolvePath('index.html', src.value)]) {
        el.attrs = el.attrs.filter(a => a.name !== 'src');
        el.childNodes = [{ nodeName: '#text', value: escapeScript(files[resolvePath('index.html', src.value)] ?? ''), parentNode: el }];
      }
    }
    if (el.tagName === 'link' && el.attrs.some(a => a.name === 'rel' && a.value === 'stylesheet')) {
      const href = el.attrs.find(a => a.name === 'href');
      if (href && files[resolvePath('index.html', href.value)]) { el.tagName = 'style'; el.attrs = []; el.childNodes = [{ nodeName: '#text', value: (files[resolvePath('index.html', href.value)] ?? '').replace(/<\/style/gi, '<\\/style'), parentNode: el }]; }
    }
    for (const attr of el.attrs) if (['src','poster'].includes(attr.name) && files[resolvePath('index.html', attr.value)]) attr.value = dataUrl(resolvePath('index.html', attr.value));
  });
  const policy = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' blob: data:; style-src 'unsafe-inline'; img-src https: data: blob:; media-src data: blob:; font-src data:; connect-src 'none'; frame-src 'none'; object-src 'none'; form-action 'none'; base-uri 'none'">`;
  const monitor = `<script>const report=(message)=>parent.postMessage({type:'causa-preview-error',nonce:${JSON.stringify(nonce)},message:String(message).slice(0,300)},'*');addEventListener('error',e=>report(e.message));addEventListener('unhandledrejection',e=>report(e.reason));<\/script>`;
  return serialize(doc).replace(/<head>/i, `<head>${policy}${monitor}`);
}