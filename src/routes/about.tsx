import { createFileRoute, Link } from "@tanstack/react-router";
import { PageShell } from "@/components/PageShell";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About Monolith — a text to animation studio" },
      {
        name: "description",
        content:
          "Monolith is a stripped-back animation studio: one sentence in, a rendered cinematic clip out. Read what it is, how it is built and where your data lives.",
      },
      { property: "og:title", content: "About Monolith" },
      {
        property: "og:description",
        content: "A stripped-back text to animation studio. One sentence in, a cinematic clip out.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AboutPage,
});

const PRINCIPLES = [
  {
    n: "01",
    t: "One sentence is enough",
    b: "You should not need to learn prompt syntax to make something move. Write the scene the way you would describe it to a friend; the engine handles the rest.",
  },
  {
    n: "02",
    t: "Direction, not dice",
    b: "Style, camera, atmosphere, mood, framing and length are explicit controls. The same sentence with different direction gives you a different film.",
  },
  {
    n: "03",
    t: "Your work is yours",
    b: "Renders are stored in your own account behind row-level security and served through short-lived signed links. Nobody else can open your vault.",
  },
  {
    n: "04",
    t: "No fake progress",
    b: "Every progress bar in Monolith reflects a real render job. When the engine fails, you get the real reason, not a spinner that never ends.",
  },
];

const LEGAL = [
  {
    t: "Privacy policy",
    b: "We store the email you sign up with, the prompts you write and the clips you render. Clips live in a private bucket scoped to your user id. We do not sell data and we do not train models on your scenes.",
  },
  {
    t: "Terms of service",
    b: "Monolith is provided as-is for creative work. Do not use it to generate illegal content or to impersonate real people. Credits are consumed on submitted renders and are not transferable.",
  },
];

function AboutPage() {
  return (
    <PageShell
      kicker="About"
      title="A studio the size of a sentence"
      intro="Monolith turns a written idea into a rendered animated scene. It exists because the gap between imagining a shot and seeing it should be measured in minutes, not weeks."
    >
      <div className="grid gap-px bg-border md:grid-cols-2">
        {PRINCIPLES.map((p) => (
          <article key={p.n} className="bg-void p-8 md:p-10">
            <span className="text-xs tracking-[0.3em] text-primary">{p.n}</span>
            <h2 className="mt-4 text-2xl font-black tracking-tight uppercase">{p.t}</h2>
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{p.b}</p>
          </article>
        ))}
      </div>

      <section className="mt-20 grid gap-px bg-border md:grid-cols-2" id="legal">
        {LEGAL.map((l) => (
          <article key={l.t} className="bg-void p-8 md:p-10">
            <h2 className="text-lg font-black tracking-tight uppercase">{l.t}</h2>
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{l.b}</p>
          </article>
        ))}
      </section>

      <div className="mt-16 flex flex-wrap gap-4">
        <Link
          to="/studio"
          className="bg-primary px-8 py-4 text-xs font-bold tracking-[0.22em] text-primary-foreground uppercase"
        >
          Enter studio →
        </Link>
        <Link
          to="/contact"
          className="border border-border px-8 py-4 text-xs font-bold tracking-[0.22em] uppercase hover:border-foreground"
        >
          Contact us
        </Link>
      </div>
    </PageShell>
  );
}
