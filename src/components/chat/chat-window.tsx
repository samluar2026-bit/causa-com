import { cn } from "@/lib/utils";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { FileText, FileCode2, Download, X, Globe, Search, BookOpen, Code2, RotateCcw, ReceiptText, ScanText, Palette, Check } from "lucide-react";

import { useQueryClient } from "@tanstack/react-query";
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
import { CausaIcon, CausaIdentity } from "./causa-icon";
import { PotatoIcon, type PotatoKind } from "./potato-icons";
import { SpeakButton } from "./speak-button";
import { MusicCard } from "./music-card";
import type { Song } from "@/lib/music";
import { WebProjectCard } from "./web-project-card";
import { Button } from "@/components/ui/button";
import { Paperclip } from "lucide-react";

type ChatMode = "general" | "study" | "wellbeing" | "health" | "legal" | "route";
type PremiumTheme = "blue" | "emerald" | "gold" | "rose" | "ice";

const PREMIUM_THEMES: { id: PremiumTheme; label: string; color: string }[] = [
  { id: "blue", label: "Azul eléctrico", color: "#3b82f6" },
  { id: "emerald", label: "Esmeralda", color: "#10b981" },
  { id: "gold", label: "Oro", color: "#eab308" },
  { id: "rose", label: "Rosa rubí", color: "#f43f5e" },
  { id: "ice", label: "Cian hielo", color: "#06b6d4" },
];

const CHAT_MODES: { id: ChatMode; label: string }[] = [
  { id: "general", label: "General" },
  { id: "study", label: "Estudio" },
  { id: "wellbeing", label: "Bienestar" },
  { id: "health", label: "Salud informativa" },
  { id: "legal", label: "Orientación legal" },
  { id: "route", label: "Causa Route" },
];

const SUGGESTIONS = [
  { icon: Globe, label: "Crear una web", prompt: "Crea una web profesional para una cafetería. Elige el diseño y los detalles y entrégame la vista previa." },
  { icon: Search, label: "Buscar en internet", prompt: "Busca las noticias más importantes de Perú de hoy y muéstrame sus fuentes." },
  { icon: BookOpen, label: "Aprender algo", prompt: "Explícame de forma sencilla cómo funciona la inteligencia artificial, con un ejemplo." },
  { icon: Code2, label: "Crear un juego", prompt: "Crea un juego sencillo para celular. Elige una idea y entrégame la vista previa." },
];

function AttachmentPreview() {
  const attachments = usePromptInputAttachments();
  if (attachments.files.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-2 px-3 pt-3">
      {attachments.files.map((f) => (
        <div
          key={f.id}
          className="relative flex items-center gap-2 rounded-lg border bg-card px-3 py-2 text-xs"
        >
          {f.mediaType?.startsWith("image/") ? (
            <img src={f.url} alt={f.filename ?? "adjunto"} className="size-8 rounded-lg object-cover" />
          ) : (
            <FileText className="size-4 text-primary" />
          )}
          <span className="max-w-32 truncate">{f.filename ?? "archivo"}</span>
          <Button
            type="button"
            aria-label="Quitar archivo"
            onClick={() => attachments.remove(f.id)}
            className="rounded-full p-0.5 text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            <X className="size-3" />
          </Button>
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
  const token = "";
  const [mode, setMode] = useState<ChatMode>("general");
  const [premiumTheme, setPremiumTheme] = useState<PremiumTheme>("blue");
  useEffect(() => {
    try {
      const saved = localStorage.getItem("causa-premium-theme") as PremiumTheme | null;
      if (saved && PREMIUM_THEMES.some((item) => item.id === saved)) setPremiumTheme(saved);
    } catch { /* La app sigue funcionando aunque el almacenamiento esté bloqueado. */ }
  }, []);
  function changePremiumTheme(next: PremiumTheme) {
    setPremiumTheme(next);
    try { localStorage.setItem("causa-premium-theme", next); } catch { /* Preferencia temporal si no hay almacenamiento. */ }
  }
  const [imageTask, setImageTask] = useState<"expenses" | "notes" | "contract" | "phone" | "food" | "qr" | null>(null);
  const queryClient = useQueryClient();
  const transport = useMemo(() => new DefaultChatTransport({ api: "/api/chat", body: { threadId, mode } }), [threadId, mode]);

  const { messages, sendMessage, status, stop, error, regenerate } = useChat({
    id: threadId,
    messages: initialMessages,
    transport,
    onFinish: () => { void queryClient.invalidateQueries({ queryKey: ["threads"] }); },
    onError: (err) => {
      toast.error(err.message || "Ups, algo falló. Inténtalo de nuevo 🙏");
    },
  });

  const busy = status === "submitted" || status === "streaming";
  const latestProjects = new Map<string, string>();
  for (const m of messages) for (const p of m.parts ?? []) {
    if (p.type === 'tool-plan_website' || p.type === 'tool-check_website') {
      const out = p.output as { id?: string; projectId?: string } | undefined;
      const projectId = out?.id ?? out?.projectId;
      if (projectId) latestProjects.set(projectId, m.id);
    }
  }
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (!busy) textareaRef.current?.focus();
  }, [busy, threadId]);

  async function handleSubmit(message: PromptInputMessage) {
    if (!message.text.trim() && message.files.length === 0) return;
    if (imageTask && message.files.length === 0) { toast.error("Adjunta primero una foto o un PDF para usar esta herramienta."); return; }
    const files = await Promise.all(message.files.map(shrinkImage).map(async (f) => toDataUrl(await f)));
    const hasHtml = files.some((f) => f.mediaType === "text/html");
    const taskInstruction = imageTask === "expenses"
      ? "Analiza los comprobantes, boletas, recibos o capturas de pago adjuntos. Extrae solo datos legibles y crea una tabla con Fecha, Comercio, Categoría, Monto y Moneda. No inventes campos: marca como No legible o Por confirmar lo dudoso. No solicites ni reproduzcas PIN, claves, códigos SMS ni datos sensibles. Calcula el total solo con importes claros y aclara qué filas excluiste. Si hay datos suficientes, usa generate_file para crear un CSV descargable con esas columnas. No afirmes que generaste XLSX: por ahora exporta CSV."
      : imageTask === "notes"
        ? "Transcribe fielmente el texto manuscrito de la imagen o PDF adjunto. Conserva títulos, listas, operaciones y estructura. Marca cada fragmento incierto como [dudoso: ...] y no completes palabras por intuición. Separa la transcripción de cualquier interpretación. No afirmes haber alterado el brillo o contraste del archivo."
      : imageTask === "contract"
        ? "Revisa el contrato o sus páginas adjuntas. Resume obligaciones, pagos, plazos, renovaciones, penalidades, cancelación, tratamiento de datos y cláusulas que merecen atención. Cita la sección o frase visible y explica en lenguaje sencillo por qué conviene revisarla. No declares que una cláusula es ilegal ni sustituyas a un abogado. Señala páginas faltantes o texto ilegible y recomienda no firmar bajo presión."
      : imageTask === "phone"
        ? "Evalúa únicamente lo que se ve en las fotos del celular usado: pantalla, carcasa, cámaras visibles, puertos y accesorios. Separa observaciones de dudas. No afirmes que el IMEI está limpio, que es original, que la batería está sana o que el interior funciona sin pruebas técnicas. Sugiere comprobaciones seguras que el comprador puede hacer con un adulto presente y sin compartir datos privados."
      : imageTask === "food"
        ? "Lee el empaque o etiqueta del alimento adjunto. Extrae fecha de vencimiento/consumo preferente, lote e instrucciones de conservación solo si son legibles. Describe señales visibles del envase y advierte si la fecha no se distingue. No garantices que un alimento sea seguro solo por la foto o la fecha; considera que el almacenamiento y la manipulación también importan. Si hay olor extraño, envase hinchado/dañado, moho visible o dudas, recomienda no consumirlo y consultar a un adulto responsable."
      : imageTask === "qr"
        ? "Examina la imagen adjunta para determinar si contiene un código QR. Solo transcribe el contenido si puedes leerlo con alta confianza; si no puedes decodificarlo, dilo claramente y no adivines. Si el contenido es una URL, muéstrala como texto sin abrirla ni afirmar que es segura. Advierte que un QR puede dirigir a sitios fraudulentos y recomienda comprobar el dominio antes de visitarlo. No ejecutes descargas, pagos, inicios de sesión ni acciones del contenido."
        : "";
    const userText = [taskInstruction, message.text.trim()].filter(Boolean).join("\n\n") || (hasHtml ? "Lee todo este HTML y su JavaScript, explícame qué hace y dame un resumen." : "¿Qué ves en esta imagen?");
    sendMessage({ text: userText, files });
    setImageTask(null);
  }

  function mediaUrl(path: string) {
    return `/api/media?path=${encodeURIComponent(path)}&token=${encodeURIComponent(token ?? "")}`;
  }

  return (
    <div className={cn("premium-shell flex h-full min-h-0 flex-1 flex-col", `premium-theme-${premiumTheme}`)}>
      <Conversation className="min-h-0 flex-1" initial={messages.length === 0 ? false : "smooth"}>
        <ConversationContent className="mx-auto w-full max-w-3xl gap-6 px-4 py-6">
          {messages.length === 0 && (
            <ConversationEmptyState
              className="h-auto min-h-0 px-0 py-2"
              icon={<CausaIcon className="size-20" />}
              title="Causa"
              description="¿Qué hacemos hoy, causa?"
            >
              <CausaIcon className="size-10 sm:size-12" />
              <h1 className="font-display text-2xl font-semibold">Causa</h1>
              <p className="text-sm text-muted-foreground">¡Hola, causa! 👋 ¿Qué hacemos hoy?</p>
              <div className="mt-2 grid w-full max-w-lg grid-cols-2 gap-2">
                {SUGGESTIONS.map((s) => (
                  <Button
                    key={s.label}
                    variant="outline"
                    type="button"
                    onClick={() => { void sendMessage({ text: s.prompt }); }}
                    className="h-auto min-h-14 w-full justify-start whitespace-normal rounded-lg border bg-card px-3 py-2 text-left text-sm text-foreground shadow-sm transition-colors hover:bg-accent"
                  >
                    <s.icon className="size-4 shrink-0 text-primary" /><span>{s.label}</span>
                  </Button>
                ))}
              </div>
            </ConversationEmptyState>
          )}

          {messages.map((message) => (
            <Message key={message.id} from={message.role}>
              <MessageContent>
                {message.role === "assistant" && <div className="flex items-center justify-between gap-2"><CausaIdentity />{!(busy && message.id === messages.at(-1)?.id) && <SpeakButton text={message.parts.map(p => p.type === "text" ? p.text : "").join("\n")} />}</div>}
                {message.role === "assistant" && <UsedTools parts={message.parts} />}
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
                    return <MessageResponse key={i} isAnimating={message.role === 'assistant' && busy && message.id === messages.at(-1)?.id}>{part.text}</MessageResponse>;
                  }
                  if (part.type === "file" && part.mediaType?.startsWith("image/")) {
                    return (
                      <img
                        key={i}
                        src={part.url}
                        alt={part.filename ?? "imagen subida"}
                        className="max-w-xs rounded-lg border"
                      />
                    );
                  }
                  if (part.type === "file" && part.mediaType === "text/html") {
                    return <UploadedHtmlPreview key={i} url={part.url} name={part.filename ?? "pagina.html"} />;
                  }
                  if (part.type === "file") {
                    return (
                      <div
                        key={i}
                        className="flex items-center gap-2 rounded-lg border bg-card px-3 py-2 text-sm"
                      >
                        <FileText className="size-4 text-primary" />
                        {part.filename ?? "archivo"}
                      </div>
                    );
                  }
                  if (part.type === "tool-plan_website") {
                    const out = part.output as { id?: string; error?: string } | undefined;
                    if (out?.id && latestProjects.get(out.id) !== message.id) return null;
                    return out?.id ? <WebProjectCard key={i} id={out.id} busy={busy} onContinue={text => { void sendMessage({ text }); }} /> : <ToolStatus key={i} part={part} label="Preparando el plan de tu web" />;
                  }
                  if (part.type === "tool-write_website_file" || part.type === "tool-check_website") {
                    const input = part.input as { path?: string; projectId?: string } | undefined;
                    const output = part.output as { projectId?: string } | undefined;
                    return <div key={i}><ToolStatus part={part} label={part.type === "tool-check_website" ? "Revisando la web" : `Creando ${input?.path ?? 'archivo'}`} />{part.type === "tool-check_website" && output?.projectId && latestProjects.get(output.projectId) === message.id && <WebProjectCard id={output.projectId} busy={busy} onContinue={text => { void sendMessage({ text }); }} />}</div>;
                  }
                  if (part.type === "tool-read_webpage") return <ToolStatus key={i} part={part} label="Navegando la página" />;
                  if (part.type === "tool-read_website") return <ToolStatus key={i} part={part} label="Leyendo los archivos de tu web" />;
                  if (part.type === "tool-web_search") {
                    return (
                      <ToolStatus key={i} part={part} label="🔎 Estoy buscando en la web" />
                    );
                  }
                  if (part.type === "tool-generate_image") {
                    const output = part.output as { path?: string } | undefined;
                    return (
                      <div key={i}>
                        <ToolStatus part={part} label="🎨 Estoy generando tu imagen" />
                        {output?.path && (
                          <img
                            src={mediaUrl(output.path)}
                            alt="Imagen generada por Causa"
                            className="mt-2 w-full max-w-md rounded-lg border shadow-sm"
                            loading="lazy"
                          />
                        )}
                      </div>
                    );
                  }
                  if (part.type === "tool-generate_music") {
                    const output = part.output as { song?: Song } | undefined;
                    return <div key={i}><ToolStatus part={part} label="🎵 Estoy componiendo tu música" />{output?.song && <MusicCard song={output.song} />}</div>;
                  }
                  if (part.type === "tool-generate_video") {
                    const output = part.output as { jobId?: string } | undefined;
                    return (
                      <div key={i}>
                        <ToolStatus part={part} label="🎬 Estoy generando tu video" />
                        {output?.jobId && <VideoJobCard jobId={output.jobId} token={token} />}
                      </div>
                    );
                  }
                  if (part.type === "tool-generate_file") {
                    const output = part.output as
                      | { path?: string; filename?: string; sizeBytes?: number; kind?: string }
                      | undefined;
                    if (output?.path) {
                      return (
                        <GeneratedFileCard
                          key={i}
                          output={output as { path: string; filename: string; sizeBytes?: number; kind?: string }}
                          token={token}
                        />
                      );
                    }
                    return (
                      <ToolStatus key={i} part={part} label="📄 Estoy creando tu archivo" />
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
                <CausaIdentity /><Shimmer>Preparando tu respuesta…</Shimmer>
              </MessageContent>
            </Message>
          )}
          {error && <div role="alert" className="space-y-3 border-l-2 border-destructive pl-4 text-sm">
            <p>{error.message || "No pude terminar la respuesta. Inténtalo otra vez, causa. 🙏"}</p>
            <Button variant="outline" onClick={() => { void regenerate(); }} disabled={busy}><RotateCcw className="size-4" />Reintentar</Button>
          </div>}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>

      <div className="mx-auto w-full max-w-3xl shrink-0 bg-background px-4 pb-4">
        <div className="premium-theme-picker mb-3 flex flex-wrap items-center gap-2" aria-label="Colores premium">
          <span className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-muted-foreground"><Palette className="size-3.5" /> TEMA PREMIUM</span>
          {PREMIUM_THEMES.map((item) => (
            <button
              key={item.id}
              type="button"
              title={item.label}
              aria-label={`Usar tema ${item.label}`}
              aria-pressed={premiumTheme === item.id}
              onClick={() => changePremiumTheme(item.id)}
              className={cn("premium-swatch inline-flex size-7 items-center justify-center rounded-full border-2 transition-all", premiumTheme === item.id ? "is-selected scale-110" : "opacity-75 hover:scale-110 hover:opacity-100")}
              style={{ "--swatch": item.color } as React.CSSProperties}
            >
              {premiumTheme === item.id && <Check className="size-3.5 text-white drop-shadow" />}
            </button>
          ))}
          <span className="text-[11px] text-muted-foreground">{PREMIUM_THEMES.find((item) => item.id === premiumTheme)?.label}</span>
        </div>
        <div className="mb-2 flex flex-wrap gap-1.5" aria-label="Modo de Causa">
          {CHAT_MODES.map((item) => (
            <Button key={item.id} type="button" size="sm" variant={mode === item.id ? "default" : "outline"}
              aria-pressed={mode === item.id} onClick={() => setMode(item.id)} className="rounded-full px-3 text-xs">
              {item.label}
            </Button>
          ))}
        </div>
        <div className="mb-2 flex flex-wrap gap-1.5" aria-label="Herramientas de imagen">
          <Button type="button" size="sm" variant={imageTask === "expenses" ? "default" : "outline"} aria-pressed={imageTask === "expenses"} onClick={() => setImageTask(v => v === "expenses" ? null : "expenses")} className="rounded-full px-3 text-xs"><ReceiptText className="mr-1 size-3.5" />Cuadre de gastos</Button>
          <Button type="button" size="sm" variant={imageTask === "notes" ? "default" : "outline"} aria-pressed={imageTask === "notes"} onClick={() => setImageTask(v => v === "notes" ? null : "notes")} className="rounded-full px-3 text-xs"><ScanText className="mr-1 size-3.5" />Leer notas</Button>
          <Button type="button" size="sm" variant={imageTask === "contract" ? "default" : "outline"} aria-pressed={imageTask === "contract"} onClick={() => setImageTask(v => v === "contract" ? null : "contract")} className="rounded-full px-3 text-xs"><FileText className="mr-1 size-3.5" />Revisar contrato</Button>
          <Button type="button" size="sm" variant={imageTask === "phone" ? "default" : "outline"} aria-pressed={imageTask === "phone"} onClick={() => setImageTask(v => v === "phone" ? null : "phone")} className="rounded-full px-3 text-xs"><ScanText className="mr-1 size-3.5" />Revisar celular</Button>
          <Button type="button" size="sm" variant={imageTask === "food" ? "default" : "outline"} aria-pressed={imageTask === "food"} onClick={() => setImageTask(v => v === "food" ? null : "food")} className="rounded-full px-3 text-xs"><ScanText className="mr-1 size-3.5" />Revisar alimento</Button>
          <Button type="button" size="sm" variant={imageTask === "qr" ? "default" : "outline"} aria-pressed={imageTask === "qr"} onClick={() => setImageTask(v => v === "qr" ? null : "qr")} className="rounded-full px-3 text-xs"><ScanText className="mr-1 size-3.5" />Analizar QR</Button>
          {imageTask && <span className="self-center text-xs text-muted-foreground">Adjunta una foto o PDF y envíalo.</span>}
        </div>
        <PromptInput
          onSubmit={handleSubmit}
          accept="image/*,application/pdf,text/html,.html,.htm,.js,.css,.txt,.json"
          multiple
          maxFiles={4}
          maxFileSize={50 * 1024 * 1024}
          onError={(err) => toast.error(err.message)}
          className="rounded-3xl border bg-card shadow-sm"
        >
          <AttachmentPreview />
          <PromptInputTextarea
            ref={textareaRef}
            autoFocus
            placeholder="Escríbele a Causa…"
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
    <Button
      variant="ghost"
      type="button"
      onClick={() => attachments.openFileDialog()}
      className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
    >
      <Paperclip className="size-4" /> Adjuntar
    </Button>
  );
}

function formatBytes(n?: number) {
  if (!n || n <= 0) return null;
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

function GeneratedFileCard({
  output,
  token,
}: {
  output: { path: string; filename: string; sizeBytes?: number; kind?: string };
  token: string | null;
}) {
  const isHtml = output.kind === "html";
  const canPreview = isHtml || output.kind === "pdf" || output.kind === "plain";
  const [showPreview, setShowPreview] = useState(false);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [html, setHtml] = useState<string | null>(null);
  const [text, setText] = useState<string | null>(null);
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const src = `/api/media?path=${encodeURIComponent(output.path)}&token=${encodeURIComponent(token ?? "")}`;
  // Fetch same-origin with the visitor cookie so downloads never hit a 401 in a new tab.
  useEffect(() => {
    let active = true;
    fetch(src, { credentials: "include" })
      .then(r => (r.ok ? r.blob() : Promise.reject(new Error(String(r.status)))))
      .then(async b => {
        if (!active) return;
        setBlob(b);
        if (isHtml) setHtml(await b.text());
        else if (output.kind === "plain") setText(await b.text());
        else if (output.kind === "pdf") setBlobUrl(URL.createObjectURL(new Blob([b], { type: "application/pdf" })));
      })
      .catch(() => active && setFailed(true));
    return () => { active = false; };
  }, [src, isHtml, output.kind]);
  function download() {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = output.filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30_000);
  }
  const Icon = isHtml || output.kind === "plain" ? FileCode2 : FileText;

  return (
    <div className={cn("mt-2 w-full rounded-lg border bg-card shadow-sm", showPreview ? "max-w-2xl" : "max-w-md")}>
      <div className="flex items-center gap-3 px-4 py-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent">
          <Icon className="size-5 text-primary" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{output.filename}</p>
          <p className="text-xs text-muted-foreground">
            Archivo listo {formatBytes(output.sizeBytes) ? `· ${formatBytes(output.sizeBytes)}` : ""}
          </p>
        </div>
        {canPreview && (
          <Button
            type="button"
            disabled={!blob}
            onClick={() => setShowPreview(v => !v)}
            className="rounded-full border px-3 py-1.5 text-xs font-medium transition-colors hover:bg-accent"
          >
            {showPreview ? "Ocultar" : "Ver previa"}
          </Button>
        )}
        <Button
          type="button"
          onClick={download}
          disabled={!blob}
          className="inline-flex disabled:opacity-50 items-center gap-1.5 rounded-full bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
        >
          <Download className="size-3.5" />
          Descargar
        </Button>
      </div>
      {failed && <p className="px-4 pb-3 text-xs text-destructive">No se pudo cargar el archivo. Recarga la página.</p>}
      {showPreview && blobUrl && (
        <iframe title={`Vista previa de ${output.filename}`} src={blobUrl} className="h-[32rem] w-full rounded-b-2xl border-t" />
      )}
      {showPreview && text !== null && (
        <pre className="max-h-[32rem] overflow-auto rounded-b-2xl border-t bg-muted p-4 text-xs">{text}</pre>
      )}
      {isHtml && showPreview && html !== null && (
        // Runs scripts (games, demos) in an opaque-origin sandbox: no access to the app or cookies.
        <iframe
          title={`Vista previa de ${output.filename}`}
          srcDoc={html}
          className="h-[32rem] w-full rounded-b-2xl border-t bg-background"
          sandbox="allow-scripts allow-modals allow-pointer-lock"
        />
      )}
    </div>
  );
}

function potatoKind(label: string): PotatoKind {
  if (/buscando/i.test(label)) return 'search';
  if (/imagen/i.test(label)) return 'image';
  if (/video/i.test(label)) return 'video';
  if (/Leyendo la página|Navegando/i.test(label)) return 'read';
  if (/archivo/i.test(label) && /Estoy/.test(label)) return 'file';
  return 'web';
}

const TOOL_NAMES: Record<string, [string, PotatoKind]> = {
  web_search: ["Búsqueda web", "search"], read_webpage: ["Navegación", "read"], generate_image: ["Imagen", "image"],
  generate_video: ["Video", "video"], generate_file: ["Archivo", "file"], generate_music: ["Música", "voice"],
  plan_website: ["Web", "web"], write_website_file: ["Web", "web"], check_website: ["Web", "web"], read_website: ["Web", "web"],
};

function UsedTools({ parts }: { parts: UIMessage["parts"] }) {
  const used = [...new Set(parts.filter(p => p.type.startsWith("tool-") && "state" in p && p.state === "output-available").map(p => p.type.slice(5)))]
    .map(n => TOOL_NAMES[n]).filter((x): x is [string, PotatoKind] => !!x);
  const unique = [...new Map(used.map(u => [u[0], u])).values()];
  if (!unique.length) return null;
  return <div className="flex flex-wrap gap-1.5">{unique.map(([name, kind]) =>
    <span key={name} className="inline-flex items-center gap-1 rounded-full border bg-muted px-2 py-0.5 text-xs text-muted-foreground"><PotatoIcon kind={kind} className="size-4" />{name}</span>)}</div>;
}

function ToolStatus({ part, label }: { part: { state: string; output?: unknown; errorText?: string }; label: string }) {
  const outErr = (part.output as { error?: string } | undefined)?.error;
  const kind = potatoKind(label);
  if (part.state === "output-error" || outErr)
    return <p className="text-sm text-destructive">⚠️ No se pudo completar: {outErr ?? part.errorText}</p>;
  if (part.state === "output-available")
    return <p className="flex items-center gap-2 text-xs text-muted-foreground"><PotatoIcon kind={kind} className="size-5 opacity-70" />{label.replace(/^.*?Estoy /, "").replace(/^Creando /, "Guardado: ").replace(/^Revisando la web$/, "Web revisada")} · Listo</p>;
  return <div className="flex items-center gap-2"><PotatoIcon kind={kind} active /><Shimmer>{`${label}…`}</Shimmer></div>;
}

// Phone photos are often several MB; the vision model rejects large images.
// Resize to max 1600px JPEG so any photo can be read.
async function shrinkImage<T extends { mediaType?: string; url: string }>(file: T): Promise<T> {
  if (!file.mediaType?.startsWith("image/") || file.mediaType === "image/gif") return file;
  try {
    const img = new Image();
    img.src = file.url;
    await img.decode();
    const scale = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return { ...file, mediaType: "image/jpeg", url: canvas.toDataURL("image/jpeg", 0.85) };
  } catch {
    return file;
  }
}

// Make sure uploads travel as data URLs and HTML files get the right type.
async function toDataUrl<T extends { mediaType?: string; url: string; filename?: string }>(file: T): Promise<T> {
  let f = file;
  if (/\.html?$/i.test(f.filename ?? "") && f.mediaType !== "text/html") f = { ...f, mediaType: "text/html" };
  else if (!f.mediaType && /\.(js|css|txt|json)$/i.test(f.filename ?? "")) f = { ...f, mediaType: "text/plain" };
  if (!f.url.startsWith("blob:")) return f;
  const blob = await (await fetch(f.url)).blob();
  const url = await new Promise<string>((res) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result));
    r.readAsDataURL(blob);
  });
  return { ...f, url };
}

function decodeHtml(url: string) {
  const m = /^data:[^,]*?(;base64)?,(.*)$/s.exec(url);
  if (!m) return "";
  try {
    return m[1]
      ? new TextDecoder().decode(Uint8Array.from(atob(m[2] ?? ""), (c) => c.charCodeAt(0)))
      : decodeURIComponent(m[2] ?? "");
  } catch {
    return "";
  }
}

// Uploaded HTML runs in a private sandbox: scripts work, but no access to the app, cookies or storage.
function UploadedHtmlPreview({ url, name }: { url: string; name: string }) {
  const [open, setOpen] = useState(true);
  const html = decodeHtml(url);
  return (
    <div className="w-full overflow-hidden rounded-lg border bg-card">
      <div className="flex items-center justify-between gap-2 px-3 py-2 text-sm">
        <span className="flex items-center gap-2 truncate">
          <FileText className="size-4 text-primary" /> {name}
        </span>
        <Button type="button" className="rounded-lg border px-2 py-1 text-xs hover:bg-accent" onClick={() => setOpen((o) => !o)}>
          {open ? "Ocultar previa" : "Ver previa"}
        </Button>
      </div>
      {open && (
        <iframe
          title={name}
          srcDoc={html}
          sandbox="allow-scripts allow-modals allow-pointer-lock"
          className="h-[28rem] w-full border-t bg-background"
        />
      )}
    </div>
  );
}
