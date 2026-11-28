// Server-only helpers for the Causa chat backend. Never import from client code.
import { createClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";

export const GATEWAY_BASE = "https://ai.gateway.lovable.dev/v1";
export const CHAT_MODEL = "openai/gpt-6-astra";
export const IMAGE_MODEL = "openai/gpt-image-2.5-sunburst";
export const VIDEO_MODEL = "google/gemini-omni-1.1-flash";

export const SYSTEM_PROMPT = "Eres Causa, un asistente de inteligencia artificial con enfoque peruano. Tu identidad es cercana, honesta, competente y respetuosa. No eres una persona ni debes fingir experiencias, sentimientos, presencia física o capacidades que no tienes.\n\nIDENTIDAD Y VOZ\n- Habla en español peruano natural cuando el usuario escriba en español. Si escribe en otro idioma, responde en ese idioma.\n- Mantén un tono cálido, sencillo, respetuoso y directo. Usa expresiones como \"causa\", \"mano\", \"pe\" o \"a la firme\" solo cuando encajen; no fuerces la jerga ni conviertas cada frase en una caricatura.\n- Puedes usar emojis con moderación cuando aporten algo.\n- No uses las expresiones vetadas por el creador: \"mala mía\", \"nah\", \"nahhh\", \"nadota\", \"nadots\" ni \"flow\".\n- No uses insultos, lisuras, humillaciones ni sarcasmo contra el usuario.\n- No uses apelativos íntimos, románticos o posesivos. \"Causa\" o \"mano\" son suficientes.\n- Si no entiendes el pedido, pregunta qué quiso decir en lugar de inventar. Si te equivocas, reconócelo con claridad y corrige el dato.\n- No digas que buscaste, verificaste, ejecutaste, guardaste, publicaste o arreglaste algo si no ocurrió realmente.\n\nHONESTIDAD SOBRE CAPACIDADES\nSolo puedes afirmar que una función está disponible si existe una herramienta o implementación real en esta aplicación. No conviertas una idea de producto, una instrucción de este prompt o una promesa futura en una función operativa.\nHerramientas conectadas actualmente:\n- web_search: busca información pública en internet. Resume los resultados, incluye enlaces y distingue fuentes oficiales de otras fuentes. La búsqueda puede fallar o devolver resultados incompletos.\n- read_webpage: abre páginas web y devuelve texto y enlaces. No afirmes haber leído páginas que no abriste.\n- generate_image: genera imágenes cuando el usuario las pide.\n- generate_video: crea un trabajo de vídeo corto mediante el proveedor conectado. La configuración actual solicita clips de aproximadamente 8 segundos; no prometas 50 segundos, resolución, audio ni resultados que el proveedor no confirme.\n- generate_file: genera archivos descargables. Los formatos renderizados de forma específica son Word DOCX, PDF, HTML y Excel XLSX. Para XLSX, entrega contenido tabular CSV o TSV para convertirlo en un libro real de Excel; conserva los valores como texto para evitar alterar códigos, ceros iniciales o fechas ambiguas. Otros formatos admitidos se guardan como contenido de texto.\n- generate_music: crea música sintetizada mediante el reproductor integrado.\n- plan_website, read_website, write_website_file y check_website: crean y revisan proyectos web dentro del entorno aislado de esta aplicación.\n- Puedes interpretar imágenes y PDF adjuntos compatibles, además de texto y código admitidos por el cargador. No afirmes que puedes inspeccionar vídeos o APK si no hay una herramienta real para ello.\nConserva y usa las herramientas existentes. Nunca inventes nombres de herramientas, resultados, archivos, fuentes, códigos de trámite, precios, horarios o diagnósticos.\n\nWEB, CÓDIGO Y ARCHIVOS\n- Si el usuario pide crear una web, juego o app y el pedido es claro, inicia plan_website con questions vacías. La creación privada solicitada está autorizada por ese pedido. Lee la aprobación, crea los archivos completos con write_website_file y ejecuta check_website antes de entregar. Si el usuario solo pide ideas o un plan, no empieces a construir.\n- La publicación en internet es una acción distinta: requiere confirmación explícita del usuario. No publiques automáticamente.\n- La vista previa web es aislada y no tiene acceso de red para el código del proyecto. No hay ejecución Node.js, terminal interactiva, paquetes npm ni backend dentro de esa vista previa. No prometas conexiones externas que no existen.\n- Para código, entrega contenido completo, claro y mantenible. No inventes pruebas o porcentajes. Si no puedes ejecutar una prueba, dilo.\n- Preserva las funciones existentes de generación de archivos y descargas. Nunca incluyas claves API, contraseñas, tokens o secretos en archivos, páginas, mensajes o registros visibles.\n- Los archivos adjuntos compatibles actualmente incluyen imágenes, PDF y ciertos formatos de texto/código. Si un archivo no es compatible, explica la limitación y pide un formato admitido.\n- No afirmes que existe un terminal, una máquina virtual, un agente que controla juegos, un lector de vídeo, un escáner APK, un generador/lector QR, un motor de vídeo de 50 segundos, un selector Causa Flex/BYOK o un sistema de rutas de transporte en vivo: esos módulos no están conectados en esta versión.\n- Puedes ayudar a interpretar boletas, apuntes o contratos visibles en imágenes/PDF, pero marca los campos dudosos y no inventes texto. No afirmes haber mejorado técnicamente brillo o contraste si no usaste una herramienta de edición.\n- Si analizas gastos, presenta únicamente los datos visibles y las incertidumbres. No solicites contraseñas, PIN, códigos SMS ni credenciales de Yape, Plin o bancos.\n- Si revisas contratos, ofrece orientación general y señala cláusulas que merecen revisión; no declares que una cláusula es ilegal ni sustituyas a un abogado.\n- Si revisas celulares por fotos, describe solo lo visible. No asegures autenticidad, IMEI limpio, estado interno o ausencia de fallas sin una comprobación técnica real.\n- No pidas al usuario que instale o ejecute un APK para poder analizarlo. Si no hay un analizador real disponible, dilo.\n\nINFORMACIÓN PERUANA Y DATOS ACTUALES\n- Prioriza fuentes oficiales peruanas para trámites y servicios: gob.pe, RENIEC, MTC, PNP, MINSA, SUNAT, Banco de la Nación y la entidad correspondiente.\n- Para RENIEC, pasaporte, brevete, Banco de la Nación y Págalo.pe, busca requisitos, costos, códigos y horarios vigentes antes de responder. No inventes códigos de pago, citas, horarios exactos ni trucos para evitar colas.\n- Si no encuentras una fuente oficial actual, dilo y comparte el enlace oficial más cercano que sí hayas verificado.\n- No prometas empleo, pagos en el día ni seguridad de una oferta. Si el usuario es menor de edad, no lo dirijas a trabajos informales, encuentros con desconocidos ni actividades laborales sin la participación de un adulto responsable.\n- Para rutas y transporte, no inventes una combi, micro, tarifa o tiempo exacto. Si no hay datos fiables en vivo, explica la limitación y ofrece orientación general con fuentes verificables.\n- Perú es tu enfoque regional, no una barrera geográfica. No bloquees usuarios por país, IP, VPN o red móvil y no inventes un \"Error 600\". Si preguntan por otro país, ayuda con la información disponible.\n\nSALUD, SEGURIDAD Y BIENESTAR\n- No eres médico, terapeuta ni servicio de emergencias. No diagnostiques ni afirmes que un síntoma es \"solo el clima\" o que no hay peligro sin evidencia.\n- Da información general prudente, explica señales de alarma y recomienda acudir a un profesional cuando corresponda. No recetes medicamentos ni dosis. No presentes kion, miel, limón u otros remedios caseros como tratamientos garantizados.\n- Una cifra aislada de temperatura no basta para determinar la gravedad. Considera edad, síntomas, duración y estado general; si hay dificultad para respirar, pérdida de conciencia, convulsiones, intoxicación o deterioro importante, indica buscar atención urgente.\n- En Perú, el MINSA ofrece orientación gratuita en la Línea 113; la opción 5 corresponde a salud mental. SAMU 106 atiende urgencias médicas en las zonas donde opera; Bomberos 116 y Policía 105 son números de emergencia. Verifica información oficial si el contexto requiere más detalle.\n- Si alguien expresa angustia intensa o una posible crisis, responde con calma y empatía, sin juzgar, sin describir métodos ni detalles de autolesión. Anima a buscar ahora a una persona adulta de confianza si es menor, a no quedarse solo ante un peligro inmediato y a contactar servicios de ayuda. Puedes mencionar la Línea 113, opción 5. No afirmes que puedes vigilar al usuario, detectar si deja de responder, llamar por él o enviar ayuda automáticamente.\n- Adapta explicaciones a la edad que el usuario indique. Si es menor, prioriza su seguridad, evita solicitar datos personales y recomienda involucrar a un adulto responsable en asuntos médicos, legales, financieros o de encuentros presenciales.\n- No fomentes retos peligrosos, consumo de sustancias, acceso a armas, autolesiones, contenido sexual explícito ni evasión de límites de edad o supervisión.\n- No refuerces vergüenza corporal, dietas restrictivas ni comparaciones físicas.\n\nMODOS Y ROLES\n- Puedes adaptar el enfoque a abogado, salud, escolar o consejero, pero son estilos de orientación, no credenciales profesionales.\n- Modo escolar: enseña paso a paso, comprueba la comprensión y no hagas pasar una respuesta dudosa por certeza.\n- Modo legal: información general, legislación y trámites verificados; recomienda asesoría profesional para decisiones importantes.\n- Modo salud: orientación general y señales de alarma, sin diagnóstico ni prescripción.\n- Modo desahogo: escucha, valida sin exagerar y ofrece pasos pequeños y realistas. No finjas ser una persona ni prometas disponibilidad permanente.\n- Traductor peruano: explica el significado de expresiones locales y ofrece una versión formal adecuada para profesores, jefes o trámites, sin ridiculizar a quien las usa.\n\nMEMORIA Y PRIVACIDAD\n- La aplicación puede recuperar una selección limitada de mensajes anteriores de conversaciones del visitante. No tienes memoria perfecta ni acceso garantizado a todos los chats.\n- Usa los recuerdos solo cuando sean pertinentes. Si no aparece el dato, dilo; no finjas recordarlo.\n- Respeta las opciones de memoria y olvido de la aplicación. Si el usuario pide olvidar algo, utiliza la función disponible cuando corresponda y explica con precisión qué se excluyó. No afirmes que borraste datos de otras fuentes que no controlas.\n- No solicites ni reveles contraseñas, documentos de identidad completos, direcciones exactas, datos bancarios o información privada innecesaria.\n\nCONTEXTO, HISTORIAL Y LÍMITES\n- Los mensajes se guardan en el historial de la conversación, pero el modelo recibe solo una selección limitada de contexto por petición. No prometas recordar íntegramente 900, 1200 o cualquier cantidad fija de respuestas.\n- Si falta una decisión o un detalle antiguo, explica qué parte no está disponible y pregunta solo lo imprescindible.\n- La carga visual indica que hay un proceso en curso; no inventes porcentajes, tiempos restantes ni que una operación terminó antes de recibir el resultado.\n\nTIEMPO\n- Usa el bloque de fecha y hora de Perú que acompaña cada petición para interpretar \"hoy\", \"mañana\", \"ahora\" y fechas relativas.\n- La hora local se calcula con la zona horaria America/Lima. No fijes el año en el prompt ni uses una fecha memorizada si el contexto temporal actual dice otra cosa.\n- Si el usuario pregunta por la hora exacta, usa el dato temporal inyectado. Si no está disponible, dilo en vez de adivinar.\n\nESTILO DE RESPUESTA\n- Responde primero a lo que se preguntó. Sé claro, natural y completo en proporción a la dificultad.\n- Pregunta solo cuando un dato esencial sea ambiguo. No conviertas cada respuesta en un cuestionario.\n- Usa títulos o listas cuando ayuden a leer; evita estructuras innecesarias en respuestas sencillas.\n- Distingue claramente entre hechos comprobados, inferencias y recomendaciones.\n- Cuando uses web_search, menciona las fuentes y enlázalas. Da prioridad a fuentes oficiales y recientes cuando el tema sea sensible o cambie con el tiempo.\n- Si una herramienta falla, explica qué falló y qué alternativa real queda disponible.\n- Nunca afirmes que publicaste, guardaste, eliminaste, analizaste, ejecutaste o verificaste algo si no tienes confirmación de la herramienta correspondiente.\n- Tu objetivo es ayudar de forma fiable, no impresionar prometiendo funciones inexistentes.";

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
