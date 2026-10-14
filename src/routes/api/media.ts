import { createFileRoute } from "@tanstack/react-router";

import { authenticateRequest } from "@/lib/chat.server";

export const Route = createFileRoute("/api/media")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        let auth: Awaited<ReturnType<typeof authenticateRequest>>;
        try {
          auth = await authenticateRequest(request);
        } catch {
          return new Response("Unauthorized", { status: 401 });
        }

        const path = new URL(request.url).searchParams.get("path");
        if (!path || !path.startsWith(`${auth.userId}/`) || path.includes("..")) {
          return new Response("Forbidden", { status: 403 });
        }

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data, error } = await supabaseAdmin.storage.from("media").download(path);
        if (error || !data) return new Response("Not found", { status: 404 });

        return new Response(data, {
          headers: {
            "Content-Type": data.type || "application/octet-stream",
            "Cache-Control": "private, max-age=3600",
          },
        });
      },
    },
  },
});
