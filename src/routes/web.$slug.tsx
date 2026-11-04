import { createFileRoute, Link } from '@tanstack/react-router';
import { useSuspenseQuery, queryOptions } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { useEffect, useState } from 'react';
import { Heart, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { publicWebProject, reactToWeb } from '@/lib/web-project.functions';
import { Button } from '@/components/ui/button';
const projectQuery = (slug: string) => queryOptions({ queryKey: ['public-web', slug], queryFn: () => publicWebProject({ data: { slug } }) });
export const Route = createFileRoute('/web/$slug')({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(projectQuery(params.slug)),
  head: ({ loaderData }) => ({ meta: [{ title: `${loaderData?.title ?? 'Web publicada'} — Causa` }, { name: 'description', content: `Visita ${loaderData?.title ?? 'una web'} creada con Causa.` }, { property: 'og:title', content: `${loaderData?.title ?? 'Web publicada'} — Causa` }, { property: 'og:description', content: 'Proyecto de la comunidad Causa.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }, { name: 'robots', content: 'noindex,nofollow' }] }), component: PublicWeb,
});
function PublicWeb() {
  const { slug } = Route.useParams();
  const { data } = useSuspenseQuery(projectQuery(slug));
  const react = useServerFn(reactToWeb);
  const [liked, setLiked] = useState(false);
  const [busy, setBusy] = useState(true);
  useEffect(() => { setBusy(true); void react({ data: { id: data.id } }).then(r => setLiked(r.liked)).catch(() => {}).finally(() => setBusy(false)); }, [data.id]);
  async function toggle() { setBusy(true); try { const r = await react({ data: { id: data.id, liked: !liked } }); setLiked(r.liked); } catch { toast.error('No se pudo guardar el me gusta.'); } finally { setBusy(false); } }
  return <main className="flex h-dvh flex-col"><header className="flex h-14 shrink-0 items-center justify-between gap-2 border-b px-3"><Button variant="ghost" size="icon" asChild><Link to="/proyectos" aria-label="Volver a proyectos"><ArrowLeft className="size-4" /></Link></Button><h1 className="truncate text-sm font-semibold">{data.title}</h1><Button variant={liked ? 'default' : 'ghost'} size="icon" aria-label={liked ? 'Quitar me gusta' : 'Me gusta'} aria-pressed={liked} disabled={busy} onClick={toggle}><Heart className="size-4" /></Button></header><iframe title={data.title} sandbox="allow-scripts allow-pointer-lock" srcDoc={data.html} className="min-h-0 w-full flex-1 border-0" /></main>;
}
