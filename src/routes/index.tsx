import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { MessageCircle, ImageIcon, VideoIcon, Globe, FileUp, Brain } from "lucide-react";

import causaLogo from "@/assets/causa-logo.png";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Causa — Tu asistente IA amigable" },
      {
        name: "description",
        content:
          "Conversa con Causa: un asistente de IA que busca en la web, genera imágenes y videos, y analiza tus archivos. Gratis y en español.",
      },
      { property: "og:title", content: "Causa — Tu asistente IA amigable" },
      {
        property: "og:description",
        content:
          "Conversa con Causa: busca en la web, genera imágenes y videos, y analiza tus archivos.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  beforeLoad: () => { throw redirect({ to: "/chat" }); },
  component: Landing,
});

const features = [
  { icon: MessageCircle, title: "Conversa de verdad", text: "Natural, amigable y con emojis 😄" },
  { icon: Globe, title: "Busca en la web", text: "Info actualizada con fuentes" },
  { icon: ImageIcon, title: "Crea imágenes", text: "Describe y Causa las dibuja 🎨" },
  { icon: VideoIcon, title: "Genera videos", text: "Clips cortos con sonido" },
  { icon: FileUp, title: "Analiza archivos", text: "Sube fotos y PDFs" },
  { icon: Brain, title: "Piensa en voz alta", text: "Mira su razonamiento" },
];

function Landing() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-6 py-5">
        <div className="flex items-center gap-2.5">
          <img src={causaLogo} alt="Causa" className="size-9" width={36} height={36} />
          <span className="font-display text-xl font-bold tracking-tight">Causa</span>
        </div>
        <Link
          to="/chat"
          className="rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
        >
          Entrar
        </Link>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center px-6 py-16 text-center">
        <img
          src={causaLogo}
          alt="Causa, tu asistente IA"
          className="mb-8 size-36 drop-shadow-xl sm:size-44"
          width={176}
          height={176}
        />
        <h1 className="max-w-2xl font-display text-4xl font-extrabold leading-tight tracking-tight sm:text-6xl">
          ¡Qué tal causa! 👋 Soy tu nueva IA favorita
        </h1>
        <p className="mt-5 max-w-xl text-lg text-muted-foreground">
          Conversa conmigo de cualquier tema, pídeme imágenes y videos, súbeme archivos para
          analizarlos y déjame buscar en la web por ti. Todo con buena onda 😄
        </p>
        <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/chat"
            className="rounded-full bg-primary px-8 py-3.5 text-base font-semibold text-primary-foreground shadow-lg shadow-primary/25 transition-transform hover:scale-105 hover:bg-primary/90"
          >
            Empezar a chatear 🚀
          </Link>
        </div>

        <div className="mt-20 grid w-full grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <div
              key={f.title}
              className="rounded-2xl border bg-card p-5 text-left shadow-sm transition-shadow hover:shadow-md"
            >
              <f.icon className="mb-3 size-6 text-primary" />
              <h3 className="font-display font-semibold">{f.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{f.text}</p>
            </div>
          ))}
        </div>
      </main>

      <footer className="py-6 text-center text-xs text-muted-foreground">
        Hecho con 🧡 y muchas papas
      </footer>
    </div>
  );
}
