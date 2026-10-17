import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export const newGuestThread = createServerFn({ method: "POST" }).handler(async () => {
  const { guestSession } = await import("./guest-session.server");
  const { supabase, userId } = await guestSession(true);
  const { data, error } = await supabase.from("threads").insert({ user_id: userId }).select("id").single();
  if (error || !data) throw new Error("No se pudo crear el chat");
  return data;
});

export const listGuestThreads = createServerFn({ method: "GET" }).handler(async () => {
  const { guestSession } = await import("./guest-session.server");
  const { supabase, userId } = await guestSession();
  const { data, error } = await supabase.from("threads").select("id,title,updated_at").eq("user_id", userId).order("updated_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
});

export const readGuestThread = createServerFn({ method: "GET" }).inputValidator(z.object({ id: z.string().uuid() })).handler(async ({ data: input }) => {
  const { guestSession } = await import("./guest-session.server");
  const { supabase, userId } = await guestSession();
  const { data: thread } = await supabase.from("threads").select("id,title").eq("id", input.id).eq("user_id", userId).single();
  if (!thread) throw new Error("Este chat no está disponible en este navegador");
  const { data, error } = await supabase.from("messages").select("data").eq("thread_id", input.id).eq("user_id", userId).order("created_at");
  if (error) throw error;
  return { thread, rows: data ?? [] };
});

export const deleteGuestThread = createServerFn({ method: "POST" }).inputValidator(z.object({ id: z.string().uuid() })).handler(async ({ data }) => {
  const { guestSession } = await import("./guest-session.server");
  const { supabase, userId } = await guestSession();
  const { error } = await supabase.from("threads").delete().eq("id", data.id).eq("user_id", userId);
  if (error) throw error;
});