import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

type Part = { type: string; text?: string };

export const listMemory = createServerFn({ method: "GET" }).handler(async () => {
  const { rememberedMessages } = await import("./memory.server");
  const { rows } = await rememberedMessages();
  return rows
    .map((r) => {
      const d = r.data as unknown as { role?: string; parts?: Part[] };
      const text = (d.parts ?? []).filter((p) => p.type === "text").map((p) => p.text ?? "").join(" ").trim();
      return { id: r.id as string, role: d.role === "user" ? "Tú" : "Causa", text: text.slice(0, 300), createdAt: r.created_at as string };
    })
    .filter((r) => r.text);
});

export const forgetMemory = createServerFn({ method: "POST" })
  .inputValidator(z.object({ id: z.string().uuid().optional(), all: z.boolean().optional() }))
  .handler(async ({ data }) => {
    const { rememberedMessages } = await import("./memory.server");
    const { supabase, userId, control } = await rememberedMessages();
    const row = {
      visitor_id: userId,
      forgotten_before: data.all ? new Date().toISOString() : control?.forgotten_before ?? null,
      excluded_ids: data.all ? [] : [...new Set([...(control?.excluded_ids ?? []), ...(data.id ? [data.id] : [])])],
    };
    const { error } = await supabase.from("visitor_memory_controls").upsert(row);
    if (error) throw new Error("No se pudo borrar el recuerdo.");
    return { ok: true };
  });
