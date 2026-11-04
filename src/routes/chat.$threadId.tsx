import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import type { UIMessage } from "ai";
import { readGuestThread } from "@/lib/guest-chat.functions";
import { ChatWindow } from "@/components/chat/chat-window";
import { ThreadSidebar } from "@/components/chat/thread-sidebar";
import { Button } from "@/components/ui/button";
import { Link } from "@tanstack/react-router";

export const Route = createFileRoute("/chat/$threadId")({
  head: () => ({ meta: [
    { title: "Conversación — Causa" },
    { name: "description", content: "Tu conversación privada con Causa, sin iniciar sesión." },
    { property: "og:title", content: "Conversación — Causa" },
    { property: "og:description", content: "Conversa y crea documentos con Causa." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: ChatPage,
});
function ChatPage() {
  const { threadId } = Route.useParams();
  const read = useServerFn(readGuestThread);
  const { data, error, refetch } = useQuery({ queryKey: ["guest-thread", threadId], queryFn: () => read({ data: { id: threadId } }), retry: false });
  return <div className="flex h-dvh bg-background">
    <ThreadSidebar activeThreadId={threadId} />
    <main className="flex min-w-0 flex-1 flex-col">
      {data ? <ChatWindow key={threadId} threadId={threadId} initialMessages={data.rows.map(row => { const message = row.data as unknown as UIMessage; return { ...message, parts: Array.isArray(message?.parts) ? message.parts : [] }; }).filter(message => message.role === 'user' || message.role === 'assistant')} /> :
        <div className="flex h-full flex-col items-center justify-center gap-4 px-4 text-center">
          <p>{error ? (error.message.includes('navegador') || error.message.includes('caducado') ? "Este chat no está disponible en este navegador." : "No se pudo cargar la conversación.") : "Cargando conversación…"}</p>
          {error && <Button variant="outline" onClick={() => refetch()}>Reintentar</Button>}
          {error && <Button asChild><Link to="/chat">Nuevo chat</Link></Button>}
        </div>}
    </main>
  </div>;
}
