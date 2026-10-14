import { createFileRoute, notFound } from "@tanstack/react-router";
import type { UIMessage } from "ai";

import { supabase } from "@/integrations/supabase/client";
import { ChatWindow } from "@/components/chat/chat-window";
import { ThreadSidebar } from "@/components/chat/thread-sidebar";

export const Route = createFileRoute("/_authenticated/chat/$threadId")({
  head: () => ({
    meta: [
      { title: "Chat — Causa" },
      { name: "description", content: "Conversa con Causa, tu asistente IA amigable." },
    ],
  }),
  loader: async ({ params }) => {
    const { data: thread } = await supabase
      .from("threads")
      .select("id, title")
      .eq("id", params.threadId)
      .single();
    if (!thread) throw notFound();

    const { data: rows } = await supabase
      .from("messages")
      .select("data")
      .eq("thread_id", params.threadId)
      .order("created_at", { ascending: true });

    return {
      thread,
      initialMessages: (rows ?? []).map((r) => r.data as unknown as UIMessage),
    };
  },
  component: ChatPage,
});

function ChatPage() {
  const { thread, initialMessages } = Route.useLoaderData();

  return (
    <div className="flex h-dvh bg-background">
      <ThreadSidebar activeThreadId={thread.id} />
      <main className="flex min-w-0 flex-1 flex-col">
        <ChatWindow key={thread.id} threadId={thread.id} initialMessages={initialMessages} />
      </main>
    </div>
  );
}
