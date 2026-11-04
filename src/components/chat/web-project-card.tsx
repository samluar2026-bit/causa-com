import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Link } from '@tanstack/react-router';
import { Settings2, X, Globe, Play, KeyRound, Trash2, Download, Pencil, Check, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { readWebProject, approveWebProject, publishWebProject, saveWebSecret } from '@/lib/web-project.functions';
import type { ProjectQuestion } from '@/lib/web-project';

export function WebProjectCard({ id, onContinue, busy }: { id: string; onContinue: (text: string) => void; busy: boolean }) {
  const read = useServerFn(readWebProject);
  const approve = useServerFn(approveWebProject);
  const publish = useServerFn(publishWebProject);
  const saveSecret = useServerFn(saveWebSecret);
  const { data: project, error, refetch } = useQuery({ queryKey: ['web-project', id], queryFn: () => read({ data: { id } }), refetchInterval: busy ? 2500 : false, retry: false });
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [preview, setPreview] = useState(false);
  const [settings, setSettings] = useState(false);
  const [saving, setSaving] = useState(false);
  const [slug, setSlug] = useState('');
  const [title, setTitle] = useState('');
  const [name, setName] = useState('');
  const [value, setValue] = useState('');
  const [renaming, setRenaming] = useState('');
  const [newName, setNewName] = useState('');
  const [runtimeErrors, setRuntimeErrors] = useState<string[]>([]);
  const [runtimeChecked, setRuntimeChecked] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);
  useEffect(() => { if (project) { setTitle(project.title); setSlug(project.publication?.slug ?? `web-${id.slice(0, 8)}`); } }, [project?.publication?.slug, project?.title, id]);
  useEffect(() => { void refetch(); }, [busy]);
  useEffect(() => {
    if (!preview) return;
    setRuntimeErrors([]); setRuntimeChecked(false);
    const listener = (event: MessageEvent) => {
      if (event.source !== frame.current?.contentWindow || event.data?.type !== 'causa-preview-error' || event.data.nonce !== '' || typeof event.data.message !== 'string') return;
      setRuntimeErrors(e => [...e, event.data.message.slice(0, 300)].slice(0, 10));
    };
    window.addEventListener('message', listener);
    const escape = (e: KeyboardEvent) => { if (e.key === 'Escape') setPreview(false); };
    window.addEventListener('keydown', escape);
    const timer = setTimeout(() => setRuntimeChecked(true), 2000);
    return () => { clearTimeout(timer); window.removeEventListener('message', listener); window.removeEventListener('keydown', escape); };
  }, [preview, project?.revision]);
  async function act(fn: () => Promise<unknown>) {
    setSaving(true);
    try { await fn(); await refetch(); } catch (e) { toast.error(e instanceof Error ? e.message : 'No se pudo guardar.'); } finally { setSaving(false); }
  }
  if (!project) return <p className="text-sm text-muted-foreground">{error ? 'No se pudo abrir el proyecto.' : 'Preparando el proyecto…'}</p>;
  const questions = project.questions as unknown as ProjectQuestion[];
  const files = project.files && typeof project.files === 'object' && !Array.isArray(project.files) ? project.files : {};
  const ready = typeof files['index.html'] === 'string';
  function envTemplate() {
    const content = '# Configura estos valores solo en un servidor privado.\n' + (project?.secrets ?? []).map(s => `${s.name}=\n`).join('');
    const url = URL.createObjectURL(new Blob([content], { type: 'text/plain' }));
    const a = document.createElement('a'); a.href = url; a.download = '.env.example'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return <section className="my-3 w-full min-w-0 max-w-xl rounded-lg border bg-card p-4">
    <div className="flex items-center justify-between gap-3"><div className="flex min-w-0 items-center gap-3"><Globe className="size-5 shrink-0 text-primary" /><h3 className="truncate font-semibold">{project.title}</h3></div><Button variant="ghost" size="icon" aria-label="Ajustes de la web" title="Ajustes de la web" onClick={() => setSettings(!settings)}><Settings2 className="size-4" /></Button></div>
    {!project.approved ? <div className="mt-3 space-y-4"><p className="text-sm text-muted-foreground">{project.brief}</p>{questions.map((q, i) => <fieldset key={i}><legend className="mb-2 text-sm font-medium">{q.question}</legend><div className="flex flex-wrap gap-2">{q.options.map(o => <label key={o} className="flex items-center gap-2 text-sm"><input type="radio" name={`${id}-${i}`} value={o} checked={answers[String(i)] === o} onChange={() => setAnswers(a => ({ ...a, [i]: o }))} />{o}</label>)}</div><Input className="mt-2" aria-label={`Otra respuesta ${i + 1}`} placeholder="Otra preferencia" onChange={e => setAnswers(a => ({ ...a, [i]: e.target.value }))} /></fieldset>)}<Button disabled={busy || saving} onClick={() => act(async () => { await approve({ data: { id, answers } }); onContinue(`Acepto el proyecto ${id}. Lee sus respuestas y crea los archivos necesarios. Comprueba la web antes de entregarla.`); })}><Check className="size-4" />Aceptar y crear</Button></div> : <div className="mt-2 space-y-3"><p className="text-sm text-muted-foreground">{busy ? 'Creando archivos…' : ready ? `${Object.keys(files).length} archivos preparados` : 'Plan aceptado'}</p>{ready && <><Button variant="outline" onClick={() => setPreview(true)}><Play className="size-4" />Vista previa</Button><p className="text-xs text-muted-foreground">{project.checks.errors.length ? project.checks.errors.join(' · ') : 'Sintaxis y referencias comprobadas.'}{runtimeChecked && (runtimeErrors.length ? ' Se detectaron errores en la vista previa.' : ' Sin errores detectados al abrir la vista previa.')}</p></>}{!busy && <Button variant="ghost" onClick={() => onContinue(`Continúa el proyecto ${id}. Lee los archivos y completa o corrige lo pendiente; comprueba el resultado.`)}>Continuar proyecto</Button>}</div>}
    {settings && <div className="mt-4 space-y-4 border-t pt-4">
      <div className="space-y-2"><label className="text-sm">Nombre de la web<Input value={title} onChange={e => setTitle(e.target.value)} /></label><label className="text-sm">Nombre del enlace<Input value={slug} onChange={e => setSlug(e.target.value)} /></label><div className="flex flex-wrap gap-2"><Button disabled={!ready || saving} onClick={() => act(() => publish({ data: { id, slug, title } }))}><Globe className="size-4" />{project.publication ? 'Actualizar publicación' : 'Publicar'}</Button>{project.publication && <><Button variant="outline" asChild><Link to="/web/$slug" params={{ slug: project.publication.slug }}>Abrir enlace</Link></Button><Button variant="ghost" onClick={() => act(() => publish({ data: { id, slug, title, remove: true } }))}>Retirar publicación</Button></>}</div></div>
      <div className="space-y-3 border-t pt-4"><h4 className="flex items-center gap-2 text-sm font-semibold"><KeyRound className="size-4" />Secretos privados</h4><p className="text-xs text-muted-foreground">Las claves no se incluyen en la web ni en las descargas. La conexión a una API necesita un servicio privado.</p>
        {project.secrets.map(s => <div key={s.name} className="flex flex-wrap items-center gap-2 rounded-lg border px-3 py-2"><KeyRound className="size-4 text-primary" /><span className="min-w-0 flex-1 break-all text-sm">{s.name}</span><span className="text-xs text-muted-foreground">Guardado</span><Button variant="ghost" size="icon" aria-label={`Renombrar ${s.name}`} onClick={() => { setRenaming(s.name); setNewName(s.name); }}><Pencil className="size-4" /></Button><Button variant="ghost" size="icon" aria-label={`Borrar ${s.name}`} onClick={() => act(() => saveSecret({ data: { id, name: s.name, remove: true } }))}><Trash2 className="size-4" /></Button></div>)}
        {renaming && <div className="flex gap-2"><Input aria-label="Nuevo nombre de clave" value={newName} onChange={e => setNewName(e.target.value.toUpperCase())} /><Button disabled={saving} onClick={() => act(async () => { await saveSecret({ data: { id, name: renaming, rename: newName } }); setRenaming(''); })}>Guardar nombre</Button></div>}
        <form className="space-y-2" onSubmit={e => { e.preventDefault(); void act(async () => { await saveSecret({ data: { id, name, value } }); setValue(''); setName(''); }); }}><Input aria-label="Nombre del secreto" placeholder="NOMBRE_DE_API" value={name} onChange={e => setName(e.target.value.toUpperCase())} required pattern="[A-Z_][A-Z0-9_]*" /><Input aria-label="Valor secreto" type="password" autoComplete="new-password" value={value} onChange={e => setValue(e.target.value)} required placeholder="Clave privada" /><Button type="submit" disabled={saving}>{saving ? <Loader2 className="size-4 animate-spin" /> : <KeyRound className="size-4" />}Guardar secreto</Button></form>
        <Button variant="outline" onClick={envTemplate}><Download className="size-4" />Plantilla .env sin claves</Button>
      </div>
    </div>}
    {preview && <div role="dialog" aria-label="Vista previa de la web" aria-modal="true" className="fixed inset-0 z-50 flex flex-col bg-background"><div className="flex h-12 shrink-0 items-center justify-between border-b px-4"><span className="truncate text-sm">{project.title}</span><Button variant="ghost" size="icon" aria-label="Cerrar vista previa" onClick={() => setPreview(false)}><X className="size-5" /></Button></div>{runtimeErrors.length > 0 && <div className="flex items-center justify-between gap-2 px-4 py-2 text-sm text-destructive"><span>La web tiene un error de ejecución.</span><Button disabled={busy || project.repair_count >= 3} variant="outline" onClick={() => { setPreview(false); onContinue(`Corrige el proyecto ${id}: errores reales de vista previa: ${runtimeErrors.join('; ')}. Comprueba el resultado.`); }}>Reintentar corrección</Button></div>}<iframe ref={frame} title="Web creada por Causa" sandbox="allow-scripts allow-pointer-lock" srcDoc={project.html} className="min-h-0 w-full flex-1 border-0" /></div>}
  </section>;
}
