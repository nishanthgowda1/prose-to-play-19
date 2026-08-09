import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { Clapperboard, Download, Loader2, Sparkles, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { expandPrompt, pollVideo, startVideo } from "@/lib/video.functions";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Text to Animation — Turn a sentence into a short clip" },
      {
        name: "description",
        content:
          "Describe a scene in plain words, get a cinematic AI prompt, and watch a short animated clip generated right in your browser.",
      },
      { property: "og:title", content: "Text to Animation — Turn a sentence into a short clip" },
      {
        property: "og:description",
        content:
          "Describe a scene, get a cinematic prompt, and generate a short animated clip instantly.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const EXAMPLES = [
  "Two warriors sparring in a misty bamboo forest at dawn",
  "A paper boat racing down a rain-flooded street",
  "A neon street food stall in Tokyo during heavy rain",
  "A lion made of sand walking across a desert dune",
];

type Phase = "idle" | "prompting" | "rendering" | "done";

function Index() {
  const expand = useServerFn(expandPrompt);
  const start = useServerFn(startVideo);
  const poll = useServerFn(pollVideo);

  const [idea, setIdea] = useState("");
  const [prompt, setPrompt] = useState("");
  const [phase, setPhase] = useState<Phase>("idle");
  const [progress, setProgress] = useState(0);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const promptMutation = useMutation({
    mutationFn: (value: string) => expand({ data: { idea: value } }),
    onMutate: () => {
      setError(null);
      setVideoUrl(null);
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

  const watchJob = (id: string) => {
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
    setProgress(0);
    setPhase("rendering");
    try {
      const job = await start({ data: { prompt: finalPrompt } });
      watchJob(job.id);
    } catch (e) {
      setError((e as Error).message);
      setPhase("idle");
    }
  };

  const busy = phase === "prompting" || phase === "rendering";

  return (
    <main className="relative min-h-screen overflow-hidden bg-background text-foreground">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_-10%,color-mix(in_oklch,var(--color-primary)_28%,transparent),transparent_55%),radial-gradient(circle_at_85%_10%,color-mix(in_oklch,var(--color-accent)_22%,transparent),transparent_50%)]" />

      <div className="relative mx-auto w-full max-w-3xl px-6 py-16 md:py-24">
        <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-border/60 bg-card/50 px-3 py-1 text-xs uppercase tracking-[0.18em] text-muted-foreground">
          <Clapperboard className="size-3.5" /> demo · 4 second clip
        </div>

        <h1 className="max-w-2xl text-4xl leading-[1.05] font-semibold tracking-tight md:text-6xl">
          Type a scene.
          <span className="block text-primary">Watch it move.</span>
        </h1>
        <p className="mt-4 max-w-xl text-muted-foreground">
          Your words become a cinematic prompt, then a short animated clip — generated live, played
          right here.
        </p>

        <section className="mt-10 rounded-2xl border border-border/60 bg-card/60 p-5 backdrop-blur-sm md:p-7">
          <label htmlFor="idea" className="text-sm font-medium">
            Describe your scene
          </label>
          <Textarea
            id="idea"
            value={idea}
            onChange={(e) => setIdea(e.target.value)}
            placeholder="Two warriors sparring in a misty bamboo forest at dawn…"
            rows={3}
            className="mt-2 resize-none bg-background/60"
            disabled={busy}
          />

          <div className="mt-3 flex flex-wrap gap-2">
            {EXAMPLES.map((ex) => (
              <button
                key={ex}
                type="button"
                disabled={busy}
                onClick={() => setIdea(ex)}
                className="rounded-full border border-border/60 px-3 py-1 text-xs text-muted-foreground transition-colors hover:border-primary/60 hover:text-foreground disabled:opacity-50"
              >
                {ex}
              </button>
            ))}
          </div>

          <div className="mt-5 flex flex-wrap gap-3">
            <Button
              variant="secondary"
              disabled={busy || !idea.trim()}
              onClick={() => promptMutation.mutate(idea)}
            >
              {phase === "prompting" ? (
                <Loader2 className="animate-spin" />
              ) : (
                <Wand2 />
              )}
              Write cinematic prompt
            </Button>
            <Button onClick={generate} disabled={busy || (!prompt.trim() && !idea.trim())}>
              {phase === "rendering" ? <Loader2 className="animate-spin" /> : <Sparkles />}
              Generate animation
            </Button>
          </div>

          {prompt && (
            <div className="mt-6">
              <label htmlFor="prompt" className="text-sm font-medium">
                Prompt sent to the video model{" "}
                <span className="text-muted-foreground">(editable)</span>
              </label>
              <Textarea
                id="prompt"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                rows={5}
                className="mt-2 resize-none bg-background/60 text-sm"
                disabled={busy}
              />
            </div>
          )}

          {phase === "rendering" && (
            <p className="mt-6 flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" />
              Rendering your clip… this usually takes 1–3 minutes
              {progress ? ` · ${progress}%` : ""}
            </p>
          )}

          {error && (
            <p className="mt-6 rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
              {error}
            </p>
          )}
        </section>

        {videoUrl && (
          <section className="mt-8 rounded-2xl border border-border/60 bg-card/60 p-3">
            <video
              src={videoUrl}
              controls
              autoPlay
              loop
              playsInline
              className="w-full rounded-xl"
            />
            <div className="flex justify-end p-2">
              <Button asChild variant="secondary" size="sm">
                <a href={videoUrl} download="animation.mp4">
                  <Download /> Download clip
                </a>
              </Button>
            </div>
          </section>
        )}

        <p className="mt-8 text-xs text-muted-foreground">
          Clips are not stored — download anything you want to keep.
        </p>
      </div>
    </main>
  );
}
