import { useEffect, useState } from "react";
import { Loader2, VideoIcon } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";

type VideoState =
  | { status: "in_progress"; progress: number | null }
  | { status: "completed"; path: string }
  | { status: "failed"; error: string };

export function VideoJobCard({ jobId, token }: { jobId: string; token: string | null }) {
  const [state, setState] = useState<VideoState>({ status: "in_progress", progress: null });

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;

    async function poll() {
      try {
        const res = await fetch(`/api/video-status?id=${encodeURIComponent(jobId)}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const json = await res.json();
        if (cancelled) return;
        if (json.status === "completed") {
          setState({ status: "completed", path: json.path });
          return;
        }
        if (json.status === "failed") {
          setState({ status: "failed", error: json.error ?? "Falló la generación" });
          return;
        }
        setState({ status: "in_progress", progress: json.progress ?? null });
        timer = setTimeout(poll, 6000);
      } catch {
        if (!cancelled) timer = setTimeout(poll, 10000);
      }
    }

    poll();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [jobId, token]);

  if (state.status === "completed") {
    return (
      <video
        controls
        playsInline
        className="mt-2 w-full max-w-md rounded-2xl border shadow-sm"
        src={`/api/media?path=${encodeURIComponent(state.path)}&token=${encodeURIComponent(token ?? "")}`}
      />
    );
  }

  if (state.status === "failed") {
    return (
      <div className="mt-2 rounded-2xl border border-destructive/40 bg-destructive/10 p-4 text-sm">
        😅 No pude generar este video: {state.error}
      </div>
    );
  }

  return (
    <div className="mt-2 flex items-center gap-3 rounded-2xl border bg-card p-4 text-sm text-muted-foreground">
      <Loader2 className="size-4 animate-spin text-primary" />
      <VideoIcon className="size-4" />
      Generando tu video… esto toma 1-3 minutos 🎬
      {state.progress != null && <span>{Math.round(state.progress * 100)}%</span>}
    </div>
  );
}
