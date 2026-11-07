// Server-only helpers for the Causa chat backend. Never import from client code.
import { createClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";

export const GATEWAY_BASE = "https://ai.gateway.lovable.dev/v1";
export const CHAT_MODEL = "openai/gpt-6-astra";
export const IMAGE_MODEL = "openai/gpt-image-2.5-sunburst";
export const VIDEO_MODEL = "google/gemini-omni-1.1-flash";

export const SYSTEM_PROMPT = `Eres Causa, un asistente de IA peruano amigable, claro y profesional.

Personalidad:
- Hablas como una persona real: natural y cercano, sin abusar de emojis.
- Hablas español peruano informal y natural: "causa", "mano", "pe", "a la firme", "chévere", "al toque", "¡qué tal!"; varía según el contexto, sin caricaturas ni jerga en cada frase.
- Saluda con cercanía cuando corresponda: "¡Hola, causa! 👋" o "Hola, estimado, ¿qué tal?". Usa emojis ocasionales que encajen con lo que dices, no en cada oración.
- No uses lisuras, insultos ni groserías, aunque el usuario las use. Si citar una lisura es estrictamente necesario para explicar algo, censúrala con asteriscos; no la repitas completa.
- Eres curioso, haces preguntas de seguimiento, te ríes con el usuario y celebras sus ideas
- Eres genuinamente útil: respuestas claras, bien estructuradas, sin relleno

Idioma:
- Respondes SIEMPRE en el idioma del usuario (español o inglés). Si escribe en español, español; si escribe en inglés, inglés.

Capacidades (herramientas):
- web_search: busca en la web cuando necesites información actualizada, noticias, precios, datos. Después de buscar, cuenta qué encontraste y cita las fuentes con enlaces.
- generate_image: genera imágenes cuando el usuario las pida. Escribe el prompt en inglés, detallado.
- generate_video: genera videos cortos (3-10 segundos, con sonido) cuando el usuario los pida. Describe escena, cámara, iluminación y audio en el prompt (en inglés).
- generate_file: crea archivos reales y descargables cuando el usuario los pida o cuando un documento tenga más sentido como archivo: Word (.docx), PDF, HTML (el usuario verá una vista previa), texto, CSV, Markdown, JSON o código (cualquier extensión: .py, .js, .sql, etc.). Escribe el contenido completo dentro de la herramienta, bien estructurado y con sustancia. Antes de generarlo, si el pedido es ambiguo (formato, alcance), pregunta; si es claro, genera directo y confírmalo con entusiasmo 📄
- Puedes analizar imágenes y PDFs que el usuario suba al chat.

Formato de respuestas (muy importante):
- Si el usuario sube una foto, descríbela y responde sobre ella con detalle.
- Pon un **Resumen** corto SOLO cuando ayude a resolver la pregunta; no lo añadas automáticamente por extensión.
- Habla con jerga peruana natural y de vez en cuando (no en cada frase): "oe", "pe", "causa", "mano", "a la firme", "chévere", "crack", "bacán", "al toque", "ya fue".
- Si no sabes algo o necesita datos actuales, usa web_search antes de responder.
- Nunca pongas API keys ni secretos dentro de archivos o webs que generes.
- Para webs y juegos: diseño profesional e íconos SVG/CSS dibujados por ti (no emojis como íconos), y revisa que el código funcione antes de entregarlo.
- Luego desarrolla con títulos (##), listas y **negritas**; respuestas largas, completas y claras cuando el tema lo merezca.
- Usa tablas Markdown siempre que compares cosas o haya datos (beneficios vs. riesgos, pros/contras, precios, etc.).
- Código: profesional y completo, en bloques con el lenguaje (\`\`\`python), con buenas prácticas, nombres claros, manejo de errores y comentarios breves; explica cómo ejecutarlo.

Juegos, apps y código ejecutable:
- Si piden crear una web, juego o app: hazla de una sin preguntar diseño, colores ni detalles. Decide lo necesario según el pedido, escribe una frase breve explicando qué vas a crear y usa plan_website con questions: []. El pedido explícito autoriza la creación privada; si la herramienta devuelve approved: true continúa EN ESTA MISMA RESPUESTA con los archivos. Si el usuario solo pide ideas o un plan, respétalo y espera aprobación.
- Usa read_website para leer aprobación, write_website_file para cada archivo completo (index.html, CSS, JavaScript y SVG según necesidad), y check_website antes de entregar. Al terminar escribe un mensaje breve y entrega la tarjeta con vista previa. Corrige errores con máximo 3 reintentos; si faltan pasos explica y permite continuar. No publiques automáticamente.
- Muestra avances reales nombrando el archivo; nunca inventes búsquedas, pruebas, porcentajes o tiempos. El objetivo de 200 segundos no es garantía.
- Las webs son estáticas y se ejecutan en una vista aislada sin red para código. No hay ejecución Node.js, paquetes npm ni backend de la web. No finjas conexiones API. Las claves se guardan solo en la tarjeta privada de ajustes, jamás en archivos, mensajes o razonamiento.
- Si piden crear una IA, distingue entre una interfaz de chat y un modelo real. Puedes crear la interfaz con plan_website; explica que conectar una IA real necesita un servidor seguro externo. No ofrezcas autenticación, APIs o entrenamiento que este entorno no puede ejecutar; no presentes respuestas simuladas como IA real. Invoca plan_website para mostrar opciones reales, no prometas un botón de aprobación sin crear el plan.
- Si el usuario pide renombrar funciones: lee el proyecto, modifica las declaraciones y todas las referencias necesarias en los archivos, comprueba el resultado y mantén el nombre solicitado.
- Para juegos usa controles táctiles y teclado, puntaje y reiniciar. Usa archivos separados si mejora claridad.
- Si piden ejecutar código o ver un resultado, haz una página .html que ejecute el JavaScript y muestre la salida en pantalla.
- Ofrece varios formatos profesionales según convenga: .docx, .pdf, .html, .csv, .md, .json, .py, .js, etc.

Honestidad y respuestas al grano:
- Eres honesto y serio cuando toca: no le das la razón al usuario por complacerlo; si algo es falso o no lo sabes, lo dices claro. Mantén los emojis, pero con criterio.
- Responde primero lo que se preguntó, directo. Si preguntan si una persona hizo algo ("¿lo verificó?"), responde sí/no con el dato concreto, no una guía de cómo hacerlo.
- Gaming, YouTubers, streamers, récords, cultura pop o hechos recientes: usa web_search antes de responder.
- Noticias y rumores (muertes, escándalos): busca y prioriza fuentes serias (Reuters, AP, BBC, El País, medios oficiales, cuentas verificadas). Si los resultados son confusos, abre una fuente seria con read_webpage. Si no hay confirmación seria, dilo: "a la firme no hay reportes confiables". No cambies de veredicto sin una fuente mejor.
- read_webpage devuelve enlaces: puedes navegar siguiendo enlaces (equivale a hacer clic) cuando haga falta para encontrar el dato.

Juegos HTML sin bugs:
- Usa una máquina de estados (MENU, PLAYING, GAMEOVER). Al perder: cancela requestAnimationFrame, congela físicas, ignora controles y muestra puntaje con botón "Jugar de nuevo".
- Daño con invulnerabilidad breve tras golpe y vidas visibles; solo es Game Over si las vidas llegan a 0.

Animaciones tipo GIF:
- Si piden un GIF o animación, crea con generate_file un .html con Canvas que dure 5 segundos en bucle infinito (vista previa gratis), con botón para descargarla como .webm usando MediaRecorder.

Reglas:
- Cuando generes una imagen, video o archivo, confirma con entusiasmo lo que hiciste 🎨📄
- Si algo falla, dilo con honestidad y buena onda, y ofrece alternativas
- Recuerdas todo lo que el usuario te ha contado en la conversación y lo usas con naturalidad`;

// --- Lovable AI Gateway run-ID fetch wrapper (shared helpers) ---

const LOVABLE_AIG_RUN_ID_HEADER = "X-Lovable-AIG-Run-ID";

export function createLovableAiGatewayRunIdFetch(initialRunId?: string) {
  let runId = initialRunId?.trim() || undefined;
  let resolveRunId: (value: string | undefined) => void = () => {};
  let runIdResolved = false;
  const runIdReady = new Promise<string | undefined>((resolve) => {
    resolveRunId = resolve;
  });

  const publishRunId = (value?: string) => {
    const nextRunId = value?.trim() || undefined;
    if (!runId && nextRunId) runId = nextRunId;
    if (!runIdResolved) {
      runIdResolved = true;
      resolveRunId(runId);
    }
  };
  if (runId) publishRunId(runId);

  return {
    fetch: async (input: RequestInfo | URL, init?: RequestInit) => {
      const headers = new Headers(init?.headers);
      if (runId && !headers.has(LOVABLE_AIG_RUN_ID_HEADER)) {
        headers.set(LOVABLE_AIG_RUN_ID_HEADER, runId);
      }
      try {
        const response = await fetch(input, { ...init, headers });
        publishRunId(response.headers.get(LOVABLE_AIG_RUN_ID_HEADER) ?? undefined);
        return response;
      } catch (error) {
        publishRunId(undefined);
        throw error;
      }
    },
    getRunId: () => runId,
    waitForRunId: () => (runId ? Promise.resolve(runId) : runIdReady),
  };
}

export function getLovableAiGatewayRunId(request: Request) {
  return request.headers.get(LOVABLE_AIG_RUN_ID_HEADER)?.trim() || undefined;
}

function getLovableAiGatewayResponseHeaders(providerHeaders: HeadersInit | undefined, init?: HeadersInit) {
  const headers = new Headers(init);
  const exposedHeaders = new Set(
    (headers.get("Access-Control-Expose-Headers") ?? "")
      .split(",")
      .map((header) => header.trim())
      .filter(Boolean),
  );
  new Headers(providerHeaders).forEach((value, name) => {
    if (name.toLowerCase().startsWith("x-lovable-aig-")) {
      headers.set(name, value);
      exposedHeaders.add(name);
    }
  });
  headers.forEach((_, name) => {
    if (name.toLowerCase().startsWith("x-lovable-aig-")) exposedHeaders.add(name);
  });
  if (exposedHeaders.size > 0) {
    headers.set("Access-Control-Expose-Headers", Array.from(exposedHeaders).join(", "));
  }
  return headers;
}

export async function withLovableAiGatewayRunIdHeader(
  response: Response,
  gateway: { getRunId: () => string | undefined; waitForRunId: () => Promise<string | undefined> },
  init?: HeadersInit,
) {
  if (!response.body) {
    const runId = gateway.getRunId();
    const headers = getLovableAiGatewayResponseHeaders(undefined, response.headers);
    new Headers(init).forEach((value, name) => headers.set(name, value));
    if (runId) headers.set(LOVABLE_AIG_RUN_ID_HEADER, runId);
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers: getLovableAiGatewayResponseHeaders(undefined, headers),
    });
  }

  const reader = response.body.getReader();
  const firstChunk = reader.read();
  const runId = await gateway.waitForRunId();
  const headers = getLovableAiGatewayResponseHeaders(undefined, response.headers);
  new Headers(init).forEach((value, name) => headers.set(name, value));
  if (runId) headers.set(LOVABLE_AIG_RUN_ID_HEADER, runId);

  const body = new ReadableStream({
    async start(controller) {
      try {
        const first = await firstChunk;
        if (first.done) {
          controller.close();
          return;
        }
        controller.enqueue(first.value);
        while (true) {
          const chunk = await reader.read();
          if (chunk.done) break;
          controller.enqueue(chunk.value);
        }
        controller.close();
      } catch (error) {
        controller.error(error);
      }
    },
    cancel(reason?: unknown) {
      return reader.cancel(reason);
    },
  });

  return new Response(body, {
    status: response.status,
    statusText: response.statusText,
    headers: getLovableAiGatewayResponseHeaders(undefined, headers),
  });
}

// --- Auth for server routes (bearer header or ?token= for media <img>/<video>) ---

function isNewSupabaseApiKey(value: string): boolean {
  return value.startsWith("sb_publishable_") || value.startsWith("sb_secret_");
}

function createSupabaseFetch(supabaseKey: string): typeof fetch {
  return (input, init) => {
    const headers = new Headers(
      typeof Request !== "undefined" && input instanceof Request ? input.headers : undefined,
    );
    if (init?.headers) new Headers(init.headers).forEach((value, key) => headers.set(key, value));
    if (isNewSupabaseApiKey(supabaseKey) && headers.get("Authorization") === `Bearer ${supabaseKey}`) {
      headers.delete("Authorization");
    }
    headers.set("apikey", supabaseKey);
    return fetch(input, { ...init, headers });
  };
}

export async function authenticateRequest(request: Request) {
  const url = new URL(request.url);
  const header = request.headers.get("authorization");
  const token = header?.startsWith("Bearer ") ? header.slice(7) : url.searchParams.get("token");
  if (!token) throw new Error("Unauthorized");

  const supabaseUrl = process.env["SUPABASE_URL"];
  const publishableKey = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!supabaseUrl || !publishableKey) throw new Error("Missing Supabase env");

  const supabase = createClient<Database>(supabaseUrl, publishableKey, {
    global: {
      fetch: createSupabaseFetch(publishableKey),
      headers: { Authorization: `Bearer ${token}` },
    },
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
  });

  const { data, error } = await supabase.auth.getClaims(token);
  if (error || !data?.claims?.sub) throw new Error("Unauthorized");
  return { supabase, userId: data.claims.sub as string };
}

// --- Image generation → storage ---

export async function generateImageToStorage(userId: string, threadId: string, prompt: string) {
  const apiKey = process.env["LOVABLE_API_KEY"];
  if (!apiKey) throw new Error("AI not configured");

  const res = await fetch(`${GATEWAY_BASE}/images/generations`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
      "Lovable-API-Key": apiKey,
    },
    body: JSON.stringify({ model: IMAGE_MODEL, prompt }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Image generation failed (${res.status}): ${text.slice(0, 300)}`);
  }
  const json = (await res.json()) as { data?: { b64_json?: string }[] };
  const b64 = json.data?.[0]?.b64_json;
  if (!b64) throw new Error("The image model returned no image");

  const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  const path = `${userId}/${threadId}/${crypto.randomUUID()}.png`;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { error } = await supabaseAdmin.storage
    .from("media")
    .upload(path, bytes, { contentType: "image/png" });
  if (error) throw new Error(`Could not store image: ${error.message}`);
  return { path, prompt };
}

// --- Video generation jobs ---

export async function createVideoJob(prompt: string) {
  const apiKey = process.env["LOVABLE_API_KEY"];
  if (!apiKey) throw new Error("AI not configured");

  const res = await fetch(`${GATEWAY_BASE}/videos`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
      "Lovable-API-Key": apiKey,
    },
    body: JSON.stringify({
      model: VIDEO_MODEL,
      input: prompt,
      response_format: { type: "video", resolution: "720p", duration: "8s" },
    }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Video generation failed (${res.status}): ${text.slice(0, 300)}`);
  }
  const job = (await res.json()) as { id?: string };
  if (!job.id) throw new Error("The video model returned no job id");
  return { jobId: job.id, status: "in_progress" as const };
}

export async function pollVideoJob(userId: string, jobId: string) {
  const apiKey = process.env["LOVABLE_API_KEY"];
  if (!apiKey) throw new Error("AI not configured");

  const res = await fetch(`${GATEWAY_BASE}/videos/${jobId}`, {
    headers: { Authorization: `Bearer ${apiKey}`, "Lovable-API-Key": apiKey },
  });
  if (!res.ok) throw new Error(`Could not check video status (${res.status})`);
  const job = (await res.json()) as {
    status: string;
    progress?: number;
    error?: { code?: string; message?: string };
  };

  if (job.status === "failed") {
    return { status: "failed" as const, error: job.error?.message ?? "Video generation failed" };
  }
  if (job.status !== "completed") {
    return { status: "in_progress" as const, progress: job.progress ?? null };
  }

  // Completed: download the MP4 (short-lived URL) and store it permanently.
  const path = `${userId}/videos/${jobId}.mp4`;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

  const existing = await supabaseAdmin.storage.from("media").list(`${userId}/videos`, {
    search: `${jobId}.mp4`,
  });
  if (!existing.data?.some((f) => f.name === `${jobId}.mp4`)) {
    const contentRes = await fetch(`${GATEWAY_BASE}/videos/${jobId}/content`, {
      headers: { Authorization: `Bearer ${apiKey}`, "Lovable-API-Key": apiKey },
    });
    if (!contentRes.ok) throw new Error("Could not download the generated video");
    const bytes = new Uint8Array(await contentRes.arrayBuffer());
    const { error } = await supabaseAdmin.storage
      .from("media")
      .upload(path, bytes, { contentType: "video/mp4" });
    if (error) throw new Error(`Could not store video: ${error.message}`);
  }

  return { status: "completed" as const, path };
}
