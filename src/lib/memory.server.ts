import { guestSession } from './guest-session.server';
export async function rememberedMessages() {
  const auth = await guestSession();
  const { data: control } = await auth.supabase.from('visitor_memory_controls').select('*').eq('visitor_id', auth.userId).maybeSingle();
  let query = auth.supabase.from('messages').select('id,data,thread_id,created_at').eq('user_id', auth.userId).order('created_at', { ascending: false }).limit(100);
  if (control?.forgotten_before) query = query.gt('created_at', control.forgotten_before);
  const { data, error } = await query;
  if (error) throw new Error('No se pudo leer la memoria.');
  return { ...auth, control, rows: (data ?? []).filter(row => !control?.excluded_ids.includes(row.id)) };
}