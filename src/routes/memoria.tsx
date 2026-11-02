import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { listMemory, forgetMemory } from "@/lib/memory.functions";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/memoria")({
  head: () => ({ meta: [
    { title: "Lo que Causa recuerda — Causa" },
    { name: "description", content: "Revisa y borra lo que Causa recuerda de tus chats." },
    { property: "og:title", content: "Lo que Causa recuerda" },
    { property: "og:description", content: "Controla la memoria de Causa en este navegador." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: MemoryPage,
});

function MemoryPage() {
  const list = useServerFn(listMemory);
  const forget = useServerFn(forgetMemory);
  const qc = useQueryClient();
  const { data, error, isLoading } = useQuery({ queryKey: ["memory"], queryFn: () => list(), retry: false });
  async function remove(input: { id?: string; all?: boolean }) {
    if (input.all && !confirm("¿Borrar todo lo que Causa recuerda?")) return;
    try { await forget({ data: input }); await qc.invalidateQueries({ queryKey: ["memory"] }); toast.success("Listo, Causa lo olvidó"); }
    catch { toast.error("No se pudo borrar"); }
  }
  return <main className="mx-auto min-h-dvh max-w-2xl bg-background px-4 py-8">
    <Link to="/chat" className="mb-6 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" />Volver al chat</Link>
    <div className="mb-6 flex items-center justify-between gap-4">
      <div><h1 className="font-display text-2xl font-bold">Lo que Causa recuerda</h1>
        <p className="text-sm text-muted-foreground">Causa usa estos mensajes de tus chats para acordarse de ti. Lo que borres no lo volverá a recordar.</p></div>
      {!!data?.length && <Button variant="destructive" onClick={() => remove({ all: true })}>Borrar todo</Button>}
    </div>
    {isLoading && <p className="text-muted-foreground">Cargando…</p>}
    {error && <p className="text-muted-foreground">Aún no hay chats en este navegador.</p>}
    {data?.length === 0 && <p className="text-muted-foreground">Causa no recuerda nada todavía.</p>}
    <ul className="space-y-2">
      {data?.map(m => <li key={m.id} className="flex items-start gap-3 rounded-xl border bg-card p-3">
        <div className="min-w-0 flex-1"><p className="text-xs font-semibold text-muted-foreground">{m.role} · {new Date(m.createdAt).toLocaleDateString()}</p>
          <p className="text-sm break-words">{m.text}</p></div>
        <Button variant="ghost" size="icon" aria-label="Olvidar este recuerdo" onClick={() => remove({ id: m.id })}><Trash2 className="size-4" /></Button>
      </li>)}
    </ul>
  </main>;
}
