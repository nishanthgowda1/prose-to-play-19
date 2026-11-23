import { createFileRoute, Link, useSearch } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Check,
  Download,
  Loader2,
  Sparkles,
  Wand2,
  ImagePlus,
  X,
  Film,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  prepareImage,
  finalFrame,
  uploadStartingFrame,
  removeStartingFrame,
} from "@/lib/starting-frame";
import { notifyDone, primeAlerts } from "@/lib/notify";
import { MicButton } from "@/components/MicButton";
import { selectedReference, type SceneReference } from "@/lib/scene-references";
import { SiteFooter, SiteNav } from "@/components/SiteChrome";
import { expandPrompt, pollVideo, startVideo } from "@/lib/video.functions";
import { dataUrlToBlob, saveClip } from "@/lib/library";
import { stitchVideos } from "@/lib/stitch-video";
import {
  completeHistoryEntry,
  createHistoryEntry,
  failHistoryEntry,
  getCloudClip,
  saveCloudClip,
} from "@/lib/cloud-clips";
import { useAuth } from "@/lib/auth";
import {
  consumeCredits,
  creditCost,
  refundCredits,
  useInvalidateProfile,
  useProfile,
} from "@/lib/profile";

import {
  ASPECTS,
  CAMERA_MOVES,
  DURATIONS,
  LONG_DURATIONS,
  SEGMENT_SECONDS,
  segmentCount,
  EFFECTS,
  MOODS,
  MOTION_LEVELS,
  PROMPT_IDEAS,
  RESOLUTIONS,
  RESOLUTION_1080_SECONDS,
  STYLES,
  motionHint,
  renderSize,
  type Aspect,
  type Duration,
  type MotionLevel,
  type Resolution,
  type StyleId,
} from "@/lib/studio-constants";

export const Route = createFileRoute("/studio")({
  validateSearch: (search: Record<string, unknown>): { from?: string; continue?: string } => ({
    ...(typeof search["from"] === "string" ? { from: search["from"] } : {}),
    ...(typeof search["continue"] === "string" ? { continue: search["continue"] } : {}),
  }),
  head: () => ({
    meta: [
      { title: "Studio — Render a clip from a sentence | Monolith" },
      {
        name: "description",
        content:
          "Write a scene, choose an art direction, camera move and framing, then render a cinematic clip. Runs on phone, tablet and desktop.",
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

const STAGES = [
  "01 Analysing story",
  "02 Building scene",
  "03 Generating visuals",
  "04 Applying motion",
  "05 Rendering",
  "06 Finalising",
] as const;

type Phase = "idle" | "prompting" | "rendering" | "done";

const chip = (active: boolean) =>
  `border px-3 py-1.5 text-[11px] tracking-[0.14em] uppercase transition-colors disabled:opacity-40 ${
    active
      ? "border-primary bg-primary text-primary-foreground"
      : "border-border text-muted-foreground hover:border-foreground hover:text-foreground"
  }`;

function Studio() {
  const expand = useServerFn(expandPrompt);
  const start = useServerFn(startVideo);
  const poll = useServerFn(pollVideo);
  const { user } = useAuth();
  const { from, continue: continueId } = useSearch({ from: "/studio" });
  const sourceId = continueId ?? from;
  const { data: profile } = useProfile(user?.id);
  const invalidateProfile = useInvalidateProfile();

  const [references, setReferences] = useState<SceneReference[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = selectedReference(references, selectedId);
  const frame = selected?.blob ?? null;
  const replaceId = useRef<string | null>(null);
  const setContinuationFrame = (blob: Blob) => {
    const image = { id: crypto.randomUUID(), blob };
    setReferences([image]);
    setSelectedId(image.id);
  };
  const [frameBusy, setFrameBusy] = useState(false);
  const [continuing, setContinuing] = useState(false);
  const fileInput = useRef<HTMLInputElement | null>(null);
  const [idea, setIdea] = useState("");
  const [prompt, setPrompt] = useState("");
  const [style, setStyle] = useState<StyleId>("anime");
  const [camera, setCamera] = useState<string>(CAMERA_MOVES[1]);
  const [effect, setEffect] = useState<string>("none");
  const [mood, setMood] = useState<string>("none");
  const [motion, setMotion] = useState<MotionLevel>("medium");
  const [aspect, setAspect] = useState<Aspect>("16:9");
  const [seconds, setSeconds] = useState<Duration>("4");
  const [resolution, setResolution] = useState<Resolution>("720p");

  const [phase, setPhase] = useState<Phase>("idle");
  const [progress, setProgress] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** Credits held for the render in flight; given back if no clip arrives. */
  const reserved = useRef(0);
  /** History row for the render in flight, so failures are visible too. */
  const historyId = useRef<string | null>(null);
  /** Set by "Stop watching" so a multi-segment render stops between segments. */
  const cancelled = useRef(false);
  const cancelJob = useRef<(() => void) | null>(null);
  const [segment, setSegment] = useState<{ index: number; total: number } | null>(null);

  const refundReserved = async () => {
    const amount = reserved.current;
    reserved.current = 0;
    if (!amount || !user) return;
    try {
      await refundCredits(amount);
      await invalidateProfile(user.id);
    } catch {
      /* balance refreshes on next load */
    }
  };

  const cost = creditCost(seconds, resolution);
  const credits = profile?.credits ?? null;
  const shortOnCredits = Boolean(user && credits !== null && credits < cost);

  // Re-open an existing render for editing / regeneration.
  const source = useQuery({
    queryKey: ["cloud-clip", sourceId],
    enabled: Boolean(sourceId && user),
    queryFn: () => (sourceId ? getCloudClip(sourceId) : Promise.resolve(null)),
  });

  useEffect(() => {
    const clip = source.data;
    if (!clip) return;
    setIdea(continueId ? "" : clip.idea);
    setPrompt(continueId ? "" : clip.prompt);
    if (clip.style) setStyle(clip.style as StyleId);
    if (clip.camera) setCamera(clip.camera);
    if (clip.effect) setEffect(clip.effect);
    if (clip.mood) setMood(clip.mood);
    if (clip.motion) setMotion(clip.motion as MotionLevel);
    if (clip.aspect) setAspect(clip.aspect as Aspect);
    if (clip.seconds) setSeconds(clip.seconds as Duration);
    if (clip.resolution) setResolution(clip.resolution as Resolution);
  }, [source.data, continueId]);

  useEffect(() => {
    if (!continueId || !source.data) return;
    let active = true;
    const clip = source.data;
    if (clip.status !== "completed" || !clip.url) {
      setError("Only a finished, playable clip can be continued.");
      return;
    }
    setFrameBusy(true);
    finalFrame(clip.url)
      .then((blob) => {
        if (active) {
          setContinuationFrame(blob);
          setContinuing(true);
          setSeconds("4");
          setResolution("720p");
        }
      })
      .catch((e: Error) => {
        if (active) setError(e.message);
      })
      .finally(() => {
        if (active) setFrameBusy(false);
      });
    return () => {
      active = false;
    };
  }, [continueId, source.data]);

  const pickImage = async (files: File[]) => {
    if (!user || busy) return;
    const replacing = replaceId.current;
    replaceId.current = null;
    setFrameBusy(true);
    setError(null);
    let count = references.length;
    const failures: string[] = [];
    try {
      for (const file of replacing ? files.slice(0, 1) : files) {
        try {
          const image = { id: crypto.randomUUID(), blob: await prepareImage(file) };
          if (replacing) {
            setReferences((items) => items.map((item) => (item.id === replacing ? image : item)));
            if (selected?.id === replacing) setSelectedId(image.id);
          } else {
            setReferences((items) => [...items, image]);
            if (count === 0) setSelectedId(image.id);
            count += 1;
          }
          setContinuing(false);
          window.__lovableEvents?.track?.("project.scene_image_uploaded", {
            image_count: count,
            operation: replacing ? "replace" : "add",
          });
        } catch (e) {
          failures.push((e as Error).message);
        }
      }
      if (failures.length) setError(failures.join(" "));
    } finally {
      setFrameBusy(false);
    }
  };

  const continueClip = async () => {
    if (!videoUrl) return;
    setFrameBusy(true);
    setError(null);
    try {
      setContinuationFrame(await finalFrame(videoUrl));
      setContinuing(true);
      setIdea("");
      setPrompt("");
      setPhase("idle");
      setSeconds("4");
      setResolution("720p");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setFrameBusy(false);
    }
  };

  // Veo only renders 1080p at 8 seconds.
  useEffect(() => {
    if (resolution === "1080p" && seconds !== RESOLUTION_1080_SECONDS) {
      setSeconds(RESOLUTION_1080_SECONDS as Duration);
    }
  }, [resolution, seconds]);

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
    mutationFn: (value: string) =>
      expand({
        data: {
          idea: value,
          style,
          camera: `${camera}, ${motionHint(motion)}`,
          effect,
          mood,
          aspect,
        },
      }),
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
    const title = idea.trim() || usedPrompt.slice(0, 80);
    const blob = dataUrlToBlob(dataUrl);
    try {
      if (user) {
        if (historyId.current) {
          const id = historyId.current;
          await completeHistoryEntry(id, blob);
          setSavedId(id);
        } else {
          const id = await saveCloudClip(user.id, {
            idea: title,
            prompt: usedPrompt,
            style,
            aspect,
            seconds,
            camera,
            effect,
            mood,
            motion,
            resolution,
            cost,
            blob,
          });
          setSavedId(id);
        }
      } else {
        await saveClip({
          id: crypto.randomUUID(),
          idea: title,
          prompt: usedPrompt,
          createdAt: Date.now(),
          blob,
          style,
          aspect,
          seconds,
        });
      }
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
          setError(`${res.message} Your credits have been returned.`);
          setPhase("idle");
          if (historyId.current) void failHistoryEntry(historyId.current, res.message);
          void refundReserved();
          return;
        }
        reserved.current = 0;
        setVideoUrl(res.dataUrl);
        setPhase("done");
        notifyDone("Your animation is ready", idea.trim() || "Monolith finished rendering.");
        void store(res.dataUrl, usedPrompt);
      } catch (e) {
        setError(
          `${(e as Error).message} Unused credits are returned; active renders remain charged.`,
        );
        setPhase("idle");
        if (historyId.current) void failHistoryEntry(historyId.current, (e as Error).message);
        void refundReserved();
      }
    };
    timer.current = setTimeout(tick, 6000);
  };

  /** Resolves with the clip's data URL, or throws with the engine's reason. */
  const waitForJob = (id: string) =>
    new Promise<string>((resolve, reject) => {
      cancelJob.current = () => reject(new Error("Render cancelled."));
      const tick = async () => {
        if (cancelled.current) return reject(new Error("Render cancelled."));
        try {
          const res = await poll({ data: { id } });
          if (res.status === "in_progress") {
            setProgress(res.progress);
            timer.current = setTimeout(tick, 6000);
          } else if (res.status === "failed") reject(new Error(res.message));
          else resolve(res.dataUrl);
        } catch (e) {
          reject(e as Error);
        }
      };
      timer.current = setTimeout(tick, 6000);
    });

  const generateLong = async (written: string, uid: string) => {
    const total = segmentCount(seconds);
    const perSegment = creditCost(String(SEGMENT_SECONDS), "720p");
    try {
      await consumeCredits(cost);
      reserved.current = cost;
      await invalidateProfile(uid);
    } catch (e) {
      setError((e as Error).message);
      return;
    }
    cancelled.current = false;
    setPhase("rendering");
    try {
      historyId.current = await createHistoryEntry(uid, {
        idea: idea.trim() || written.slice(0, 80),
        prompt: written,
        style,
        aspect,
        seconds,
        camera,
        effect,
        mood,
        motion,
        resolution: "720p",
        cost,
      });
    } catch {
      historyId.current = null;
    }

    const blobs: Blob[] = [];
    let current: Blob | null = frame;
    let failure: string | null = null;
    for (let i = 0; i < total; i++) {
      setSegment({ index: i + 1, total });
      setProgress(0);
      const usedPrompt =
        i === 0 && !continuing
          ? written
          : `Continue the scene from this exact final frame, preserving the characters, art style and environment. Next action: ${written}`;
      let framePath: string | undefined;
      try {
        if (current) framePath = await uploadStartingFrame(uid, current);
        const job = await start({
          data: {
            prompt: usedPrompt,
            seconds: String(SEGMENT_SECONDS),
            size: renderSize(aspect, "720p"),
            ...(framePath ? { framePath } : {}),
          },
        });
        if (i === 0) {
          window.__lovableEvents?.track?.("project.scene_video_submitted", {
            reference_count: references.length,
            has_starting_image: Boolean(frame),
            seconds: Number(seconds),
            resolution: "720p",
            continuation: continuing,
          });
        }
        const dataUrl = await waitForJob(job.id);
        const blob = dataUrlToBlob(dataUrl);
        blobs.push(blob);
        reserved.current = Math.max(0, reserved.current - perSegment);
        if (i < total - 1) {
          const url = URL.createObjectURL(blob);
          try {
            current = await finalFrame(url);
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
    setSegment(null);

    if (!blobs.length) {
      if (!cancelled.current)
        setError(`${failure} Unused credits are returned; active renders remain charged.`);
      if (historyId.current) void failHistoryEntry(historyId.current, failure ?? "Render failed.");
      void refundReserved();
      if (!cancelled.current) setPhase("idle");
      return;
    }
    const refundNote = reserved.current
      ? " Unused credits are returned; active renders remain charged."
      : "";
    void refundReserved();
    try {
      setProgress(100);
      const finalBlob = blobs.length > 1 ? await stitchVideos(blobs, () => {}) : blobs[0];
      if (!finalBlob) throw new Error("No rendered segments are available.");
      setVideoUrl(URL.createObjectURL(finalBlob));
      setPhase("done");
      notifyDone("Your long video is ready", idea.trim() || "Monolith finished rendering.");
      if (failure) {
        setError(`Only ${blobs.length} of ${total} segments finished: ${failure}${refundNote}`);
      }
      if (historyId.current) {
        await completeHistoryEntry(historyId.current, finalBlob);
        setSavedId(historyId.current);
      } else {
        setSavedId(
          await saveCloudClip(uid, {
            idea: idea.trim() || written.slice(0, 80),
            prompt: written,
            style,
            aspect,
            seconds,
            camera,
            effect,
            mood,
            motion,
            resolution: "720p",
            cost,
            blob: finalBlob,
          }),
        );
      }
      setSaved(true);
    } catch (e) {
      setError(`Segments rendered but could not be joined: ${(e as Error).message}`);
      setPhase("idle");
    }
  };

  const generate = async () => {
    const written = prompt.trim() || idea.trim();
    const base = continuing
      ? `Continue the scene from this exact final frame, preserving the characters, art style and environment. Next action: ${written}`
      : written;
    if (!user) {
      setError("Sign in to render an animation.");
      return;
    }
    if (continueId && !frame) {
      setError("Wait for the final frame or choose a starting image.");
      return;
    }
    if (!written) {
      setError("Describe a scene first.");
      return;
    }
    primeAlerts();
    setError(null);
    setVideoUrl(null);
    setSaved(false);
    setSavedId(null);
    setProgress(0);

    reserved.current = 0;
    historyId.current = null;
    if (segmentCount(seconds) > 1) {
      await generateLong(written, user.id);
      return;
    }
    let framePath: string | undefined;
    try {
      if (frame) framePath = await uploadStartingFrame(user.id, frame);
      if (user) {
        await consumeCredits(cost);
        reserved.current = cost;
        await invalidateProfile(user.id);
      }
    } catch (e) {
      if (framePath) void removeStartingFrame(framePath);
      setError((e as Error).message);
      return;
    }

    setPhase("rendering");
    try {
      const job = await start({
        data: {
          prompt: base,
          seconds,
          size: renderSize(aspect, resolution),
          ...(framePath ? { framePath } : {}),
        },
      });
      window.__lovableEvents?.track?.("project.scene_video_submitted", {
        reference_count: references.length,
        has_starting_image: Boolean(frame),
        seconds: Number(seconds),
        resolution,
        continuation: continuing,
      });
      historyId.current = null;
      if (user) {
        try {
          historyId.current = await createHistoryEntry(user.id, {
            idea: idea.trim() || base.slice(0, 80),
            prompt: base,
            style,
            aspect,
            seconds,
            camera,
            effect,
            mood,
            motion,
            resolution,
            cost,
          });
        } catch {
          /* history is a convenience; the render still proceeds */
        }
      }
      watchJob(job.id, base);
    } catch (e) {
      setError(
        `${
          (e as Error).message || "Monolith engine is currently unavailable. Please try again."
        } Your credits have been returned.`,
      );
      setPhase("idle");
      void refundReserved();
    } finally {
      if (framePath) void removeStartingFrame(framePath);
    }
  };

  const busy = phase === "prompting" || phase === "rendering" || frameBusy;
  const stage = STAGES[Math.min(STAGES.length - 1, Math.floor(progress / 20))] ?? STAGES[0];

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
            <div className="mt-3 grid min-w-0 gap-4 sm:grid-cols-[minmax(0,1fr)_auto]">
              <div className="relative min-w-0">
                <textarea
                  id="idea"
                  value={idea}
                  onChange={(e) => setIdea(e.target.value)}
                  placeholder="Two warriors sparring in a misty bamboo forest at dawn…"
                  rows={3}
                  disabled={busy}
                  className="w-full resize-none border border-border bg-background px-4 pt-3 pb-16 text-base outline-none placeholder:text-muted-foreground/70 focus:border-primary disabled:opacity-60"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label="Add scene images"
                  title={!user ? "Sign in to add scene images" : "Add scene images"}
                  disabled={busy || !user}
                  onClick={() => {
                    replaceId.current = null;
                    fileInput.current?.click();
                  }}
                  className="absolute right-16 bottom-3 size-10 rounded-none"
                >
                  {frameBusy ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <ImagePlus className="size-4" />
                  )}
                </Button>
                <MicButton value={idea} onText={setIdea} onError={setError} disabled={busy} />
              </div>
              {references.length > 0 && (
                <div
                  aria-label="Scene 01 reference images"
                  className="grid w-full grid-cols-2 gap-3 sm:w-40 sm:grid-cols-1"
                >
                  {references.map((image, index) => (
                    <SceneImage
                      key={image.id}
                      image={image}
                      index={index}
                      active={selected?.id === image.id}
                      continuing={continuing}
                      disabled={busy}
                      onSelect={() => {
                        setSelectedId(image.id);
                        setContinuing(false);
                      }}
                      onReplace={() => {
                        replaceId.current = image.id;
                        fileInput.current?.click();
                      }}
                      onRemove={() => {
                        setReferences((items) => items.filter((item) => item.id !== image.id));
                        if (selected?.id === image.id) {
                          setSelectedId(null);
                          setContinuing(false);
                        }
                      }}
                    />
                  ))}
                </div>
              )}
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {PROMPT_IDEAS.map((ex) => (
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

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <input
                ref={fileInput}
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                aria-label="Scene reference image upload"
                disabled={busy || !user}
                onChange={(event) => {
                  const files = Array.from(event.target.files ?? []);
                  if (files.length) void pickImage(files);
                  event.target.value = "";
                }}
              />
              {references.length > 0 && (
                <>
                  <span className="text-xs text-muted-foreground">
                    {references.length} reference{references.length === 1 ? "" : "s"}
                  </span>
                  <Button
                    variant="ghost"
                    className="rounded-none"
                    disabled={busy}
                    onClick={() => {
                      setReferences([]);
                      setSelectedId(null);
                      setContinuing(false);
                    }}
                  >
                    <X className="size-4" /> Clear images
                  </Button>
                </>
              )}
              {!user && (
                <Link to="/login" className="text-xs text-muted-foreground underline">
                  Sign in to upload images
                </Link>
              )}
            </div>

            {/* Art direction */}
            <p className="mt-10 text-[11px] tracking-[0.3em] text-muted-foreground uppercase">
              02 — Art direction
            </p>
            <div className="mt-3 grid grid-cols-2 gap-px bg-border sm:grid-cols-4">
              {STYLES.map((s) => {
                const active = style === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    disabled={busy}
                    onClick={() => setStyle(s.id)}
                    className={`p-3 text-left transition-colors disabled:opacity-40 ${
                      active ? "bg-primary text-primary-foreground" : "bg-void hover:bg-background"
                    }`}
                  >
                    <span className="block text-[11px] font-bold tracking-[0.14em] uppercase">
                      {s.label}
                    </span>
                    <span
                      className={`mt-1 block text-[10px] leading-snug ${active ? "opacity-80" : "text-muted-foreground"}`}
                    >
                      {s.blurb}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-8 grid grid-cols-1 gap-8 sm:grid-cols-2">
              <div>
                <p className="text-[11px] tracking-[0.3em] text-muted-foreground uppercase">
                  Camera
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {CAMERA_MOVES.map((m) => (
                    <button
                      key={m}
                      type="button"
                      disabled={busy}
                      onClick={() => setCamera(m)}
                      className={chip(camera === m)}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-[11px] tracking-[0.3em] text-muted-foreground uppercase">
                  Atmosphere
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {EFFECTS.map((e) => (
                    <button
                      key={e}
                      type="button"
                      disabled={busy}
                      onClick={() => setEffect(e)}
                      className={chip(effect === e)}
                    >
                      {e}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-8 sm:grid-cols-3">
              <div>
                <p className="text-[11px] tracking-[0.3em] text-muted-foreground uppercase">Mood</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {MOODS.map((m) => (
                    <button
                      key={m}
                      type="button"
                      disabled={busy}
                      onClick={() => setMood(m)}
                      className={chip(mood === m)}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-[11px] tracking-[0.3em] text-muted-foreground uppercase">
                  Framing
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {ASPECTS.map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      disabled={busy}
                      onClick={() => setAspect(a.id)}
                      className={chip(aspect === a.id)}
                    >
                      {a.label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-[11px] tracking-[0.3em] text-muted-foreground uppercase">
                  Length
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {DURATIONS.map((d) => (
                    <button
                      key={d}
                      type="button"
                      disabled={busy}
                      onClick={() => setSeconds(d)}
                      className={chip(seconds === d)}
                    >
                      {d}s
                    </button>
                  ))}
                  {LONG_DURATIONS.map((d) => (
                    <button
                      key={d}
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        setResolution("720p");
                        setSeconds(d);
                      }}
                      className={chip(seconds === d)}
                    >
                      {d}s
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-8 sm:grid-cols-2">
              <div>
                <p className="text-[11px] tracking-[0.3em] text-muted-foreground uppercase">
                  Motion intensity
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {MOTION_LEVELS.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      disabled={busy}
                      onClick={() => setMotion(m.id)}
                      className={chip(motion === m.id)}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-[11px] tracking-[0.3em] text-muted-foreground uppercase">
                  Resolution
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {RESOLUTIONS.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      disabled={busy}
                      onClick={() => setResolution(r.id)}
                      className={chip(resolution === r.id)}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
                {resolution === "1080p" && (
                  <p className="mt-2 text-[11px] text-muted-foreground">
                    1080p renders are fixed at 8 seconds.
                  </p>
                )}
              </div>
            </div>

            <div className="mt-10 flex flex-wrap items-center gap-3">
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
                disabled={busy || shortOnCredits || (!prompt.trim() && !idea.trim())}
                className="inline-flex items-center gap-2 bg-primary px-6 py-3.5 text-xs font-bold tracking-[0.22em] text-primary-foreground uppercase transition-transform hover:-translate-y-0.5 disabled:translate-y-0 disabled:opacity-40"
              >
                {phase === "rendering" ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Sparkles className="size-4" />
                )}
                {continuing
                  ? "Render next segment →"
                  : frame
                    ? "Animate image →"
                    : "Render scene →"}
              </button>
              <span className="text-[11px] tracking-[0.2em] text-muted-foreground uppercase">
                {cost} credits{credits !== null ? ` · ${credits} left` : ""}
              </span>
            </div>

            {shortOnCredits && (
              <div className="mt-6 border-l-2 border-primary bg-background px-4 py-3 text-sm">
                Not enough credits to render this animation.{" "}
                <Link to="/subscription" className="underline">
                  Get more credits →
                </Link>
              </div>
            )}

            {!user && (
              <p className="mt-6 text-xs text-muted-foreground">
                Sign in to render and save your clips across devices.{" "}
                <Link to="/register" className="text-foreground underline">
                  Create an account
                </Link>{" "}
                to keep them on every device.
              </p>
            )}

            {prompt && (
              <div className="mt-10">
                <label
                  htmlFor="prompt"
                  className="text-[11px] tracking-[0.3em] text-muted-foreground uppercase"
                >
                  03 — Prompt sent to the model (editable)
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
              04 — Output
            </p>

            <div className="mt-3 flex flex-1 items-center justify-center border border-border bg-background">
              {videoUrl ? (
                <video src={videoUrl} controls autoPlay loop playsInline className="w-full" />
              ) : phase === "rendering" ? (
                <div className="w-full px-8 py-16 text-center">
                  <Loader2 className="mx-auto size-8 animate-spin text-primary" />
                  <p className="mt-6 text-xs tracking-[0.28em] uppercase">Monolith engine</p>
                  <p className="mt-2 text-sm font-bold tracking-[0.16em] uppercase">{stage}…</p>
                  {segment && (
                    <p className="mt-1 text-[11px] tracking-[0.3em] text-primary uppercase">
                      Segment {segment.index} of {segment.total}
                    </p>
                  )}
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
                  <button
                    type="button"
                    onClick={() => {
                      if (timer.current) clearTimeout(timer.current);
                      cancelled.current = true;
                      cancelJob.current?.();
                      setPhase("idle");
                      if (reserved.current) {
                        setError(
                          "Watching stopped. Unused credits are returned; the active render remains charged.",
                        );
                      }
                      if (historyId.current) {
                        void failHistoryEntry(historyId.current, "Render cancelled by user.");
                      }
                      void refundReserved();
                    }}
                    className="mt-8 border border-border px-5 py-3 text-[11px] font-bold tracking-[0.22em] uppercase hover:border-foreground"
                  >
                    Stop watching
                  </button>
                </div>
              ) : (
                <p className="px-8 py-20 text-center text-sm text-muted-foreground">
                  Nothing rendered yet. Describe a scene and press render.
                </p>
              )}
            </div>

            <p className="mt-4 text-[11px] tracking-[0.2em] text-muted-foreground uppercase">
              {STYLES.find((s) => s.id === style)?.label} · {camera} · {motion} motion · {aspect} ·{" "}
              {seconds}s · {resolution}
              {effect !== "none" ? ` · ${effect}` : ""}
            </p>

            {videoUrl && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <p className="inline-flex items-center gap-2 text-xs text-muted-foreground">
                  {saved ? (
                    <>
                      <Check className="size-4 text-primary" />{" "}
                      {user ? "Saved to your vault" : "Saved to this browser"}
                    </>
                  ) : (
                    "Clip ready"
                  )}
                </p>
                <div className="flex flex-wrap gap-3">
                  <Button
                    variant="outline"
                    className="rounded-none"
                    disabled={busy}
                    onClick={() => void continueClip()}
                  >
                    <Film /> Continue clip
                  </Button>
                  <a
                    href={videoUrl}
                    download="monolith-clip.mp4"
                    className="inline-flex items-center gap-2 border border-border px-5 py-3 text-xs font-bold tracking-[0.22em] uppercase transition-colors hover:border-foreground"
                  >
                    <Download className="size-4" /> MP4
                  </a>
                  {savedId ? (
                    <Link
                      to="/project/$id"
                      params={{ id: savedId }}
                      className="inline-flex items-center gap-2 border border-border px-5 py-3 text-xs font-bold tracking-[0.22em] uppercase transition-colors hover:border-foreground"
                    >
                      Open project <ArrowRight className="size-4" />
                    </Link>
                  ) : null}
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

function SceneImage({
  image,
  index,
  active,
  continuing,
  disabled,
  onSelect,
  onReplace,
  onRemove,
}: {
  image: SceneReference;
  index: number;
  active: boolean;
  continuing: boolean;
  disabled: boolean;
  onSelect: () => void;
  onReplace: () => void;
  onRemove: () => void;
}) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    const preview = URL.createObjectURL(image.blob);
    setUrl(preview);
    return () => URL.revokeObjectURL(preview);
  }, [image.blob]);
  return (
    <div className={`min-w-0 border ${active ? "border-primary" : "border-border"}`}>
      <Button
        variant="ghost"
        disabled={disabled}
        onClick={onSelect}
        aria-label={`Use reference image ${index + 1} as starting frame`}
        aria-pressed={active}
        title={`Use image ${index + 1} as starting frame`}
        className="block h-auto w-full rounded-none p-0"
      >
        {url && (
          <img
            src={url}
            alt={`Scene 01 reference ${index + 1}`}
            className="aspect-video w-full object-contain"
          />
        )}
      </Button>
      <div className="flex items-center justify-between gap-1 border-t border-border px-2 py-1">
        <span className="text-[10px] text-muted-foreground">
          {active ? (continuing ? "Final frame" : "Starting frame") : `Reference ${index + 1}`}
        </span>
        {active && <Check aria-hidden="true" className="size-3 shrink-0 text-primary" />}
      </div>
      <div className="flex justify-end border-t border-border">
        <Button
          variant="ghost"
          size="icon"
          className="size-8 rounded-none"
          disabled={disabled}
          aria-label={`Replace reference image ${index + 1}`}
          title="Replace image"
          onClick={onReplace}
        >
          <ImagePlus className="size-3" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="size-8 rounded-none"
          disabled={disabled}
          aria-label={`Remove reference image ${index + 1}`}
          title="Remove image"
          onClick={onRemove}
        >
          <X className="size-3" />
        </Button>
      </div>
    </div>
  );
}
