import { createFileRoute, Link } from '@tanstack/react-router';
import { useSuspenseQuery, queryOptions } from '@tanstack/react-query';
import { Eye, Heart, ArrowLeft, Globe } from 'lucide-react';
import { publicWebProjects } from '@/lib/web-project.functions';
import { Button } from '@/components/ui/button';
import { CausaIcon } from '@/components/chat/causa-icon';
const projectsQuery = queryOptions({ queryKey: ['public-webs'], queryFn: () => publicWebProjects() });
export const Route = createFileRoute('/proyectos')({
  head: () => ({ meta: [{ title: 'Proyectos publicados — Causa' }, { name: 'description', content: 'Explora las webs creadas y publicadas con Causa.' }, { property: 'og:title', content: 'Proyectos publicados — Causa' }, { property: 'og:description', content: 'Webs de la comunidad Causa.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }, { name: 'robots', content: 'noindex,nofollow' }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(projectsQuery), component: Gallery,
});
function Gallery() {
  const { data } = useSuspenseQuery(projectsQuery);
  return <main className="mx-auto min-h-dvh max-w-6xl px-5 py-6"><header className="flex flex-wrap items-center justify-between gap-4 border-b pb-5"><h1 className="flex items-center gap-3 text-xl font-semibold"><CausaIcon className="size-8" />Proyectos publicados</h1><Button variant="ghost" asChild><Link to="/chat"><ArrowLeft className="size-4" />Volver a Causa</Link></Button></header>{data.length === 0 ? <div className="py-24 text-center text-muted-foreground"><Globe className="mx-auto mb-4 size-10" />Todavía no hay webs publicadas.</div> : <div className="grid gap-5 py-6 sm:grid-cols-2 lg:grid-cols-3">{data.map(p => <article key={p.id} className="overflow-hidden rounded-lg border bg-card"><div className="relative aspect-[4/3] overflow-hidden"><iframe title={`Vista de ${p.title}`} srcDoc={p.html} sandbox="" loading="lazy" tabIndex={-1} className="pointer-events-none h-full w-full border-0" /><Link to="/web/$slug" params={{ slug: p.slug }} aria-label={`Abrir ${p.title}`} className="absolute inset-0" /></div><div className="space-y-2 border-t p-4"><Link to="/web/$slug" params={{ slug: p.slug }} className="font-semibold">{p.title}</Link><div className="flex gap-4 text-xs text-muted-foreground"><span className="flex items-center gap-1"><Eye className="size-3.5" />{p.visits}</span><span className="flex items-center gap-1"><Heart className="size-3.5" />{p.likes}</span></div></div></article>)}</div>}</main>;
}
