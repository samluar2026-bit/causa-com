import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { MessageSquarePlus, Trash2, Menu, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { useServerFn } from "@tanstack/react-start";
import { listGuestThreads, deleteGuestThread } from "@/lib/guest-chat.functions";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { CausaIcon } from "./causa-icon";
import { Globe, Brain } from "lucide-react";

export function ThreadSidebar({ activeThreadId }: { activeThreadId: string }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);

  const list = useServerFn(listGuestThreads);
  const remove = useServerFn(deleteGuestThread);
  const { data: threads } = useQuery({ queryKey: ["threads"], queryFn: () => list(), retry: false });
  async function deleteThread(id: string) {
    try {
      await remove({ data: { id } });
      await queryClient.invalidateQueries({ queryKey: ["threads"] });
      if (id === activeThreadId) navigate({ to: "/chat" });
    } catch { toast.error("No se pudo borrar el chat"); }
  }

  const content = (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2.5 px-4 pb-4 pt-5">
        <CausaIcon className="size-8" />
        <span className="font-display text-lg font-bold">Causa</span>
      </div>

      <div className="px-3">
        <Link
          to="/chat"
          onClick={() => setOpen(false)}
          className="flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
        >
          <MessageSquarePlus className="size-4" />
          Nuevo chat
        </Link>
      </div>

      <Button variant="ghost" className="mx-3 mt-2 justify-start" asChild><Link to="/proyectos"><Globe className="size-4" />Proyectos publicados</Link></Button>
      <div className="mt-4 flex-1 space-y-1 overflow-y-auto px-3 pb-3">
        {threads?.map((t) => (
          <div
            key={t.id}
            className={cn(
              "group flex items-center gap-1 rounded-lg pr-1 transition-colors",
              t.id === activeThreadId ? "bg-accent" : "hover:bg-accent/60",
            )}
          >
            <Link
              to="/chat/$threadId"
              params={{ threadId: t.id }}
              onClick={() => setOpen(false)}
              className="min-w-0 flex-1 truncate rounded-lg px-3 py-2.5 text-sm"
            >
              {t.title}
            </Link>
            <Button variant="ghost"
              type="button"
              aria-label="Borrar chat"
              onClick={() => deleteThread(t.id)}
              className="rounded-lg p-1.5 text-muted-foreground opacity-0 transition-opacity hover:bg-background hover:text-destructive group-hover:opacity-100"
            >
              <Trash2 className="size-3.5" />
            </Button>
          </div>
        ))}
        {threads?.length === 0 && (
          <p className="px-3 pt-4 text-center text-xs text-muted-foreground">
            Aún no tienes chats. ¡Crea uno! 🎉
          </p>
        )}
      </div>

      <div className="flex items-center justify-between border-t px-4 py-3 text-xs text-muted-foreground">
        <span>Chats de este navegador</span>
        <Button variant="ghost" size="sm" asChild><Link to="/memoria"><Brain className="size-4" />Memoria</Link></Button>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile toggle */}
      <Button variant="ghost"
        type="button"
        aria-label="Abrir menú"
        onClick={() => setOpen(true)}
        className="fixed left-3 top-3 z-40 rounded-lg border bg-card p-2 shadow-sm md:hidden"
      >
        <Menu className="size-5" />
      </Button>

      {/* Mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-foreground/30" onClick={() => setOpen(false)} />
          <aside className="absolute left-0 top-0 h-full w-72 border-r bg-sidebar shadow-xl">
            <Button variant="ghost"
              type="button"
              aria-label="Cerrar menú"
              onClick={() => setOpen(false)}
              className="absolute right-3 top-4 rounded-lg p-1.5 text-muted-foreground hover:bg-accent"
            >
              <X className="size-4" />
            </Button>
            {content}
          </aside>
        </div>
      )}

      {/* Desktop sidebar */}
      <aside className="hidden w-72 shrink-0 border-r bg-sidebar md:block">{content}</aside>
    </>
  );
}
