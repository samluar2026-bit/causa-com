import { createFileRoute } from "@tanstack/react-router";

import { authenticateRequest, pollVideoJob } from "@/lib/chat.server";

export const Route = createFileRoute("/api/video-status")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        let auth: Awaited<ReturnType<typeof authenticateRequest>>;
        try {
          auth = await authenticateRequest(request);
        } catch {
          return Response.json({ error: "Unauthorized" }, { status: 401 });
        }

        const id = new URL(request.url).searchParams.get("id");
        if (!id) return Response.json({ error: "Missing id" }, { status: 400 });

        try {
          const result = await pollVideoJob(auth.userId, id);
          return Response.json(result);
        } catch (err) {
          return Response.json(
            { status: "failed", error: err instanceof Error ? err.message : "Unknown error" },
            { status: 200 },
          );
        }
      },
    },
  },
});
