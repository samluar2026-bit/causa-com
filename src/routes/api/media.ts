import { createFileRoute } from "@tanstack/react-router";

import { guestSession } from "@/lib/guest-session.server";
import { ownsMediaPath } from "@/lib/guest-access";

export const Route = createFileRoute("/api/media")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        let auth: Awaited<ReturnType<typeof guestSession>>;
        try {
          auth = await guestSession();
        } catch {
          return new Response("Unauthorized", { status: 401 });
        }

        const url = new URL(request.url);
        const path = url.searchParams.get("path");
        if (!path || !ownsMediaPath(auth.userId, path)) {
          return new Response("Forbidden", { status: 403 });
        }
        const isDownload = url.searchParams.get("download") === "1";

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data, error } = await supabaseAdmin.storage.from("media").download(path);
        if (error || !data) return new Response("Not found", { status: 404 });

        const headers: Record<string, string> = {
          "Content-Type": data.type || "application/octet-stream",
          "Cache-Control": "private, max-age=3600",
          "Content-Security-Policy": "sandbox; default-src 'none'; style-src 'unsafe-inline'; img-src data:",
          "X-Content-Type-Options": "nosniff",
        };
        if (isDownload) {
          const name = path.split("/").pop() ?? "archivo";
          headers["Content-Disposition"] = `attachment; filename="${name.replace(/[^\w.\- ]+/g, "_")}"`;
        }

        return new Response(data, { headers });
      },
    },
  },
});
