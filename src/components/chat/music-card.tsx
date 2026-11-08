import { useEffect, useState } from "react";
import { Download, Music } from "lucide-react";
import { Button } from "@/components/ui/button";
import { renderSong, toWav, type Song } from "@/lib/music";

export function MusicCard({ song }: { song: Song }) {
  const [url, setUrl] = useState<string>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let u: string | undefined;
    renderSong(song).then(b => { u = URL.createObjectURL(toWav(b)); setUrl(u); }).catch(() => setFailed(true));
    return () => { if (u) URL.revokeObjectURL(u); };
  }, [song]);
  const name = `${song.title.replace(/[^\w\- áéíóúñ]/gi, "").trim() || "cancion"}.wav`;
  return <div className="mt-2 w-full max-w-md space-y-2 rounded-lg border bg-card p-3">
    <p className="flex items-center gap-2 text-sm font-medium"><Music className="size-4 text-primary" />{song.title} · {song.bpm} BPM</p>
    {failed ? <p className="text-sm text-destructive">Tu navegador no pudo crear el audio.</p> : url ? <>
      <audio controls src={url} className="w-full" />
      <Button asChild size="sm" variant="outline"><a href={url} download={name}><Download className="size-4" />Descargar</a></Button>
    </> : <p className="text-sm text-muted-foreground">Mezclando la canción…</p>}
  </div>;
}
