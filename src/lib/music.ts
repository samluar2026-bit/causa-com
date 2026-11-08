import { z } from "zod";

// Free music: the model writes a song as notes; the browser synthesizes it (no credits, no server).
export const songSchema = z.object({
  title: z.string().max(80),
  bpm: z.number().min(50).max(200),
  tracks: z.array(z.object({
    instrument: z.enum(["lead", "bass", "pad", "pluck", "kick", "snare", "hihat"]),
    volume: z.number().min(0).max(1).default(0.6),
    // "C4:1" = note C4 for 1 beat; "R:0.5" = rest; drums use "x:0.5".
    notes: z.array(z.string()).max(512),
  })).min(1).max(6),
});
export type Song = z.infer<typeof songSchema>;

const SEMI: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export function noteFreq(note: string): number | null {
  const m = /^([A-G])(#|b)?(-?\d)$/.exec(note.trim());
  if (!m) return null;
  const midi = (Number(m[3]) + 1) * 12 + SEMI[m[1]!]! + (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0);
  return 440 * 2 ** ((midi - 69) / 12);
}

export function parseStep(step: string) {
  const [n = "R", b = "1"] = step.split(":");
  const beats = Math.min(16, Math.max(0.125, Number(b) || 1));
  return { notes: n.split("+"), beats };
}

export function songSeconds(song: Song) {
  const beat = 60 / song.bpm;
  return Math.min(180, Math.max(...song.tracks.map(t => t.notes.reduce((s, x) => s + parseStep(x).beats, 0))) * beat + 1);
}

export async function renderSong(song: Song): Promise<AudioBuffer> {
  const rate = 44100, seconds = songSeconds(song), beat = 60 / song.bpm;
  const ctx = new OfflineAudioContext(2, Math.ceil(rate * seconds), rate);
  const master = ctx.createDynamicsCompressor(); master.connect(ctx.destination);
  const noise = ctx.createBuffer(1, rate, rate);
  noise.getChannelData(0).forEach((_, i, a) => { a[i] = Math.random() * 2 - 1; });
  for (const track of song.tracks) {
    let t = 0;
    for (const step of track.notes) {
      const { notes, beats } = parseStep(step);
      const dur = beats * beat;
      if (t + dur > seconds) break;
      for (const n of notes) {
        if (n === "R") continue;
        const g = ctx.createGain(); g.connect(master);
        const v = track.volume * 0.35;
        if (track.instrument === "kick") {
          const o = ctx.createOscillator(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.15);
          g.gain.setValueAtTime(v * 2, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
          o.connect(g); o.start(t); o.stop(t + 0.3);
        } else if (track.instrument === "snare" || track.instrument === "hihat") {
          const s = ctx.createBufferSource(); s.buffer = noise;
          const f = ctx.createBiquadFilter(); f.type = "highpass"; f.frequency.value = track.instrument === "hihat" ? 7000 : 1500;
          const len = track.instrument === "hihat" ? 0.05 : 0.18;
          g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
          s.connect(f); f.connect(g); s.start(t); s.stop(t + len);
        } else {
          const freq = noteFreq(n); if (!freq) continue;
          const o = ctx.createOscillator();
          o.type = track.instrument === "bass" ? "triangle" : track.instrument === "pad" ? "sawtooth" : track.instrument === "pluck" ? "square" : "sawtooth";
          o.frequency.value = freq;
          const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = track.instrument === "pad" ? 1200 : track.instrument === "bass" ? 800 : 3000;
          const atk = track.instrument === "pad" ? Math.min(0.3, dur / 2) : 0.01;
          const rel = track.instrument === "pluck" ? Math.min(dur, 0.25) : dur;
          g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + atk); g.gain.exponentialRampToValueAtTime(0.001, t + rel + 0.05);
          o.connect(f); f.connect(g); o.start(t); o.stop(t + rel + 0.1);
        }
      }
      t += dur;
    }
  }
  return ctx.startRendering();
}

export function toWav(buf: AudioBuffer): Blob {
  const ch = buf.numberOfChannels, len = buf.length, out = new DataView(new ArrayBuffer(44 + len * ch * 2));
  const w = (o: number, s: string) => [...s].forEach((c, i) => out.setUint8(o + i, c.charCodeAt(0)));
  w(0, "RIFF"); out.setUint32(4, 36 + len * ch * 2, true); w(8, "WAVEfmt "); out.setUint32(16, 16, true);
  out.setUint16(20, 1, true); out.setUint16(22, ch, true); out.setUint32(24, buf.sampleRate, true);
  out.setUint32(28, buf.sampleRate * ch * 2, true); out.setUint16(32, ch * 2, true); out.setUint16(34, 16, true);
  w(36, "data"); out.setUint32(40, len * ch * 2, true);
  const data = [...Array(ch)].map((_, c) => buf.getChannelData(c));
  for (let i = 0, o = 44; i < len; i++) for (let c = 0; c < ch; c++, o += 2) {
    const s = Math.max(-1, Math.min(1, data[c]![i]!)); out.setInt16(o, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return new Blob([out], { type: "audio/wav" });
}
