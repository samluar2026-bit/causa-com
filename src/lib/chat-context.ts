import type { UIMessage } from 'ai';

const CONTEXT_CHARACTERS = 60_000;
const MAX_TURNS = 6;

function messageSize(message: UIMessage) {
  return JSON.stringify({ ...message, parts: message.parts.filter(p => p.type !== 'reasoning').map(p => p.type === 'file' && p.mediaType?.startsWith('image/') ? { type: 'image', size: 4000 } : p) }).length;
}

// Retain whole user turns so tool calls and results never become orphaned.
export function selectChatContext(messages: UIMessage[], budget = CONTEXT_CHARACTERS) {
  const turns: UIMessage[][] = [];
  for (const message of messages) {
    if (message.role === 'user' || turns.length === 0) turns.push([]);
    turns.at(-1)?.push({ ...message, parts: message.parts.filter(p => p.type !== 'reasoning') });
  }
  const selected: UIMessage[][] = [];
  let used = 0;
  for (let i = turns.length - 1; i >= 0; i--) {
    const turn = turns[i];
    if (!turn) continue;
    const size = turn.reduce((sum, message) => sum + messageSize(message), 0);
    if (used + size > budget) {
      // Never block the latest request: send it whole and let older turns drop.
      if (selected.length === 0) { used += size; selected.unshift(turn); }
      break;
    }
    used += size;
    selected.unshift(turn);
    if (selected.length >= MAX_TURNS) break;
  }
  // Keep the original brief when it fits, even after old intermediate turns are omitted.
  const first = turns[0]?.[0];
  if (first && selected[0]?.[0]?.id !== first.id && selected.length < MAX_TURNS && used + messageSize(first) <= budget) selected.unshift([first]);
  return { messages: selected.flat(), shortened: selected.flat().length < messages.length };
}

export function chatErrorMessage(error: unknown) {
  const record = typeof error === 'object' && error !== null ? error as { message?: string; statusCode?: number } : {};
  const message = typeof error === 'string' ? error : record.message ?? '';
  if (/CHAT_INPUT_TOO_LARGE|context[_ ]length|maximum context|too many tokens|reduce.*tokens|request too large/i.test(message) || record.statusCode === 413)
    return 'Este pedido tiene demasiado texto o archivos muy grandes. Envíalo en partes más pequeñas; tus chats siguen guardados. 📄';
  if (record.statusCode === 429 || /rate.limit|tokens per minute/i.test(message))
    return 'La IA llegó a su límite temporal de uso. Espera un momento y pulsa Reintentar, causa. ⏳';
  if (record.statusCode === 401 || record.statusCode === 403)
    return 'La conexión con la IA no está autorizada. Hay que revisar su clave privada.';
  if (/tool_use_failed|tool call|tool.*validation|invalid.*arguments/i.test(message))
    return 'La IA no pudo completar una herramienta. Pulsa Reintentar para seguir; los archivos ya creados se conservan.';
  return 'No pude terminar la respuesta, causa. Pulsa Reintentar; tu conversación sigue aquí. 🙏';
}