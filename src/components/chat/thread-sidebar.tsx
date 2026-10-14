import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { MessageSquarePlus, Trash2, LogOut, Menu, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";
import causaLogo from "@/assets/causa-logo.png";

export function ThreadSidebar({ activeThreadId }: { activeThreadId: string }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);

  const { data: threads } = useQuery({
    queryKey: ["threads"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("threads")
        .select("id, title, updated_at")
        .order("updated_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const { data: profile } = useQuery({
    queryKey: ["profile"],
    queryFn: async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return null;
      const { data } = await supabase
        .from("profiles")
        .select("display_name")
        .eq("id", user.id)
        .single();
      return data;
    },
  });

  async function deleteThread(id: string) {
    const { error } = await supabase.from("threads").delete().eq("id", id);
    if (error) {
      toast.error("No se pudo borrar el chat");
      return;
    }
    await queryClient.invalidateQueries({ queryKey: ["threads"] });
    if (id === activeThreadId) navigate({ to: "/chat" });
  }

  async function handleSignOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  const content = (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2.5 px-4 pb-4 pt-5">
        <img src={causaLogo} alt="Causa" className="size-8" width={32} height={32} />
        <span className="font-display text-lg font-bold">Causa</span>
      </div>

      <div className="px-3">
        <Link
          to="/chat"
          onClick={() => setOpen(false)}
          className="flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
        >
          <MessageSquarePlus className="size-4" />
          Nuevo chat
        </Link>
      </div>

      <div className="mt-4 flex-1 space-y-1 overflow-y-auto px-3 pb-3">
        {threads?.map((t) => (
          <div
            key={t.id}
            className={cn(
              "group flex items-center gap-1 rounded-xl pr-1 transition-colors",
              t.id === activeThreadId ? "bg-accent" : "hover:bg-accent/60",
            )}
          >
            <Link
              to="/chat/$threadId"
              params={{ threadId: t.id }}
              onClick={() => setOpen(false)}
              className="min-w-0 flex-1 truncate rounded-xl px-3 py-2.5 text-sm"
            >
              {t.title}
            </Link>
            <button
              type="button"
              aria-label="Borrar chat"
              onClick={() => deleteThread(t.id)}
              className="rounded-lg p-1.5 text-muted-foreground opacity-0 transition-opacity hover:bg-background hover:text-destructive group-hover:opacity-100"
            >
              <Trash2 className="size-3.5" />
            </button>
          </div>
        ))}
        {threads?.length === 0 && (
          <p className="px-3 pt-4 text-center text-xs text-muted-foreground">
            Aún no tienes chats. ¡Crea uno! 🎉
          </p>
        )}
      </div>

      <div className="flex items-center justify-between border-t px-4 py-3">
        <span className="truncate text-sm font-medium">
          {profile?.display_name ?? "Mi cuenta"}
        </span>
        <button
          type="button"
          onClick={handleSignOut}
          aria-label="Cerrar sesión"
          className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <LogOut className="size-4" />
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile toggle */}
      <button
        type="button"
        aria-label="Abrir menú"
        onClick={() => setOpen(true)}
        className="fixed left-3 top-3 z-40 rounded-xl border bg-card p-2 shadow-sm md:hidden"
      >
        <Menu className="size-5" />
      </button>

      {/* Mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-foreground/30" onClick={() => setOpen(false)} />
          <aside className="absolute left-0 top-0 h-full w-72 border-r bg-sidebar shadow-xl">
            <button
              type="button"
              aria-label="Cerrar menú"
              onClick={() => setOpen(false)}
              className="absolute right-3 top-4 rounded-lg p-1.5 text-muted-foreground hover:bg-accent"
            >
              <X className="size-4" />
            </button>
            {content}
          </aside>
        </div>
      )}

      {/* Desktop sidebar */}
      <aside className="hidden w-72 shrink-0 border-r bg-sidebar md:block">{content}</aside>
    </>
  );
}
