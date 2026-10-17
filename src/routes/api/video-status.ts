import { guestSession } from "@/lib/guest-session.server";
import { createFileRoute } from "@tanstack/react-router";

import { pollVideoJob } from "@/lib/chat.server";

export const Route = createFileRoute("/api/video-status")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        let auth: Awaited<ReturnType<typeof guestSession>>;
        try {
          auth = await guestSession();
        } catch {
          return Response.json({ error: "Unauthorized" }, { status: 401 });
        }

        const id = new URL(request.url).searchParams.get("id");
        if (!id) return Response.json({ error: "Missing id" }, { status: 400 });
        const { data: ownedJob } = await auth.supabase.from("messages")
          .select("id").eq("user_id", auth.userId)
          .contains("data", { parts: [{ type: "tool-generate_video", output: { jobId: id } }] })
          .limit(1);
        if (!ownedJob?.length) return Response.json({ error: "Video not found" }, { status: 404 });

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
