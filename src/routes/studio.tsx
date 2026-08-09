import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Check, Download, Loader2, Sparkles, Wand2 } from "lucide-react";
import { SiteFooter, SiteNav } from "@/components/SiteChrome";
import { expandPrompt, pollVideo, startVideo } from "@/lib/video.functions";
import { dataUrlToBlob, saveClip } from "@/lib/library";

export const Route = createFileRoute("/studio")({
  head: () => ({
    meta: [
      { title: "Studio — Render a clip from a sentence | Monolith" },
      {
        name: "description",
        content:
          "Write a scene, expand it into a cinematic prompt, and render a 4-second animated clip. Runs on phone, tablet and desktop.",
      },
      { property: "og:title", content: "Studio — Render a clip from a sentence" },
      {
        property: "og:description",
        content: "Write a scene, expand it into a cinematic prompt, and render an animated clip.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Studio,
});

const EXAMPLES = [
  "Two warriors sparring in a misty bamboo forest at dawn",
  "A paper boat racing down a rain-flooded street",
  "A neon street food stall in Tokyo during heavy rain",
  "A lion made of sand walking across a desert dune",
  "A cathedral of ice collapsing in slow motion",
];

type Phase = "idle" | "prompting" | "rendering" | "done";

function Studio() {
  const expand = useServerFn(expandPrompt);
  const start = useServerFn(startVideo);
  const poll = useServerFn(pollVideo);

  const [idea, setIdea] = useState("");
  const [prompt, setPrompt] = useState("");
  const [phase, setPhase] = useState<Phase>("idle");
  const [progress, setProgress] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  useEffect(() => {
    if (phase !== "rendering") return;
    setElapsed(0);
    const id = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(id);
  }, [phase]);

  const promptMutation = useMutation({
    mutationFn: (value: string) => expand({ data: { idea: value } }),
    onMutate: () => {
      setError(null);
      setPhase("prompting");
    },
    onSuccess: (res) => {
      setPrompt(res.prompt);
      setPhase("idle");
    },
    onError: (e: Error) => {
      setError(e.message);
      setPhase("idle");
    },
  });

  const store = async (dataUrl: string, usedPrompt: string) => {
    try {
      await saveClip({
        id: crypto.randomUUID(),
        idea: idea.trim() || usedPrompt.slice(0, 80),
        prompt: usedPrompt,
        createdAt: Date.now(),
        blob: dataUrlToBlob(dataUrl),
      });
      setSaved(true);
    } catch {
      /* vault is a convenience; playback still works */
    }
  };

  const watchJob = (id: string, usedPrompt: string) => {
    const tick = async () => {
      try {
        const res = await poll({ data: { id } });
        if (res.status === "in_progress") {
          setProgress(res.progress);
          timer.current = setTimeout(tick, 6000);
          return;
        }
        if (res.status === "failed") {
          setError(res.message);
          setPhase("idle");
          return;
        }
        setVideoUrl(res.dataUrl);
        setPhase("done");
        void store(res.dataUrl, usedPrompt);
      } catch (e) {
        setError((e as Error).message);
        setPhase("idle");
      }
    };
    timer.current = setTimeout(tick, 6000);
  };

  const generate = async () => {
    const finalPrompt = prompt.trim() || idea.trim();
    if (!finalPrompt) {
      setError("Describe a scene first.");
      return;
    }
    setError(null);
    setVideoUrl(null);
    setSaved(false);
    setProgress(0);
    setPhase("rendering");
    try {
      const job = await start({ data: { prompt: finalPrompt } });
      watchJob(job.id, finalPrompt);
    } catch (e) {
      setError((e as Error).message);
      setPhase("idle");
    }
  };

  const busy = phase === "prompting" || phase === "rendering";

  return (
    <div className="min-h-screen bg-void text-foreground">
      <SiteNav />

      <main className="mx-auto max-w-[1400px] px-5 pt-32 pb-24 md:px-10 md:pt-40">
        <p className="flex items-center gap-3 text-[11px] tracking-[0.4em] text-muted-foreground uppercase">
          <span className="h-px w-10 bg-primary" /> Studio
        </p>
        <h1 className="mt-6 max-w-4xl text-[clamp(2.25rem,8vw,6rem)] leading-[0.88] font-black tracking-tighter uppercase">
          Write it. <span className="text-primary">Render it.</span>
        </h1>

        <div className="mt-14 grid grid-cols-1 gap-px bg-border lg:grid-cols-[1.1fr_1fr]">
          {/* Controls */}
          <section className="bg-void p-6 md:p-10">
            <label
              htmlFor="idea"
              className="text-[11px] tracking-[0.3em] text-muted-foreground uppercase"
            >
              01 — The scene
            </label>
            <textarea
              id="idea"
              value={idea}
              onChange={(e) => setIdea(e.target.value)}
              placeholder="Two warriors sparring in a misty bamboo forest at dawn…"
              rows={3}
              disabled={busy}
              className="mt-3 w-full resize-none border border-border bg-background px-4 py-3 text-base outline-none placeholder:text-muted-foreground/70 focus:border-primary disabled:opacity-60"
            />

            <div className="mt-4 flex flex-wrap gap-2">
              {EXAMPLES.map((ex) => (
                <button
                  key={ex}
                  type="button"
                  disabled={busy}
                  onClick={() => setIdea(ex)}
                  className="border border-border px-3 py-1.5 text-[11px] text-muted-foreground transition-colors hover:border-primary hover:text-foreground disabled:opacity-50"
                >
                  {ex}
                </button>
              ))}
            </div>

            <div className="mt-8 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => promptMutation.mutate(idea)}
                disabled={busy || !idea.trim()}
                className="inline-flex items-center gap-2 border border-border px-6 py-3.5 text-xs font-bold tracking-[0.22em] uppercase transition-colors hover:border-foreground disabled:opacity-40"
              >
                {phase === "prompting" ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Wand2 className="size-4" />
                )}
                Expand prompt
              </button>
              <button
                type="button"
                onClick={generate}
                disabled={busy || (!prompt.trim() && !idea.trim())}
                className="inline-flex items-center gap-2 bg-primary px-6 py-3.5 text-xs font-bold tracking-[0.22em] text-primary-foreground uppercase transition-transform hover:-translate-y-0.5 disabled:translate-y-0 disabled:opacity-40"
              >
                {phase === "rendering" ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Sparkles className="size-4" />
                )}
                Render clip
              </button>
            </div>

            {prompt && (
              <div className="mt-10">
                <label
                  htmlFor="prompt"
                  className="text-[11px] tracking-[0.3em] text-muted-foreground uppercase"
                >
                  02 — Prompt sent to the model (editable)
                </label>
                <textarea
                  id="prompt"
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  rows={7}
                  disabled={busy}
                  className="mt-3 w-full resize-none border border-border bg-background px-4 py-3 text-sm leading-relaxed outline-none focus:border-primary disabled:opacity-60"
                />
              </div>
            )}

            {error && (
              <p className="mt-8 border-l-2 border-primary bg-background px-4 py-3 text-sm text-foreground">
                {error}
              </p>
            )}
          </section>

          {/* Output */}
          <section className="flex flex-col bg-void p-6 md:p-10">
            <p className="text-[11px] tracking-[0.3em] text-muted-foreground uppercase">
              03 — Output
            </p>

            <div className="mt-3 flex flex-1 items-center justify-center border border-border bg-background">
              {videoUrl ? (
                <video
                  src={videoUrl}
                  controls
                  autoPlay
                  loop
                  playsInline
                  className="w-full"
                />
              ) : phase === "rendering" ? (
                <div className="w-full px-8 py-16 text-center">
                  <Loader2 className="mx-auto size-8 animate-spin text-primary" />
                  <p className="mt-6 text-xs tracking-[0.28em] uppercase">Synthesising frames</p>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {progress ? `${progress}% · ` : ""}
                    {Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, "0")} elapsed —
                    usually 1–3 minutes
                  </p>
                  <div className="mx-auto mt-6 h-px w-full max-w-xs bg-border">
                    <div
                      className="h-px bg-primary transition-all duration-700"
                      style={{ width: `${Math.max(6, progress)}%` }}
                    />
                  </div>
                </div>
              ) : (
                <p className="px-8 py-20 text-center text-sm text-muted-foreground">
                  Nothing rendered yet. Describe a scene and press render.
                </p>
              )}
            </div>

            {videoUrl && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <p className="inline-flex items-center gap-2 text-xs text-muted-foreground">
                  {saved ? (
                    <>
                      <Check className="size-4 text-primary" /> Saved to your vault
                    </>
                  ) : (
                    "Clip ready"
                  )}
                </p>
                <div className="flex gap-3">
                  <a
                    href={videoUrl}
                    download="monolith-clip.mp4"
                    className="inline-flex items-center gap-2 border border-border px-5 py-3 text-xs font-bold tracking-[0.22em] uppercase transition-colors hover:border-foreground"
                  >
                    <Download className="size-4" /> MP4
                  </a>
                  <Link
                    to="/gallery"
                    className="inline-flex items-center gap-2 border border-border px-5 py-3 text-xs font-bold tracking-[0.22em] uppercase transition-colors hover:border-foreground"
                  >
                    Vault <ArrowRight className="size-4" />
                  </Link>
                </div>
              </div>
            )}
          </section>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
