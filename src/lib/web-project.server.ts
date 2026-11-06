import { guestSession } from './guest-session.server';
import { assertProjectSize, checkProject, projectPlanSchema, projectFileSchema, requireApproval, type ProjectFiles } from './web-project';

export async function ownedProject(id: string) {
  const auth = await guestSession();
  const { data, error } = await auth.supabase.from('web_projects').select('*').eq('id', id).eq('visitor_id', auth.userId).single();
  if (error || !data) throw new Error('Proyecto no disponible en este navegador.');
  return { ...auth, project: data };
}
export async function planWeb(threadId: string, input: unknown, creationAuthorized = false) {
  const plan = projectPlanSchema.parse(input);
  const auth = await guestSession();
  const { data: thread } = await auth.supabase.from('threads').select('id').eq('id', threadId).eq('user_id', auth.userId).single();
  if (!thread) throw new Error('Chat no disponible.');
  const { count } = await auth.supabase.from('web_projects').select('id', { count: 'exact', head: true }).eq('visitor_id', auth.userId).gte('created_at', new Date(Date.now()-86400000).toISOString());
  if ((count ?? 0) >= 20) throw new Error('Has creado muchos proyectos hoy; inténtalo mañana.');
  const { data, error } = await auth.supabase.from('web_projects').insert({ visitor_id: auth.userId, thread_id: threadId, ...plan, questions: creationAuthorized ? [] : plan.questions, approved: creationAuthorized }).select('id,title,questions,brief,approved').single();
  if (error || !data) throw new Error('No se pudo guardar el plan.');
  return data;
}
export async function writeWebFile(input: unknown, threadId: string) {
  const value = projectFileSchema.parse(input);
  const { project, supabase, userId } = await ownedProject(value.projectId);
  if (project.thread_id !== threadId) throw new Error('Proyecto de otro chat.');
  requireApproval(project.approved);
  const files = { ...(project.files as ProjectFiles), [value.path]: value.content };
  assertProjectSize(files);
  await assertNoStoredSecrets(project.id, files, supabase);
  const { data, error } = await supabase.rpc('write_owned_web_file', { p_id: project.id, p_visitor: userId, p_path: value.path, p_content: value.content, p_revision: project.revision });
  if (error || !data) throw new Error('El archivo cambió; vuelve a intentarlo.');
  return { projectId: project.id, path: value.path, saved: true };
}

export async function assertNoStoredSecrets(id: string, files: ProjectFiles, supabase: Awaited<ReturnType<typeof ownedProject>>['supabase']) {
  const { data, error } = await supabase.from('web_project_secrets').select('encrypted_value').eq('project_id', id);
  if (error) throw new Error('No se pudo comprobar la privacidad de los archivos.');
  if (!data?.length) return;
  const key = process.env['WEB_SECRET_ENCRYPTION_KEY'];
  if (!key) throw new Error('No se pudo comprobar la privacidad de los archivos.');
  const { containsStoredSecret } = await import('./web-secrets.server');
  if (await containsStoredSecret(Object.values(files), data.map(s => s.encrypted_value), key)) throw new Error('Los archivos no pueden contener claves privadas guardadas.');
}
export async function inspectWeb(id: string, threadId: string) {
  const { project, supabase, userId } = await ownedProject(id);
  if (project.thread_id !== threadId) throw new Error('Proyecto de otro chat.');
  requireApproval(project.approved);
  const result = checkProject(project.files as ProjectFiles);
  if (result.errors.length) {
    if (project.repair_count >= 3) return { projectId: id, ...result, retryAllowed: false };
    await supabase.from('web_projects').update({ repair_count: project.repair_count + 1 }).eq('id', id).eq('visitor_id', userId);
  }
  return { projectId: id, ...result, retryAllowed: true, runtimeChecked: false };
}