import { createFileRoute, Link } from "@tanstack/react-router";
import { PageShell } from "@/components/PageShell";
import { DURATIONS, RESOLUTIONS } from "@/lib/studio-constants";
import { creditCost } from "@/lib/profile";

export const Route = createFileRoute("/pricing")({
  head: () => ({
    meta: [
      { title: "Pricing and render credits — Monolith" },
      {
        name: "description",
        content:
          "Monolith runs on render credits. See exactly how many credits each clip length and resolution costs, and what the free tier includes.",
      },
      { property: "og:title", content: "Monolith pricing and credits" },
      {
        property: "og:description",
        content: "Transparent render credits — see the cost of every clip length and resolution.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PricingPage,
});

const TIERS = [
  {
    name: "Free",
    price: "0",
    credits: "100 credits",
    features: [
      "10 short clips at 720p",
      "All eight art directions",
      "Full camera and motion control",
      "Private vault with signed playback",
    ],
    cta: "Create account",
    highlight: false,
  },
  {
    name: "Studio",
    price: "—",
    credits: "1,000 credits / month",
    features: [
      "100 short clips or 25 long 1080p clips",
      "Priority render queue",
      "Longer 8 second renders",
      "Bulk download from the vault",
    ],
    cta: "Join the waitlist",
    highlight: true,
  },
  {
    name: "Workshop",
    price: "—",
    credits: "Custom credit pool",
    features: [
      "Shared team vault",
      "Higher concurrency",
      "Invoiced billing",
      "Direct support line",
    ],
    cta: "Contact us",
    highlight: false,
  },
];

function PricingPage() {
  return (
    <PageShell
      kicker="Pricing"
      title="Credits, not surprises"
      intro="Every render spends credits based on its length and resolution. Nothing else is metered — writing prompts, editing them and browsing your vault are free."
    >
      <div className="grid gap-px bg-border lg:grid-cols-3">
        {TIERS.map((t) => (
          <article
            key={t.name}
            className={`bg-void p-8 md:p-10 ${t.highlight ? "border-t-2 border-primary" : ""}`}
          >
            <h2 className="text-xs tracking-[0.3em] text-muted-foreground uppercase">{t.name}</h2>
            <p className="mt-6 text-5xl font-black tracking-tighter">
              {t.price === "0" ? "Free" : t.price}
            </p>
            <p className="mt-2 text-xs tracking-[0.2em] text-primary uppercase">{t.credits}</p>
            <ul className="mt-8 space-y-3 text-sm text-muted-foreground">
              {t.features.map((f) => (
                <li key={f} className="flex gap-3">
                  <span className="mt-2 size-1.5 shrink-0 bg-primary" />
                  {f}
                </li>
              ))}
            </ul>
            <Link
              to={
                t.name === "Workshop"
                  ? "/contact"
                  : t.name === "Free"
                    ? "/register"
                    : "/subscription"
              }
              className={`mt-10 block px-6 py-4 text-center text-xs font-bold tracking-[0.22em] uppercase ${
                t.highlight
                  ? "bg-primary text-primary-foreground"
                  : "border border-border hover:border-foreground"
              }`}
            >
              {t.cta}
            </Link>
          </article>
        ))}
      </div>

      <section className="mt-20">
        <h2 className="text-2xl font-black tracking-tight uppercase">What a render costs</h2>
        <div className="mt-8 overflow-x-auto border border-border">
          <table className="w-full min-w-[420px] text-left text-sm">
            <thead>
              <tr className="border-b border-border text-[11px] tracking-[0.3em] text-muted-foreground uppercase">
                <th className="p-4">Length</th>
                {RESOLUTIONS.map((r) => (
                  <th key={r.id} className="p-4">
                    {r.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {DURATIONS.map((d) => (
                <tr key={d} className="border-b border-border/60 last:border-0">
                  <td className="p-4 font-bold">{d} seconds</td>
                  {RESOLUTIONS.map((r) => (
                    <td key={r.id} className="p-4 text-muted-foreground">
                      {r.id === "1080p" && d !== "8" ? "—" : `${creditCost(d, r.id)} credits`}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-4 text-xs text-muted-foreground">
          1080p renders are only available at 8 seconds, which is a limit of the render engine.
        </p>
      </section>
    </PageShell>
  );
}
