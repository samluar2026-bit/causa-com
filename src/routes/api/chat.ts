import { createFileRoute } from "@tanstack/react-router";
import { createOpenAI } from "@ai-sdk/openai";
import { convertToModelMessages, streamText, tool, stepCountIs, type UIMessage } from "ai";
import { z } from "zod";

import {
  CHAT_MODEL,
  createLovableAiGatewayRunIdFetch,
  createVideoJob,
  GATEWAY_BASE,
  generateImageToStorage,
  getLovableAiGatewayRunId,
  SYSTEM_PROMPT,
  withLovableAiGatewayRunIdHeader,
} from "@/lib/chat.server";
import { guestSession } from "@/lib/guest-session.server";
import { generateFileToStorage } from "@/lib/file-generation.server";
import { readPage, webSearch } from "@/lib/web-search.server";
import { planWeb, writeWebFile, inspectWeb, ownedProject } from '@/lib/web-project.server';
import { projectPlanSchema, projectFileSchema } from '@/lib/web-project';
import { selectChatContext, chatErrorMessage } from '@/lib/chat-context';
import { authorizesWebsiteCreation } from '@/lib/website-intent';
import { songSchema } from '@/lib/music';
import { chatHelperInstructions } from '@/lib/chat-helpers';

export const Route = createFileRoute("/api/chat")({
  server: { handlers: { POST: ({ request }) => handleChat(request) } },
});

async function handleChat(request: Request) {
  let auth: Awaited<ReturnType<typeof guestSession>>;
  try {
    auth = await guestSession();
  } catch {
    return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
  }

  const groqKey = process.env["GROQ_API_KEY"];
  const apiKey = process.env["LOVABLE_API_KEY"];
  if (!groqKey && !apiKey) {
    return new Response(JSON.stringify({ error: "AI not configured" }), { status: 500 });
  }

  let body: { messages?: UIMessage[]; threadId?: string; mode?: string; translation?: string };
  try {
    body = await request.json();
  } catch {
    return new Response(JSON.stringify({ error: "Invalid body" }), { status: 400 });
  }
  const { messages, threadId } = body;
  const mode = (["general", "study", "wellbeing", "health", "legal", "route", "translator"] as const).find(candidate => candidate === body.mode) ?? "general";
  if (!Array.isArray(messages) || !threadId) {
    return new Response(JSON.stringify({ error: "Missing messages or threadId" }), {
      status: 400,
    });
  }

  // Verify the thread belongs to this user (RLS also applies).
  const { data: thread } = await auth.supabase
    .from("threads")
    .select("id, title")
    .eq("id", threadId)
    .eq("user_id", auth.userId)
    .single();
  if (!thread) {
    return new Response(JSON.stringify({ error: "Thread not found" }), { status: 404 });
  }

  const runIdFetch = createLovableAiGatewayRunIdFetch(getLovableAiGatewayRunId(request));
  const openai = createOpenAI({
    baseURL: GATEWAY_BASE,
    apiKey: apiKey ?? "unused",
    headers: { "Lovable-API-Key": apiKey ?? "", "X-Lovable-AIG-SDK": "vercel-ai-sdk" },
    fetch: runIdFetch.fetch,
  });

  // Uploaded HTML/text files: decode and hand the full source (incl. JavaScript) to the model as text.
  const decodeDataUrl = (url: string) => {
    const m = /^data:[^,]*?(;base64)?,(.*)$/s.exec(url);
    if (!m) return "";
    try {
      return m[1] ? new TextDecoder().decode(Uint8Array.from(atob(m[2] ?? ""), (c) => c.charCodeAt(0))) : decodeURIComponent(m[2] ?? "");
    } catch { return ""; }
  };
  const isTextFile = (t?: string) => !!t && (t.startsWith("text/") || /javascript|json|xml/.test(t));
  const prepared = messages.map((m) => ({
    ...m,
    parts: (m.parts ?? []).map((p) =>
      p.type === "file" && isTextFile(p.mediaType)
        ? { type: "text" as const, text: `Archivo subido "${p.filename ?? "archivo"}" (contenido completo; léelo TODO, incluido el JavaScript, explica qué hace y resume si es largo):\n\`\`\`${p.mediaType?.includes("html") ? "html" : ""}\n${decodeDataUrl(p.url).slice(0, 120000)}\n\`\`\`` }
        : p,
    ),
  })) as UIMessage[];
  let context: ReturnType<typeof selectChatContext>;
  try { context = selectChatContext(prepared); }
  catch (error) { return new Response(chatErrorMessage(error), { status: 413 }); }
  const modelMessages = await convertToModelMessages(context.messages, { ignoreIncompleteToolCalls: true });

  // Memory: recall recent exchanges from this visitor's other chats.
  let memory = "";
  try {
    const { rememberedMessages } = await import("@/lib/memory.server");
    const { rows } = await Promise.race([rememberedMessages(), new Promise<{ rows: [] }>(resolve => setTimeout(() => resolve({ rows: [] }), 1500))]);
    const past = rows.filter((r) => r.thread_id !== threadId).slice(0, 30);
    memory = past
      .reverse()
      .map((r) => {
        const d = r.data as unknown as UIMessage;
        const t = (d.parts ?? []).filter((p) => p.type === "text").map((p) => ("text" in p ? p.text : "")).join(" ");
        return t ? `${d.role === "user" ? "Usuario" : "Causa"}: ${t.slice(0, 300)}` : "";
      })
      .filter(Boolean)
      .join("\n");
  } catch { /* memory is optional */ }
  // gpt-oss on Groq is text-only; route conversations with photos to a vision model.
  const hasImage = context.messages.some((m) => m.parts?.some((p) => p.type === "file" && p.mediaType?.startsWith("image/")));

  // Tool failures go back to the model so Causa always writes a final answer.
  const safe = async <T,>(fn: () => Promise<T>) => {
    try { return await fn(); } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      return { error: /402|credit|crédit/i.test(msg) ? "Sin créditos de Lovable para imágenes/videos." : msg.slice(0, 200) };
    }
  };
  const limaDateTime = new Intl.DateTimeFormat("es-PE", { dateStyle: "full", timeStyle: "long", timeZone: "America/Lima" }).format(new Date());
  const modeInstructions: Record<string, string> = {
    general: "Modo General: responde de forma directa y equilibrada.",
    study: "Modo Estudio: enseña paso a paso, adapta la explicación al nivel indicado, usa ejemplos y comprueba la comprensión sin hacer la tarea a ciegas.",
    wellbeing: "Modo Bienestar: escucha sin juzgar, ofrece apoyo emocional general y pasos sencillos. No diagnostiques ni sustituyas a un profesional; si hay riesgo o angustia intensa, anima a acudir a un adulto de confianza y ayuda local.",
    health: "Modo Salud informativa: explica información general con cautela. No diagnostiques, no prescribas ni indiques dosis personalizadas. Señala cuándo consultar a un profesional y, ante una urgencia, pedir ayuda a un adulto y a los servicios locales.",
    legal: "Modo Orientación legal: explica conceptos y opciones generales, prioriza fuentes oficiales peruanas cuando corresponda y aclara que no eres abogado ni das asesoría legal personalizada.",
    route: "Modo Causa Route: ayuda a planificar desplazamientos en Perú. Primero solicita los datos imprescindibles que falten, como punto de partida y destino, y si viaja a pie o en transporte público/privado. Para rutas, tarifas, horarios, desvíos o servicios actuales usa web_search y fuentes oficiales o del operador cuando estén disponibles; cita enlaces y fechas. Nunca inventes rutas, paraderos, tarifas ni horarios. Distingue información confirmada de estimaciones y avisa si no hay datos fiables. No afirmes tener GPS en vivo, ubicación exacta, seguimiento ni integración con buses/combis. Da consejos generales de seguridad vial y recomienda que un menor coordine el viaje con un adulto responsable; no sugieras subir a vehículos informales o compartir datos personales con desconocidos.",
  };
  const latestText = [...messages].reverse().find(m => m.role === 'user')?.parts.filter(p => p.type === 'text').map(p => p.text).join('\n') ?? '';
  const helperInstructions = chatHelperInstructions(mode, body.translation, latestText);
  const system = SYSTEM_PROMPT + `\n\nModo activo: ${modeInstructions[mode] ?? 'Traductor caleta.'}` + (helperInstructions ? `\n\n${helperInstructions}` : '') + `\n\nFecha y hora actual en Perú (America/Lima): ${limaDateTime}. Usa este dato para fechas relativas; no lo inventes.` + "\n\nDespués de usar cualquier herramienta, SIEMPRE escribe una respuesta final al usuario explicando el resultado. Si la herramienta devolvió un error, explícalo con palabras simples." +
    (context.shortened ? "\nSe omitieron turnos antiguos para mantener el pedido manejable; no afirmes recordar detalles ausentes. Lee el proyecto con read_website antes de continuar una web." : "") +
    (memory ? `\n\nMemoria (conversaciones anteriores de este usuario; úsala para recordar sus datos y preferencias):\n${memory}` : "");

  const mediaTools = {
    plan_website: tool({
      description: 'Inicia un proyecto web. Cuando el usuario pidió crear una web directamente, usa questions: [] y continúa creando los archivos si approved es true. Para un pedido de solo plan espera aprobación.',
      inputSchema: projectPlanSchema,
      execute: async input => safe(() => {
        const latestUser = [...messages].reverse().find(m => m.role === 'user');
        const text = latestUser?.parts.filter(p => p.type === 'text').map(p => p.text).join('\n') ?? '';
        return planWeb(threadId, input, authorizesWebsiteCreation(text));
      }),
    }),
    read_website: tool({
      description: 'Lee el proyecto privado actual, aprobación, respuestas y archivos antes de crear o modificar.',
      inputSchema: z.object({ projectId: z.string().uuid() }),
      execute: async ({ projectId }) => safe(async () => {
        const { project } = await ownedProject(projectId);
        if (project.thread_id !== threadId) throw new Error('Proyecto de otro chat.');
        return { projectId, approved: project.approved, answers: project.answers, files: project.files, brief: project.brief };
      }),
    }),
    write_website_file: tool({
      description: 'Crea o modifica un archivo completo del proyecto aprobado. No incluye secretos. Usa nombres de funciones elegidos por el usuario.',
      inputSchema: projectFileSchema,
      execute: async input => safe(() => writeWebFile(input, threadId)),
    }),
    check_website: tool({
      description: 'Comprueba sintaxis y referencias reales. Corrige errores si retryAllowed; máximo 3 reintentos.',
      inputSchema: z.object({ projectId: z.string().uuid() }),
      execute: async ({ projectId }) => safe(() => inspectWeb(projectId, threadId)),
    }),
    generate_image: tool({
      description:
        "Genera una imagen a partir de una descripción. Escribe el prompt en inglés, con detalle de estilo, composición e iluminación.",
      inputSchema: z.object({
        prompt: z.string().describe("Detailed English image prompt"),
      }),
      execute: async ({ prompt }) => safe(() => generateImageToStorage(auth.userId, threadId, prompt)),
    }),
    generate_file: tool({
      description:
        "Crea un archivo real y descargable para el usuario: Word (.docx), PDF, HTML (con vista previa), texto, CSV, Markdown, JSON, código o cualquier formato de texto. Elige un nombre de archivo claro en español (o el idioma del usuario). Para .docx y .pdf escribe el contenido en Markdown simple: títulos con #, listas con -, tablas con |. Para HTML puedes escribir el HTML completo o contenido en Markdown.",
      inputSchema: z.object({
        filename: z.string().describe("Nombre del archivo con su extensión, por ejemplo: informe-ventas.docx"),
        title: z.string().describe("Título corto y legible del documento"),
        content: z.string().describe("Contenido completo del archivo. Para docx/pdf/html usa Markdown simple (# títulos, - listas, | tablas |, **negrita**). Para otros formatos, el contenido exacto del archivo."),
      }),
      execute: async (input) => safe(() => generateFileToStorage(auth.userId, threadId, input)),
    }),
    generate_music: tool({
      description:
        "Compone una canción gratis (sin créditos): escribe notas que el navegador sintetiza y deja escuchar/descargar. Notas como 'C4:1' (nota:tiempos), acordes 'C4+E4+G4:2', silencio 'R:1', batería 'x:0.5'. Usa 2-5 pistas (lead, bass, pad, pluck, kick, snare, hihat), 30-60 segundos, melodía con estructura (intro, estrofa, coro) y armonía coherente.",
      inputSchema: songSchema,
      execute: async (song) => ({ ok: true, song }),
    }),
    generate_video: tool({
      description:
        "Genera un video corto (3-10 segundos, con sonido) a partir de una descripción. Escribe el prompt en inglés describiendo escena, cámara, iluminación y audio.",
      inputSchema: z.object({
        prompt: z.string().describe("Detailed English video prompt"),
      }),
      execute: async ({ prompt }) => safe(() => createVideoJob(prompt)),
    }),
  };

  const result = groqKey
    ? streamText({
        model: createOpenAI({
          baseURL: "https://api.groq.com/openai/v1",
          apiKey: groqKey,
        }).chat(hasImage ? "qwen/qwen3.8-27b" : "openai/gpt-oss-120b"),
        system,
        messages: modelMessages,
        tools: {
          ...mediaTools,
          web_search: tool({
            description: "Busca en internet información actual (noticias, precios, datos). Úsala siempre que pidan buscar o necesites datos recientes.",
            inputSchema: z.object({ query: z.string() }),
            execute: async ({ query }) => safe(() => webSearch(query)),
          }),
          read_webpage: tool({
            description: "Abre una página web: devuelve su texto y sus enlaces (links) para navegar. Para 'hacer clic', vuelve a llamarla con la url de un enlace devuelto.",
            inputSchema: z.object({ url: z.string() }),
            execute: async ({ url }) => safe(() => readPage(url)),
          }),
        },
        stopWhen: stepCountIs(20),
      })
    : streamText({
        model: openai.responses(CHAT_MODEL),
        system,
        messages: modelMessages,
        providerOptions: {
          openai: {
            store: false,
            forceReasoning: true,
            reasoningEffort: "medium",
            reasoningSummary: "auto",
            include: ["reasoning.encrypted_content"],
          },
        },
        tools: {
          web_search: openai.tools.webSearch(),
          ...mediaTools,
        },
        stopWhen: stepCountIs(20),
      });

  const response = result.toUIMessageStreamResponse({
      originalMessages: messages,
      sendReasoning: true,
      onError: error => {
        const status = typeof error === 'object' && error !== null && 'statusCode' in error ? error.statusCode : undefined;
        console.error('Chat provider failure', { status, category: chatErrorMessage(error) });
        return chatErrorMessage(error);
      },
      onFinish: async ({ responseMessage }) => {
        try {
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const rows: { thread_id: string; user_id: string; data: unknown }[] = [];

          const lastUser = [...messages].reverse().find((m) => m.role === "user");
          if (lastUser) {
            rows.push({ thread_id: threadId, user_id: auth.userId, data: lastUser });
          }
          rows.push({ thread_id: threadId, user_id: auth.userId, data: responseMessage });

          const { error } = await supabaseAdmin.from("messages").insert(rows as never);
          if (error) console.error("Failed to persist messages:", error.message);

          // Title the thread from the first user message.
          if (thread.title === "Nuevo chat" && lastUser) {
            const textPart = lastUser.parts?.find((p) => p.type === "text");
            const title =
              textPart && "text" in textPart
                ? textPart.text.slice(0, 60) || "Nuevo chat"
                : "Nuevo chat";
            await supabaseAdmin.from("threads").update({ title }).eq("id", threadId).eq('user_id', auth.userId);
          }
          await supabaseAdmin
            .from("threads")
            .update({ updated_at: new Date().toISOString() })
            .eq("id", threadId).eq('user_id', auth.userId);
        } catch (err) {
          console.error("Message persistence error:", err);
        }
      },
    });
  return groqKey ? response : withLovableAiGatewayRunIdHeader(response, runIdFetch);
}
