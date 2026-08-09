import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteFooter, SiteNav } from "@/components/SiteChrome";
import { PIPELINE } from "@/lib/studio-constants";

export const Route = createFileRoute("/how-it-works")({
  head: () => ({
    meta: [
      { title: "How it works — From one sentence to a rendered clip | Monolith" },
      {
        name: "description",
        content:
          "Write a scene, pick a style and camera move, expand the prompt, render frames with a diffusion video model, keep the MP4 in your browser.",
      },
      { property: "og:title", content: "How it works — Sentence to rendered clip" },
      {
        property: "og:description",
        content: "The six steps between your sentence and a finished animated clip.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HowItWorks,
});

const FAQ_TEASER = [
  { q: "How long does a render take?", a: "Usually one to three minutes for a short clip." },
  { q: "Do I need an account?", a: "No. Nothing is stored server-side and no sign-up exists." },
  { q: "Where do clips live?", a: "In your own browser's storage, until you delete them." },
];

function HowItWorks() {
  return (
    <div className="min-h-screen bg-void text-foreground">
      <SiteNav />

      <main className="mx-auto max-w-[1400px] px-5 pt-32 pb-24 md:px-10 md:pt-40">
        <p className="flex items-center gap-3 text-[11px] tracking-[0.4em] text-muted-foreground uppercase">
          <span className="h-px w-10 bg-primary" /> How it works
        </p>
        <h1 className="mt-6 max-w-4xl text-[clamp(2.25rem,8vw,6rem)] leading-[0.88] font-black tracking-tighter uppercase">
          One sentence. <span className="text-primary">Six steps.</span>
        </h1>

        <ol className="mt-16 border-t border-border">
          {PIPELINE.map((step, i) => (
            <li
              key={step.id}
              className="grid grid-cols-1 gap-4 border-b border-border py-8 md:grid-cols-[100px_1fr_2fr] md:items-baseline md:gap-10"
            >
              <span className="text-3xl font-black text-primary">
                {String(i + 1).padStart(2, "0")}
              </span>
              <h2 className="text-lg font-black tracking-tight uppercase">{step.label}</h2>
              <p className="text-sm leading-relaxed text-muted-foreground">{step.body}</p>
            </li>
          ))}
        </ol>

        <div className="mt-20 grid grid-cols-1 gap-px bg-border md:grid-cols-3">
          {FAQ_TEASER.map((f) => (
            <div key={f.q} className="bg-void p-8">
              <h3 className="text-sm font-bold tracking-[0.16em] uppercase">{f.q}</h3>
              <p className="mt-3 text-sm text-muted-foreground">{f.a}</p>
            </div>
          ))}
        </div>

        <div className="mt-16 flex flex-wrap gap-4">
          <Link
            to="/studio"
            className="inline-flex bg-primary px-8 py-4 text-xs font-bold tracking-[0.24em] text-primary-foreground uppercase transition-transform hover:-translate-y-0.5"
          >
            Start rendering
          </Link>
          <Link
            to="/faq"
            className="inline-flex border border-border px-8 py-4 text-xs font-bold tracking-[0.24em] uppercase transition-colors hover:border-foreground"
          >
            Read the FAQ
          </Link>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
