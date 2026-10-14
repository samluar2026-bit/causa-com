import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { FileText, X } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import {
  Conversation,
  ConversationContent,
  ConversationEmptyState,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message";
import {
  PromptInput,
  PromptInputFooter,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputTools,
  usePromptInputAttachments,
  type PromptInputMessage,
} from "@/components/ai-elements/prompt-input";
import { Reasoning, ReasoningContent, ReasoningTrigger } from "@/components/ai-elements/reasoning";
import { Shimmer } from "@/components/ai-elements/shimmer";
import { Tool, ToolContent, ToolHeader, ToolInput, ToolOutput } from "@/components/ai-elements/tool";
import { VideoJobCard } from "@/components/chat/video-job-card";
import causaLogo from "@/assets/causa-logo.png";

const SUGGESTIONS = [
  "¡Hola causa! ¿Qué puedes hacer? 👋",
  "Búscame las noticias de videojuegos de hoy 🎮",
  "Genera una imagen de un capybara tomando café ☕",
  "Hazme un video de un atardecer en la playa 🌅",
];

function AttachmentPreview() {
  const attachments = usePromptInputAttachments();
  if (attachments.files.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-2 px-3 pt-3">
      {attachments.files.map((f) => (
        <div
          key={f.id}
          className="relative flex items-center gap-2 rounded-xl border bg-card px-3 py-2 text-xs"
        >
          {f.mediaType?.startsWith("image/") ? (
            <img src={f.url} alt={f.filename ?? "adjunto"} className="size-8 rounded-lg object-cover" />
          ) : (
            <FileText className="size-4 text-primary" />
          )}
          <span className="max-w-32 truncate">{f.filename ?? "archivo"}</span>
          <button
            type="button"
            aria-label="Quitar archivo"
            onClick={() => attachments.remove(f.id)}
            className="rounded-full p-0.5 text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            <X className="size-3" />
          </button>
        </div>
      ))}
    </div>
  );
}

export function ChatWindow({
  threadId,
  initialMessages,
}: {
  threadId: string;
  initialMessages: UIMessage[];
}) {
  const [token, setToken] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setToken(data.session?.access_token ?? null));
  }, []);

  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: "/api/chat",
        body: { threadId },
        headers: async () => {
          const { data } = await supabase.auth.getSession();
          return data.session ? { Authorization: `Bearer ${data.session.access_token}` } : {};
        },
      }),
    [threadId],
  );

  const { messages, sendMessage, status, stop } = useChat({
    id: threadId,
    messages: initialMessages,
    transport,
    onError: (err) => {
      toast.error(err.message || "Ups, algo falló. Inténtalo de nuevo 🙏");
    },
  });

  const busy = status === "submitted" || status === "streaming";
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (!busy) textareaRef.current?.focus();
  }, [busy, threadId]);

  function handleSubmit(message: PromptInputMessage) {
    if (!message.text.trim() && message.files.length === 0) return;
    sendMessage({ text: message.text, files: message.files });
  }

  function mediaUrl(path: string) {
    return `/api/media?path=${encodeURIComponent(path)}&token=${encodeURIComponent(token ?? "")}`;
  }

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col">
      <Conversation className="flex-1">
        <ConversationContent className="mx-auto w-full max-w-3xl gap-6 px-4 py-6">
          {messages.length === 0 && (
            <ConversationEmptyState
              icon={<img src={causaLogo} alt="Causa" className="size-20" width={80} height={80} />}
              title="¡Hola, causa! 👋"
              description="Pregúntame lo que sea: puedo buscar en la web, crear imágenes y videos, y analizar tus archivos 😄"
            >
              <div className="mt-6 grid w-full max-w-lg grid-cols-1 gap-2 sm:grid-cols-2">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => sendMessage({ text: s })}
                    className="rounded-2xl border bg-card px-4 py-3 text-left text-sm shadow-sm transition-colors hover:bg-accent"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </ConversationEmptyState>
          )}

          {messages.map((message) => (
            <Message key={message.id} from={message.role}>
              <MessageContent>
                {message.parts.map((part, i) => {
                  if (part.type === "reasoning") {
                    return (
                      <Reasoning
                        key={i}
                        isStreaming={busy && message.id === messages[messages.length - 1]?.id}
                      >
                        <ReasoningTrigger />
                        <ReasoningContent>{part.text}</ReasoningContent>
                      </Reasoning>
                    );
                  }
                  if (part.type === "text") {
                    return <MessageResponse key={i}>{part.text}</MessageResponse>;
                  }
                  if (part.type === "file" && part.mediaType?.startsWith("image/")) {
                    return (
                      <img
                        key={i}
                        src={part.url}
                        alt={part.filename ?? "imagen subida"}
                        className="max-w-xs rounded-2xl border"
                      />
                    );
                  }
                  if (part.type === "file") {
                    return (
                      <div
                        key={i}
                        className="flex items-center gap-2 rounded-xl border bg-card px-3 py-2 text-sm"
                      >
                        <FileText className="size-4 text-primary" />
                        {part.filename ?? "archivo"}
                      </div>
                    );
                  }
                  if (part.type === "tool-web_search") {
                    return (
                      <Tool key={i} defaultOpen={false}>
                        <ToolHeader
                          type={part.type}
                          state={part.state}
                          title="Búsqueda web"
                        />
                        <ToolContent>
                          <ToolInput input={part.input} />
                          <ToolOutput output={undefined} errorText={part.errorText} />
                        </ToolContent>
                      </Tool>
                    );
                  }
                  if (part.type === "tool-generate_image") {
                    const output = part.output as { path?: string } | undefined;
                    return (
                      <div key={i}>
                        <Tool defaultOpen={false}>
                          <ToolHeader
                            type={part.type}
                            state={part.state}
                            title="Generación de imagen"
                          />
                          <ToolContent>
                            <ToolInput input={part.input} />
                            <ToolOutput output={undefined} errorText={part.errorText} />
                          </ToolContent>
                        </Tool>
                        {output?.path && (
                          <img
                            src={mediaUrl(output.path)}
                            alt="Imagen generada por Causa"
                            className="mt-2 w-full max-w-md rounded-2xl border shadow-sm"
                            loading="lazy"
                          />
                        )}
                      </div>
                    );
                  }
                  if (part.type === "tool-generate_video") {
                    const output = part.output as { jobId?: string } | undefined;
                    return (
                      <div key={i}>
                        <Tool defaultOpen={false}>
                          <ToolHeader
                            type={part.type}
                            state={part.state}
                            title="Generación de video"
                          />
                          <ToolContent>
                            <ToolInput input={part.input} />
                            <ToolOutput output={undefined} errorText={part.errorText} />
                          </ToolContent>
                        </Tool>
                        {output?.jobId && <VideoJobCard jobId={output.jobId} token={token} />}
                      </div>
                    );
                  }
                  return null;
                })}
              </MessageContent>
            </Message>
          ))}

          {status === "submitted" && (
            <Message from="assistant">
              <MessageContent>
                <Shimmer>Pensando como un verdadero causa…</Shimmer>
              </MessageContent>
            </Message>
          )}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>

      <div className="mx-auto w-full max-w-3xl px-4 pb-4">
        <PromptInput
          onSubmit={handleSubmit}
          accept="image/*,application/pdf"
          multiple
          maxFiles={4}
          maxFileSize={8 * 1024 * 1024}
          onError={(err) => toast.error(err.message)}
          className="rounded-3xl border bg-card shadow-sm"
        >
          <AttachmentPreview />
          <PromptInputTextarea
            ref={textareaRef}
            autoFocus
            placeholder="Escríbele a Causa… 😄"
            className="min-h-14"
          />
          <PromptInputFooter className="justify-between">
            <PromptInputTools>
              <AttachButton />
            </PromptInputTools>
            <PromptInputSubmit status={status} onStop={stop} disabled={!busy && false} />
          </PromptInputFooter>
        </PromptInput>
        <p className="mt-2 text-center text-xs text-muted-foreground">
          Causa puede equivocarse a veces — verifica lo importante 🧡
        </p>
      </div>
    </div>
  );
}

function AttachButton() {
  const attachments = usePromptInputAttachments();
  return (
    <button
      type="button"
      onClick={() => attachments.openFileDialog()}
      className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
    >
      📎 Subir imagen o PDF
    </button>
  );
}
