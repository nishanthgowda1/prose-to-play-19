import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteFooter, SiteNav } from "@/components/SiteChrome";
import { Scene3D } from "@/components/Scene3D";

export const Route = createFileRoute("/manifesto")({
  head: () => ({
    meta: [
      { title: "Manifesto — How the machine works | Monolith" },
      {
        name: "description",
        content:
          "How text becomes motion: prompt expansion, frame-by-frame diffusion, and why clips stay on your own device.",
      },
      { property: "og:title", content: "Manifesto — How the machine works" },
      {
        property: "og:description",
        content: "Prompt expansion, frame-by-frame diffusion, and privacy by default.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Manifesto,
});

const SECTIONS = [
  {
    n: "I",
    t: "A sentence is not a shot",
    b: "Video models respond to detail: subject, camera, lens behaviour, lighting, pacing. Most people write five words. The prompt engine bridges that gap by rewriting your idea as a dense, concrete paragraph — which you can still edit before anything renders.",
  },
  {
    n: "II",
    t: "Frames out of noise",
    b: "There is no library of stock footage behind this. A diffusion model starts from static and denoises a whole sequence at once, keeping the frames consistent with each other. That is why a clip takes minutes rather than milliseconds, and why the same prompt never renders twice the same way.",
  },
  {
    n: "III",
    t: "Text to video, not text to slideshow",
    b: "Generating a still and animating it locks the camera to one viewpoint. Going straight from text lets the model plan motion for the entire clip — camera pushes, impacts, weather, crowds. That is the right path for action.",
  },
  {
    n: "IV",
    t: "Nothing leaves your device",
    b: "There are no accounts and no server-side gallery. A finished clip is written into your browser's own storage, so it survives reloads and stays yours. Download the MP4 to keep it beyond this browser.",
  },
  {
    n: "V",
    t: "One build, every screen",
    b: "The interface is a single responsive build that runs in any modern browser on Android, iOS, macOS and Windows. The 3D layers use WebGL where available and quietly step aside where it is not.",
  },
];

function Manifesto() {
  return (
    <div className="min-h-screen bg-void text-foreground">
      <SiteNav />

      <section className="relative h-[60svh] overflow-hidden">
        <Scene3D compact />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-void/70 via-transparent to-void" />
        <div className="relative mx-auto flex h-full max-w-[1400px] items-end px-5 pb-12 md:px-10">
          <h1 className="text-[clamp(2.25rem,9vw,7rem)] leading-[0.86] font-black tracking-tighter uppercase">
            The <span className="text-primary">machine</span>
          </h1>
        </div>
      </section>

      <main className="mx-auto max-w-[1400px] px-5 py-20 md:px-10 md:py-28">
        <div className="grid grid-cols-1 gap-px bg-border">
          {SECTIONS.map((s) => (
            <article
              key={s.n}
              className="grid grid-cols-1 gap-6 bg-void p-8 md:grid-cols-[120px_1fr] md:gap-12 md:p-14"
            >
              <span className="text-5xl font-black text-outline md:text-7xl">{s.n}</span>
              <div>
                <h2 className="max-w-xl text-2xl leading-tight font-bold tracking-tight uppercase md:text-4xl">
                  {s.t}
                </h2>
                <p className="mt-5 max-w-2xl text-sm leading-relaxed text-muted-foreground md:text-base">
                  {s.b}
                </p>
              </div>
            </article>
          ))}
        </div>

        <div className="mt-16 flex flex-wrap gap-3">
          <Link
            to="/studio"
            className="bg-primary px-7 py-4 text-xs font-bold tracking-[0.24em] text-primary-foreground uppercase transition-transform hover:-translate-y-0.5"
          >
            Enter studio
          </Link>
          <Link
            to="/"
            className="border border-border px-7 py-4 text-xs font-bold tracking-[0.24em] uppercase transition-colors hover:border-foreground"
          >
            Back to index
          </Link>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
