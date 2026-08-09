import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteFooter, SiteNav } from "@/components/SiteChrome";
import { CAMERA_MOVES, EFFECTS, PIPELINE, STYLES } from "@/lib/studio-constants";

export const Route = createFileRoute("/features")({
  head: () => ({
    meta: [
      { title: "Features — Styles, camera moves and the render pipeline | Monolith" },
      {
        name: "description",
        content:
          "Eight art directions, eight camera moves, weather effects, vertical or wide framing, editable prompts and a private local vault.",
      },
      { property: "og:title", content: "Features — Inside the Monolith pipeline" },
      {
        property: "og:description",
        content: "Art directions, camera moves, weather effects and a private browser-only vault.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Features,
});

function Features() {
  return (
    <div className="min-h-screen bg-void text-foreground">
      <SiteNav />

      <main className="mx-auto max-w-[1400px] px-5 pt-32 pb-24 md:px-10 md:pt-40">
        <p className="flex items-center gap-3 text-[11px] tracking-[0.4em] text-muted-foreground uppercase">
          <span className="h-px w-10 bg-primary" /> Features
        </p>
        <h1 className="mt-6 max-w-4xl text-[clamp(2.25rem,8vw,6rem)] leading-[0.88] font-black tracking-tighter uppercase">
          Everything in <span className="text-primary">the chain</span>
        </h1>
        <p className="mt-6 max-w-xl text-sm leading-relaxed text-muted-foreground">
          Monolith is a full production chain, not a single call. Every stage feeds the next so the
          finished clip holds together.
        </p>

        <div className="mt-14 grid grid-cols-1 gap-px bg-border md:grid-cols-2 xl:grid-cols-3">
          {PIPELINE.map((step, i) => (
            <article key={step.id} className="bg-void p-8">
              <span className="text-[11px] tracking-[0.3em] text-primary uppercase">
                Stage {String(i + 1).padStart(2, "0")}
              </span>
              <h2 className="mt-3 text-xl font-black tracking-tight uppercase">{step.label}</h2>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{step.body}</p>
            </article>
          ))}
        </div>

        <h2 className="mt-24 text-[clamp(1.6rem,4vw,3rem)] font-black tracking-tighter uppercase">
          Art directions
        </h2>
        <div className="mt-8 grid grid-cols-1 gap-px bg-border sm:grid-cols-2 xl:grid-cols-4">
          {STYLES.map((s) => (
            <article key={s.id} className="bg-void p-6">
              <h3 className="text-sm font-bold tracking-[0.18em] uppercase">{s.label}</h3>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{s.blurb}</p>
            </article>
          ))}
        </div>

        <h2 className="mt-24 text-[clamp(1.6rem,4vw,3rem)] font-black tracking-tighter uppercase">
          Motion & atmosphere
        </h2>
        <div className="mt-8 flex flex-wrap gap-2">
          {CAMERA_MOVES.map((m) => (
            <span
              key={m}
              className="border border-border px-4 py-2 text-[11px] tracking-[0.18em] uppercase"
            >
              {m}
            </span>
          ))}
          {EFFECTS.filter((e) => e !== "none").map((e) => (
            <span
              key={e}
              className="border border-primary px-4 py-2 text-[11px] tracking-[0.18em] text-primary uppercase"
            >
              {e}
            </span>
          ))}
        </div>

        <div className="mt-24 border border-border bg-background px-8 py-16 text-center">
          <h2 className="text-[clamp(1.6rem,4vw,3rem)] font-black tracking-tighter uppercase">
            Ready to direct?
          </h2>
          <Link
            to="/studio"
            className="mt-8 inline-flex bg-primary px-8 py-4 text-xs font-bold tracking-[0.24em] text-primary-foreground uppercase transition-transform hover:-translate-y-0.5"
          >
            Open the studio
          </Link>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
