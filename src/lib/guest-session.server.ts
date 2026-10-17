import { getCookie, getRequest, getRequestHeader, setCookie, setResponseHeader } from "@tanstack/react-start/server";
import { guestCookieOptions } from "./guest-cookie";

const COOKIE = "causa-visitor";
export async function guestSession(create = false) {
  setResponseHeader("Cache-Control", "private, no-store");
  const secure = import.meta.env.PROD || new URL(getRequest().url).protocol === "https:" || getRequestHeader("x-forwarded-proto")?.split(",")[0]?.trim() === "https";
  const cookieOptions = guestCookieOptions(secure);
  let token = getCookie(COOKIE);
  if (!token && !create) throw new Error("Abre un nuevo chat para continuar");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const sessions = () => supabaseAdmin.from("guest_chat_sessions" as never);
  if (token) {
    const hash = await tokenHash(token);
    const { data } = await sessions().select("id").eq("token_hash", hash).gt("expires_at", new Date().toISOString()).single();
    const row = data as unknown as { id: string } | null;
    if (row) {
      setCookie(COOKIE, token, cookieOptions);
      return { supabase: supabaseAdmin, userId: row.id };
    }
    if (!create) throw new Error("Tu sesión ha caducado; abre un nuevo chat");
  }
  token = `${crypto.randomUUID()}${crypto.randomUUID()}`;
  const { data, error } = await sessions().insert({ token_hash: await tokenHash(token) } as never).select("id").single();
  const row = data as unknown as { id: string } | null;
  if (error || !row) throw new Error("No se pudo abrir el chat");
  setCookie(COOKIE, token, cookieOptions);
  return { supabase: supabaseAdmin, userId: row.id };
}

async function tokenHash(token: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, "0")).join("");
}