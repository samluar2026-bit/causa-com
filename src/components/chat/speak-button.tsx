import { useEffect, useState } from 'react';
import { Square, Volume2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

// Strip markdown/code so the browser's free system voice reads clean text.
export function speakableText(md: string) {
  return md.replace(/```[\s\S]*?```/g, ' (bloque de código) ').replace(/`([^`]*)`/g, '$1')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[#*_>|~-]{1,}/g, ' ')
    .replace(/\p{Extended_Pictographic}/gu, '').replace(/\s+/g, ' ').trim();
}

export function SpeakButton({ text }: { text: string }) {
  const [speaking, setSpeaking] = useState(false);
  const [supported, setSupported] = useState(false);
  useEffect(() => { setSupported('speechSynthesis' in window); return () => { if (speaking) speechSynthesis.cancel(); }; }, [speaking]);
  if (!supported || !text.trim()) return null;
  function toggle() {
    if (speaking) { speechSynthesis.cancel(); setSpeaking(false); return; }
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(speakableText(text));
    const voices = speechSynthesis.getVoices();
    const voice = voices.find(v => v.lang.startsWith('es') && /google/i.test(v.name)) ?? voices.find(v => v.lang.startsWith('es'));
    if (voice) u.voice = voice;
    u.lang = voice?.lang ?? 'es-ES';
    u.onend = u.onerror = () => setSpeaking(false);
    setSpeaking(true);
    speechSynthesis.speak(u);
  }
  return <Button type="button" variant="ghost" size="icon-sm" onClick={toggle} aria-label={speaking ? 'Detener lectura' : 'Escuchar respuesta'} title={speaking ? 'Detener' : 'Escuchar'}>
    {speaking ? <Square className="size-4" /> : <Volume2 className="size-4" />}
  </Button>;
}
