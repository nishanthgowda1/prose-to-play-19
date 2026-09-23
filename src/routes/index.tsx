import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Box, Cpu, Download, Layers, MonitorSmartphone, Zap } from "lucide-react";
import { Scene3D } from "@/components/Scene3D";
import { SiteFooter, SiteNav } from "@/components/SiteChrome";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Monolith — Type a scene, watch it move" },
      {
        name: "description",
        content:
          "A brutalist 3D studio for text-to-animation. Describe a scene, get a cinematic prompt, and render a short clip in your browser on any device.",
      },
      { property: "og:title", content: "Monolith — Type a scene, watch it move" },
      {
        property: "og:description",
        content:
          "Brutalist 3D text-to-animation studio. Describe a scene, render a cinematic clip, keep it in your own browser vault.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

const MARQUEE = [
  "TEXT → PROMPT → MOTION",
  "NO ACCOUNT",
  "ANDROID · iOS · MAC · WINDOWS",
  "720p · 4 SECONDS",
  "RENDERED ON DEMAND",
];

const CAPABILITIES = [
  {
    icon: Cpu,
    title: "Prompt engine",
    body: "Your one-line idea is rewritten into a shot list: subjects, camera move, lighting, action beats.",
  },
  {
    icon: Zap,
    title: "Motion render",
    body: "The expanded prompt drives a diffusion video model that synthesises every frame from noise.",
  },
  {
    icon: Layers,
    title: "Local vault",
    body: "Finished clips are written to your browser's own storage. They persist, and they never leave the device.",
  },
  {
    icon: MonitorSmartphone,
    title: "Every screen",
    body: "One responsive build for phones, tablets and desktops. WebGL falls back gracefully when unavailable.",
  },
];

const STEPS = [
  {
    n: "01",
    t: "Describe",
    d: "One sentence is enough. Fights, weather, creatures, abstractions.",
  },
  {
    n: "02",
    t: "Expand",
    d: "The prompt engine turns it into a dense cinematic paragraph you can edit.",
  },
  {
    n: "03",
    t: "Render",
    d: "A short clip is generated frame by frame. Roughly one to three minutes.",
  },
  { n: "04", t: "Keep", d: "Play it, download the MP4, or leave it in the vault for later." },
];

export default function Landing() {
  return (
    <div className="min-h-screen bg-void text-foreground">
      <SiteNav />

      {/* Hero */}
      <section className="relative min-h-[100svh] overflow-hidden">
        <Scene3D />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-void/80 via-void/10 to-void" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[70%] bg-gradient-to-t from-void via-void/92 to-transparent" />

        <div className="relative mx-auto flex min-h-[100svh] max-w-[1400px] flex-col justify-end px-5 pt-32 pb-16 md:px-10 md:pb-24">
          <p className="animate-rise mb-6 flex items-center gap-3 text-[11px] tracking-[0.4em] text-muted-foreground uppercase">
            <span className="h-px w-10 bg-primary" /> Text to animation
          </p>
          <h1 className="animate-rise max-w-5xl text-[clamp(2.75rem,11vw,9rem)] leading-[0.86] font-black tracking-tighter uppercase">
            Type a scene.
            <span className="block text-outline">Watch it</span>
            <span className="block text-primary">move.</span>
          </h1>
          <div className="mt-10 flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
            <p className="max-w-md text-sm leading-relaxed text-muted-foreground md:text-base">
              A sentence goes in. A cinematic prompt is written for you. A short animated clip comes
              back — rendered live, played right here, stored only on your device.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/studio"
                className="group inline-flex items-center gap-3 bg-primary px-7 py-4 text-xs font-bold tracking-[0.24em] text-primary-foreground uppercase transition-transform duration-200 hover:-translate-y-0.5"
              >
                Enter studio
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
              </Link>
              <Link
                to="/gallery"
                className="inline-flex items-center gap-3 border border-border px-7 py-4 text-xs font-bold tracking-[0.24em] uppercase transition-colors hover:border-foreground"
              >
                Open vault
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Marquee */}
      <div className="overflow-hidden border-y border-border bg-background py-4">
        <div className="animate-marquee flex w-max gap-10 whitespace-nowrap">
          {[...MARQUEE, ...MARQUEE, ...MARQUEE, ...MARQUEE].map((m, i) => (
            <span
              key={`${m}-${i}`}
              className="flex items-center gap-10 text-xs tracking-[0.34em] text-muted-foreground uppercase"
            >
              {m} <span className="size-1.5 bg-primary" />
            </span>
          ))}
        </div>
      </div>

      {/* Capabilities */}
      <section className="mx-auto max-w-[1400px] px-5 py-24 md:px-10 md:py-32">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <h2 className="max-w-2xl text-[clamp(2rem,6vw,4.5rem)] leading-[0.9] font-black tracking-tighter uppercase">
            The whole
            <span className="block text-primary">apparatus</span>
          </h2>
          <p className="max-w-sm text-sm text-muted-foreground">
            Four parts, one pipeline. Nothing to install, nothing to configure.
          </p>
        </div>

        <div className="mt-14 grid grid-cols-1 border-t border-l border-border sm:grid-cols-2 lg:grid-cols-4">
          {CAPABILITIES.map((c) => (
            <article
              key={c.title}
              className="group relative border-r border-b border-border p-8 transition-colors duration-300 hover:bg-background"
            >
              <c.icon className="size-7 text-primary" strokeWidth={1.5} />
              <h3 className="mt-8 text-lg font-bold tracking-tight uppercase">{c.title}</h3>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{c.body}</p>
              <span className="absolute right-0 bottom-0 h-px w-0 bg-primary transition-all duration-500 group-hover:w-full" />
            </article>
          ))}
        </div>
      </section>

      {/* Process */}
      <section className="border-y border-border bg-background">
        <div className="mx-auto max-w-[1400px] px-5 py-24 md:px-10 md:py-32">
          <h2 className="text-[clamp(2rem,6vw,4.5rem)] leading-[0.9] font-black tracking-tighter uppercase">
            Four moves
          </h2>
          <ol className="mt-14 grid grid-cols-1 gap-px bg-border md:grid-cols-2">
            {STEPS.map((s) => (
              <li key={s.n} className="bg-background p-8 md:p-12">
                <span className="text-6xl font-black text-outline md:text-8xl">{s.n}</span>
                <h3 className="mt-6 text-xl font-bold tracking-tight uppercase">{s.t}</h3>
                <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">{s.d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Spec strip */}
      <section className="mx-auto grid max-w-[1400px] grid-cols-2 gap-px bg-border px-0 md:grid-cols-4">
        {[
          { k: "Clip length", v: "4s" },
          { k: "Resolution", v: "720p" },
          { k: "Accounts", v: "None" },
          { k: "Storage", v: "Local" },
        ].map((s) => (
          <div key={s.k} className="bg-void p-8 md:p-12">
            <p className="text-[11px] tracking-[0.3em] text-muted-foreground uppercase">{s.k}</p>
            <p className="mt-3 text-3xl font-black tracking-tighter uppercase md:text-5xl">{s.v}</p>
          </div>
        ))}
      </section>

      {/* CTA */}
      <section className="relative overflow-hidden border-t border-border">
        <div className="pointer-events-none absolute inset-0 grid-lines opacity-60" />
        <div className="relative mx-auto max-w-[1400px] px-5 py-28 text-center md:px-10 md:py-40">
          <Box className="mx-auto size-10 text-primary" strokeWidth={1.25} />
          <h2 className="mx-auto mt-8 max-w-4xl text-[clamp(2.25rem,8vw,6.5rem)] leading-[0.88] font-black tracking-tighter uppercase">
            Give it a sentence
          </h2>
          <p className="mx-auto mt-6 max-w-lg text-sm text-muted-foreground">
            No sign-up, no setup. Write something, press render, and watch a clip build itself.
          </p>
          <Link
            to="/studio"
            className="group mt-10 inline-flex items-center gap-3 bg-primary px-8 py-4 text-xs font-bold tracking-[0.24em] text-primary-foreground uppercase transition-transform duration-200 hover:-translate-y-0.5"
          >
            Start rendering
            <Download className="size-4 transition-transform group-hover:translate-y-0.5" />
          </Link>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
