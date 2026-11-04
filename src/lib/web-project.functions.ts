import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { assertProjectSize, bundleProject, checkProject, type ProjectFiles } from './web-project';
const idSchema = z.object({ id: z.string().uuid() });
export const readWebProject = createServerFn({ method: 'GET' }).inputValidator(idSchema).handler(async ({ data }) => {
  const { ownedProject } = await import('./web-project.server');
  const { project, supabase } = await ownedProject(data.id);
  const { data: publication } = await supabase.from('published_web_projects').select('slug').eq('id', data.id).maybeSingle();
  const { data: secrets } = await supabase.from('web_project_secrets').select('name').eq('project_id', data.id);
  return { ...project, publication, secrets: secrets ?? [], html: bundleProject(project.files as ProjectFiles), checks: checkProject(project.files as ProjectFiles) };
});
export const approveWebProject = createServerFn({ method: 'POST' }).inputValidator(z.object({ id: z.string().uuid(), answers: z.record(z.string(), z.string().max(500)) })).handler(async ({ data }) => {
  const { ownedProject } = await import('./web-project.server');
  const { project, supabase, userId } = await ownedProject(data.id);
  if (project.approved) return { ok: true };
  const { error } = await supabase.from('web_projects').update({ approved: true, answers: data.answers }).eq('id', data.id).eq('visitor_id', userId);
  if (error) throw new Error('No se pudo aceptar el plan.');
  return { ok: true };
});
export const publishWebProject = createServerFn({ method: 'POST' }).inputValidator(z.object({ id: z.string().uuid(), slug: z.string().min(3).max(60).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/), title: z.string().min(1).max(120), remove: z.boolean().optional() })).handler(async ({ data }) => {
  const { ownedProject, assertNoStoredSecrets } = await import('./web-project.server');
  const { project, supabase } = await ownedProject(data.id);
  if (data.remove) {
    const { error } = await supabase.from('published_web_projects').delete().eq('id', project.id);
    if (error) throw new Error('No se pudo retirar la publicación.');
    return { ok: true };
  }
  const files = project.files as ProjectFiles;
  assertProjectSize(files);
  await assertNoStoredSecrets(project.id, files, supabase);
  if (!project.approved || checkProject(files).errors.length) throw new Error('Primero completa y corrige la web.');
  const { error } = await supabase.from('published_web_projects').upsert({ id: project.id, slug: data.slug, title: data.title, files });
  if (error) throw new Error('No se pudo publicar; prueba otro nombre de enlace.');
  return { ok: true };
});
export const publicWebProjects = createServerFn({ method: 'GET' }).handler(async () => {
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const { data, error } = await supabaseAdmin.from('published_web_projects').select('id,slug,title,files').order('published_at', { ascending: false }).limit(100);
  if (error) throw new Error('No se pudieron cargar los proyectos.');
  const { data: counts } = await supabaseAdmin.rpc('public_web_project_counts');
  return (data ?? []).map(p => ({ id: p.id, slug: p.slug, title: p.title, html: bundleProject(p.files as ProjectFiles), visits: counts?.find(c => c.project_id === p.id)?.visits ?? 0, likes: counts?.find(c => c.project_id === p.id)?.likes ?? 0 }));
});
export const publicWebProject = createServerFn({ method: 'GET' }).inputValidator(z.object({ slug: z.string().max(60) })).handler(async ({ data }) => {
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const { data: project } = await supabaseAdmin.from('published_web_projects').select('id,title,files').eq('slug', data.slug).maybeSingle();
  if (!project) throw new Error('Esta publicación no está disponible.');
  return { id: project.id, title: project.title, html: bundleProject(project.files as ProjectFiles) };
});
export const reactToWeb = createServerFn({ method: 'POST' }).inputValidator(z.object({ id: z.string().uuid(), liked: z.boolean().optional() })).handler(async ({ data }) => {
  const { guestSession } = await import('./guest-session.server');
  const { supabase, userId } = await guestSession(true);
  const { data: published } = await supabase.from('published_web_projects').select('id').eq('id', data.id).maybeSingle();
  if (!published) throw new Error('Publicación no disponible.');
  const { data: existing } = await supabase.from('web_project_reactions').select('liked').eq('project_id', data.id).eq('visitor_id', userId).maybeSingle();
  const row = { project_id: data.id, visitor_id: userId, liked: data.liked ?? existing?.liked ?? false };
  const { error } = data.liked === undefined
    ? await supabase.from('web_project_reactions').upsert(row, { onConflict: 'project_id,visitor_id', ignoreDuplicates: true })
    : await supabase.from('web_project_reactions').upsert(row);
  if (error) throw new Error('No se pudo guardar.');
  return { liked: data.liked ?? existing?.liked ?? false };
});
export const saveWebSecret = createServerFn({ method: 'POST' }).inputValidator(z.object({ id: z.string().uuid(), name: z.string().max(100).regex(/^[A-Z_][A-Z0-9_]*$/), value: z.string().max(24576).optional(), remove: z.boolean().optional(), rename: z.string().max(100).regex(/^[A-Z_][A-Z0-9_]*$/).optional() })).handler(async ({ data }) => {
  const { ownedProject } = await import('./web-project.server');
  const { supabase } = await ownedProject(data.id);
  if (data.remove) {
    const { error } = await supabase.from('web_project_secrets').delete().eq('project_id', data.id).eq('name', data.name);
    if (error) throw new Error('No se pudo borrar la clave.');
  } else if (data.rename) {
    const { error } = await supabase.from('web_project_secrets').update({ name: data.rename }).eq('project_id', data.id).eq('name', data.name);
    if (error) throw new Error('No se pudo cambiar el nombre.');
  } else {
    const key = process.env['WEB_SECRET_ENCRYPTION_KEY'];
    if (!key || !data.value) throw new Error('Introduce una clave para guardarla.');
    const { encryptSecret } = await import('./web-secrets.server');
    const encrypted_value = await encryptSecret(data.value, key);
    const { error } = await supabase.from('web_project_secrets').upsert({ project_id: data.id, name: data.name, encrypted_value });
    if (error) throw new Error('No se pudo guardar la clave.');
  }
  return { ok: true };
});
