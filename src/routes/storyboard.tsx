import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useRef, useState } from "react";
import { ArrowDown, ArrowUp, Download, Loader2, Plus, Trash2 } from "lucide-react";
import { PageShell } from "@/components/PageShell";
import { RequireAuth } from "@/components/RequireAuth";
import { useAuth } from "@/lib/auth";
import {
  consumeCredits,
  creditCost,
  refundCredits,
  useInvalidateProfile,
  useProfile,
} from "@/lib/profile";
import { pollVideo, startVideo } from "@/lib/video.functions";
import { dataUrlToBlob } from "@/lib/library";
import { finalFrame, removeStartingFrame, uploadStartingFrame } from "@/lib/starting-frame";
import { deliverVideo, stitchVideos } from "@/lib/stitch-video";
import { completeHistoryEntry, createHistoryEntry, failHistoryEntry } from "@/lib/cloud-clips";
import { notifyDone, primeAlerts } from "@/lib/notify";
import { MAX_SCENES, MIN_SCENES, storyboardCost } from "@/lib/storyboard";
import {
  ASPECTS,
  CAMERA_MOVES,
  DURATIONS,
  MOODS,
  STYLES,
  renderSize,
  styleLook,
  type Aspect,
  type StyleId,
} from "@/lib/studio-constants";

export const Route = createFileRoute("/storyboard")({
  head: () => ({
    meta: [
      { title: "Storyboard — turn scenes into a short film | Monolith" },
      {
        name: "description",
        content:
          "Write two to five scenes and Monolith renders them in one consistent style, then joins them into a single short film.",
      },
      { property: "og:title", content: "Monolith storyboard mode" },
      {
        property: "og:description",
        content: "Write a few scenes, get one joined animated short film.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <RequireAuth>
      <StoryboardPage />
    </RequireAuth>
  ),
});

type Scene = { id: string; text: string; seconds: string };
const newScene = (text = ""): Scene => ({ id: crypto.randomUUID(), text, seconds: "4" });

const chip = (on: boolean) =>
  `border px-3 py-2 text-[11px] tracking-[0.18em] uppercase transition-colors disabled:opacity-40 ${
    on
      ? "border-primary bg-primary text-primary-foreground"
      : "border-border hover:border-foreground"
  }`;

function StoryboardPage() {
  const { user } = useAuth();
  const { data: profile } = useProfile(user?.id);
  const invalidateProfile = useInvalidateProfile();
  const start = useServerFn(startVideo);
  const poll = useServerFn(pollVideo);

  const [scenes, setScenes] = useState<Scene[]>(() => [newScene(), newScene()]);
  const [style, setStyle] = useState<StyleId>("anime");
  const [camera, setCamera] = useState<string>(CAMERA_MOVES[1]);
  const [mood, setMood] = useState<string>("none");
  const [aspect, setAspect] = useState<Aspect>("16:9");
  const [flow, setFlow] = useState(true);
  const [running, setRunning] = useState(false);
  const [step, setStep] = useState<{ index: number; total: number; progress: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ url: string; blob: Blob; id: string | null } | null>(null);
  const cancelled = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancelJob = useRef<(() => void) | null>(null);

  const cost = storyboardCost(scenes);
  const credits = profile?.credits ?? null;
  const ready = scenes.every((s) => s.text.trim()) && scenes.length >= MIN_SCENES;

  const update = (id: string, patch: Partial<Scene>) =>
    setScenes((list) => list.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  const move = (i: number, dir: -1 | 1) =>
    setScenes((list) => {
      const next = [...list];
      const j = i + dir;
      if (j < 0 || j >= next.length) return list;
      [next[i], next[j]] = [next[j]!, next[i]!];
      return next;
    });

  const waitForJob = (id: string) =>
    new Promise<string>((resolve, reject) => {
      cancelJob.current = () => reject(new Error("Storyboard cancelled."));
      const tick = async () => {
        try {
          const res = await poll({ data: { id } });
          if (res.status === "in_progress") {
            setStep((s) => (s ? { ...s, progress: res.progress } : s));
            timer.current = setTimeout(tick, 6000);
          } else if (res.status === "failed") reject(new Error(res.message));
          else resolve(res.dataUrl);
        } catch (e) {
          reject(e as Error);
        }
      };
      timer.current = setTimeout(tick, 6000);
    });

  const render = async () => {
    if (!user || !ready) return;
    primeAlerts();
    setError(null);
    setResult(null);
    let reserved = 0;
    try {
      await consumeCredits(cost);
      reserved = cost;
      await invalidateProfile(user.id);
    } catch (e) {
      setError((e as Error).message);
      return;
    }
    cancelled.current = false;
    setRunning(true);
    const look = styleLook(style);
    const direction = [
      `Art style: ${look}.`,
      `Camera: ${camera}.`,
      mood !== "none" ? `Mood: ${mood}.` : "",
    ]
      .filter(Boolean)
      .join(" ");
    const summary = scenes.map((s, i) => `Scene ${i + 1}: ${s.text.trim()}`).join("\n");
    const totalSeconds = scenes.reduce((n, s) => n + Number(s.seconds), 0);

    let historyId: string | null = null;
    try {
      historyId = await createHistoryEntry(user.id, {
        idea: `Storyboard: ${scenes[0]!.text.trim().slice(0, 60)}`,
        prompt: summary,
        style,
        aspect,
        seconds: String(totalSeconds),
        camera,
        effect: "none",
        mood,
        motion: "medium",
        resolution: "720p",
        cost,
      });
    } catch {
      /* history is optional */
    }

    const blobs: Blob[] = [];
    let frame: Blob | null = null;
    let failure: string | null = null;
    for (let i = 0; i < scenes.length; i++) {
      const scene = scenes[i]!;
      setStep({ index: i + 1, total: scenes.length, progress: 0 });
      let framePath: string | undefined;
      try {
        if (flow && frame) framePath = await uploadStartingFrame(user.id, frame);
        const prompt = framePath
          ? `Continue the scene from this exact final frame, preserving the characters, art style and environment. Next action: ${scene.text.trim()}. ${direction}`
          : `${scene.text.trim()}. ${direction}`;
        const job = await start({
          data: {
            prompt,
            seconds: scene.seconds,
            size: renderSize(aspect, "720p"),
            ...(framePath ? { framePath } : {}),
          },
        });
        const blob = dataUrlToBlob(await waitForJob(job.id));
        blobs.push(blob);
        reserved -= creditCost(scene.seconds, "720p");
        if (flow && i < scenes.length - 1) {
          const url = URL.createObjectURL(blob);
          try {
            frame = await finalFrame(url);
          } finally {
            URL.revokeObjectURL(url);
          }
        }
      } catch (e) {
        failure = (e as Error).message || "The engine is unavailable.";
        break;
      } finally {
        if (framePath) void removeStartingFrame(framePath);
      }
    }
    setStep(null);
    if (reserved > 0) {
      try {
        await refundCredits(reserved);
      } catch {
        /* balance refreshes later */
      }
      void invalidateProfile(user.id);
    }

    if (!blobs.length) {
      if (historyId) void failHistoryEntry(historyId, failure ?? "Storyboard failed.");
      setError(`${failure} Unused credits are returned; active renders remain charged.`);
      setRunning(false);
      return;
    }
    try {
      const blob = blobs.length > 1 ? await stitchVideos(blobs, () => {}) : blobs[0]!;
      if (historyId) await completeHistoryEntry(historyId, blob);
      setResult({ url: URL.createObjectURL(blob), blob, id: historyId });
      if (failure) {
        setError(
          `Only ${blobs.length} of ${scenes.length} scenes finished: ${failure} Credits for unfinished scenes were returned.`,
        );
      }
      notifyDone("Your storyboard film is ready", `${blobs.length} scenes joined into one video.`);
    } catch (e) {
      setError(`Scenes rendered but could not be joined: ${(e as Error).message}`);
    } finally {
      setRunning(false);
    }
  };

  const stop = () => {
    cancelled.current = true;
    if (timer.current) clearTimeout(timer.current);
    cancelJob.current?.();
  };

  return (
    <PageShell
      kicker="Storyboard"
      title="Scenes into a film"
      intro="Write each moment of your story. Monolith renders them in one consistent look and joins them into a single video."
    >
      <div className="grid gap-10 lg:grid-cols-[3fr_2fr]">
        <div>
          <ol className="space-y-4">
            {scenes.map((s, i) => (
              <li key={s.id} className="border border-border bg-background p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-[11px] tracking-[0.3em] text-primary uppercase">
                    Scene {i + 1}
                  </p>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      aria-label="Move up"
                      disabled={running || i === 0}
                      onClick={() => move(i, -1)}
                      className="p-2 disabled:opacity-30"
                    >
                      <ArrowUp className="size-4" />
                    </button>
                    <button
                      type="button"
                      aria-label="Move down"
                      disabled={running || i === scenes.length - 1}
                      onClick={() => move(i, 1)}
                      className="p-2 disabled:opacity-30"
                    >
                      <ArrowDown className="size-4" />
                    </button>
                    <button
                      type="button"
                      aria-label="Remove scene"
                      disabled={running || scenes.length <= MIN_SCENES}
                      onClick={() => setScenes((l) => l.filter((x) => x.id !== s.id))}
                      className="p-2 disabled:opacity-30"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                </div>
                <textarea
                  value={s.text}
                  disabled={running}
                  onChange={(e) => update(s.id, { text: e.target.value })}
                  rows={2}
                  maxLength={300}
                  placeholder={
                    i === 0
                      ? "A samurai walks into a misty bamboo forest"
                      : "He draws his sword as leaves swirl"
                  }
                  className="mt-3 w-full resize-none border border-border bg-void px-3 py-2 text-base outline-none focus:border-primary"
                />
                <div className="mt-3 flex flex-wrap gap-2">
                  {DURATIONS.map((d) => (
                    <button
                      key={d}
                      type="button"
                      disabled={running}
                      onClick={() => update(s.id, { seconds: d })}
                      className={chip(s.seconds === d)}
                    >
                      {d}s
                    </button>
                  ))}
                </div>
              </li>
            ))}
          </ol>
          <button
            type="button"
            disabled={running || scenes.length >= MAX_SCENES}
            onClick={() => setScenes((l) => [...l, newScene()])}
            className="mt-4 inline-flex items-center gap-2 border border-dashed border-border px-5 py-3 text-xs font-bold tracking-[0.22em] uppercase hover:border-foreground disabled:opacity-40"
          >
            <Plus className="size-4" /> Add scene ({scenes.length}/{MAX_SCENES})
          </button>
        </div>

        <aside className="space-y-8">
          <div>
            <p className="text-[11px] tracking-[0.3em] text-muted-foreground uppercase">
              Style for every scene
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {STYLES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  disabled={running}
                  onClick={() => setStyle(s.id)}
                  className={chip(style === s.id)}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="text-[11px] tracking-[0.3em] text-muted-foreground uppercase">Camera</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {CAMERA_MOVES.map((c) => (
                <button
                  key={c}
                  type="button"
                  disabled={running}
                  onClick={() => setCamera(c)}
                  className={chip(camera === c)}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="text-[11px] tracking-[0.3em] text-muted-foreground uppercase">Mood</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {MOODS.map((m) => (
                <button
                  key={m}
                  type="button"
                  disabled={running}
                  onClick={() => setMood(m)}
                  className={chip(mood === m)}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="text-[11px] tracking-[0.3em] text-muted-foreground uppercase">Framing</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {ASPECTS.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  disabled={running}
                  onClick={() => setAspect(a.id)}
                  className={chip(aspect === a.id)}
                >
                  {a.label}
                </button>
              ))}
            </div>
          </div>
          <label className="flex items-center gap-3 text-sm">
            <input
              type="checkbox"
              checked={flow}
              disabled={running}
              onChange={(e) => setFlow(e.target.checked)}
              className="size-4 accent-[var(--primary)]"
            />
            Flow scenes together (each starts from the last frame of the one before)
          </label>

          <div className="border border-border p-5">
            <p className="text-3xl font-black tracking-tighter">{cost} credits</p>
            <p className="mt-1 text-xs text-muted-foreground">
              {scenes.length} scenes · 720p{credits !== null ? ` · you have ${credits}` : ""}
            </p>
            {running ? (
              <div className="mt-5">
                <p className="inline-flex items-center gap-2 text-sm font-bold uppercase">
                  <Loader2 className="size-4 animate-spin" />
                  {step
                    ? `Scene ${step.index} of ${step.total} · ${step.progress}%`
                    : "Joining scenes…"}
                </p>
                <button
                  type="button"
                  onClick={stop}
                  className="mt-4 block border border-border px-5 py-3 text-[11px] font-bold tracking-[0.22em] uppercase hover:border-foreground"
                >
                  Stop
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={!ready || (credits !== null && credits < cost)}
                onClick={() => void render()}
                className="mt-5 w-full bg-primary px-6 py-4 text-xs font-bold tracking-[0.22em] text-primary-foreground uppercase disabled:opacity-40"
              >
                {credits !== null && credits < cost ? "Not enough credits" : "Render storyboard →"}
              </button>
            )}
            {!ready && !running && (
              <p className="mt-3 text-xs text-muted-foreground">Write every scene to start.</p>
            )}
            {error && <p className="mt-3 text-xs text-primary">{error}</p>}
          </div>
        </aside>
      </div>

      {result && (
        <section className="mt-12">
          <video
            src={result.url}
            controls
            playsInline
            autoPlay
            className="w-full border border-border bg-black"
          />
          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => void deliverVideo(result.blob, "monolith-storyboard.mp4")}
              className="inline-flex items-center gap-2 bg-primary px-6 py-4 text-xs font-bold tracking-[0.22em] text-primary-foreground uppercase"
            >
              <Download className="size-4" /> Download film
            </button>
            {result.id && (
              <Link
                to="/project/$id"
                params={{ id: result.id }}
                className="border border-border px-6 py-4 text-xs font-bold tracking-[0.22em] uppercase hover:border-foreground"
              >
                Open project
              </Link>
            )}
          </div>
        </section>
      )}
    </PageShell>
  );
}
