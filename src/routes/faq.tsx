import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import { SiteFooter, SiteNav } from "@/components/SiteChrome";

const FAQS = [
  {
    q: "Do I need to create an account?",
    a: "No. Monolith is fully anonymous. There is no sign-up, no email, no profile — you open the studio and render.",
  },
  {
    q: "Where are my clips stored?",
    a: "In your own browser, using IndexedDB. They survive reloads and stay on the device. Clearing site data removes them, so download anything you want to keep permanently.",
  },
  {
    q: "How long does one render take?",
    a: "Typically one to three minutes. A progress read-out and elapsed timer run while frames are synthesised.",
  },
  {
    q: "What lengths and shapes can I render?",
    a: "Four, six or eight seconds, in 16:9 wide or 9:16 vertical. Vertical is ideal for phone-first shorts.",
  },
  {
    q: "Can I edit the prompt the model receives?",
    a: "Yes. Expanding your idea produces a full cinematic paragraph in an editable field. Change anything before you render.",
  },
  {
    q: "Does it work on my device?",
    a: "It runs in any modern browser on Android, iOS, macOS, Windows and Linux. The 3D scenes degrade gracefully when WebGL is unavailable.",
  },
  {
    q: "Why did my render fail?",
    a: "Safety filters can reject graphic or sensitive content, and very abstract prompts sometimes fail. Rewording the scene usually fixes it.",
  },
  {
    q: "Can I use the clips commercially?",
    a: "Clips are yours to use, but you are responsible for respecting the underlying model provider's terms and any depicted likenesses or trademarks.",
  },
];

export const Route = createFileRoute("/faq")({
  head: () => ({
    meta: [
      { title: "FAQ — Accounts, storage, render times and limits | Monolith" },
      {
        name: "description",
        content:
          "Answers about anonymous use, browser-only storage, render times, clip lengths, aspect ratios, device support and failed renders.",
      },
      { property: "og:title", content: "FAQ — Monolith text-to-animation" },
      {
        property: "og:description",
        content: "Accounts, storage, render times, limits and device support explained.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: FAQS.map((f) => ({
            "@type": "Question",
            name: f.q,
            acceptedAnswer: { "@type": "Answer", text: f.a },
          })),
        }),
      },
    ],
  }),
  component: Faq,
});

function Faq() {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <div className="min-h-screen bg-void text-foreground">
      <SiteNav />

      <main className="mx-auto max-w-[1400px] px-5 pt-32 pb-24 md:px-10 md:pt-40">
        <p className="flex items-center gap-3 text-[11px] tracking-[0.4em] text-muted-foreground uppercase">
          <span className="h-px w-10 bg-primary" /> FAQ
        </p>
        <h1 className="mt-6 max-w-4xl text-[clamp(2.25rem,8vw,6rem)] leading-[0.88] font-black tracking-tighter uppercase">
          Straight <span className="text-primary">answers</span>
        </h1>

        <div className="mt-14 max-w-3xl border-t border-border">
          {FAQS.map((f, i) => {
            const isOpen = open === i;
            return (
              <div key={f.q} className="border-b border-border">
                <button
                  type="button"
                  onClick={() => setOpen(isOpen ? null : i)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between gap-6 py-6 text-left"
                >
                  <span className="text-sm font-bold tracking-[0.14em] uppercase">{f.q}</span>
                  {isOpen ? (
                    <Minus className="size-4 shrink-0 text-primary" />
                  ) : (
                    <Plus className="size-4 shrink-0 text-muted-foreground" />
                  )}
                </button>
                {isOpen && (
                  <p className="pb-6 text-sm leading-relaxed text-muted-foreground">{f.a}</p>
                )}
              </div>
            );
          })}
        </div>

        <Link
          to="/studio"
          className="mt-14 inline-flex bg-primary px-8 py-4 text-xs font-bold tracking-[0.24em] text-primary-foreground uppercase transition-transform hover:-translate-y-0.5"
        >
          Render something
        </Link>
      </main>

      <SiteFooter />
    </div>
  );
}
