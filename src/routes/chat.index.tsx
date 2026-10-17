import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { newGuestThread } from "@/lib/guest-chat.functions";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/chat/")({
  head: () => ({ meta: [
    { title: "Nuevo chat — Causa" },
    { name: "description", content: "Empieza una conversación con Causa sin crear una cuenta." },
    { property: "og:title", content: "Nuevo chat — Causa" },
    { property: "og:description", content: "Conversa directamente con Causa." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: NewChat,
});
function NewChat() {
  const create = useServerFn(newGuestThread);
  const navigate = useNavigate();
  const started = useRef(false);
  const [error, setError] = useState("");
  async function openChat() {
    setError("");
    try {
      const thread = await create();
      await navigate({ to: "/chat/$threadId", params: { threadId: thread.id }, replace: true });
    } catch { setError("No se pudo abrir el chat. Inténtalo de nuevo."); }
  }
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void openChat();
  }, []);
  return <main className="flex h-dvh flex-col items-center justify-center gap-4 bg-background text-foreground">
    <p>{error || "Abriendo Causa… 🥔"}</p>
    {error && <Button onClick={openChat}>Reintentar</Button>}
  </main>;
}
