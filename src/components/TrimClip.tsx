import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Loader2, Scissors } from "lucide-react";
import { saveCloudClip, type CloudClip } from "@/lib/cloud-clips";
import { clampTrim, isValidTrim, MIN_TRIM } from "@/lib/trim-range";
import { deliverVideo } from "@/lib/stitch-video";
import { useAuth } from "@/lib/auth";

async function trimVideo(url: string, start: number, end: number): Promise<Blob> {
  const { Input, BlobSource, ALL_FORMATS, Output, Mp4OutputFormat, BufferTarget, Conversion } =
    await import("mediabunny");
  const source = await (await fetch(url)).blob();
  const input = new Input({ source: new BlobSource(source), formats: ALL_FORMATS });
  const target = new BufferTarget();
  const output = new Output({ format: new Mp4OutputFormat({ fastStart: "in-memory" }), target });
  try {
    const conversion = await Conversion.init({ input, output, trim: { start, end } });
    await conversion.execute();
    if (!target.buffer) throw new Error("Trim produced no video.");
    return new Blob([target.buffer], { type: "video/mp4" });
  } finally {
    input.dispose();
  }
}

const fmt = (t: number) => `${t.toFixed(1)}s`;

/** On-device trimmer: pick a start/end, then download or save as a new clip (no credits). */
export function TrimClip({ clip }: { clip: CloudClip }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [duration, setDuration] = useState(0);
  const [range, setRange] = useState({ start: 0, end: 0 });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const v = video.current;
    if (!v) return;
    const onTime = () => {
      if (v.currentTime >= range.end) v.currentTime = range.start;
    };
    v.addEventListener("timeupdate", onTime);
    return () => v.removeEventListener("timeupdate", onTime);
  }, [range]);

  if (!clip.url) return null;

  const set = (start: number, end: number) => {
    const next = clampTrim(start, end, duration);
    setRange(next);
    setSavedId(null);
    if (video.current) video.current.currentTime = next.start;
  };

  const run = async (save: boolean) => {
    if (!isValidTrim(range.start, range.end, duration)) return;
    setBusy(true);
    setError(null);
    try {
      const blob = await trimVideo(clip.url!, range.start, range.end);
      if (save && user) {
        const id = await saveCloudClip(user.id, {
          idea: `${clip.idea} (trimmed)`,
          prompt: clip.prompt,
          style: clip.style ?? undefined,
          aspect: clip.aspect ?? undefined,
          seconds: (range.end - range.start).toFixed(1),
          camera: clip.camera ?? undefined,
          effect: clip.effect ?? undefined,
          mood: clip.mood ?? undefined,
          motion: clip.motion ?? undefined,
          resolution: clip.resolution ?? undefined,
          cost: 0,
          blob,
        });
        setSavedId(id);
        void queryClient.invalidateQueries({ queryKey: ["cloud-clips", user.id] });
      } else {
        await deliverVideo(blob, "monolith-trimmed.mp4");
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not trim this clip.");
    } finally {
      setBusy(false);
    }
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-2 border border-border px-6 py-4 text-xs font-bold tracking-[0.22em] uppercase hover:border-foreground"
      >
        <Scissors className="size-4" /> Trim
      </button>
    );
  }

  const pct = (t: number) => (duration ? (t / duration) * 100 : 0);

  return (
    <div className="w-full border border-border bg-background p-5">
      <div className="flex items-center justify-between">
        <p className="text-[11px] tracking-[0.3em] text-muted-foreground uppercase">Trim clip</p>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="text-[11px] tracking-[0.22em] text-muted-foreground uppercase hover:text-foreground"
        >
          Close
        </button>
      </div>
      <video
        ref={video}
        src={clip.url}
        crossOrigin="anonymous"
        playsInline
        muted
        autoPlay
        loop
        onLoadedMetadata={(e) => {
          const d = e.currentTarget.duration || 0;
          setDuration(d);
          setRange({ start: 0, end: d });
        }}
        className="mt-4 max-h-64 w-full bg-black object-contain"
      />
      {duration > 0 && (
        <div className="mt-5 space-y-4">
          <div className="relative h-2 bg-border">
            <div
              className="absolute inset-y-0 bg-primary"
              style={{ left: `${pct(range.start)}%`, right: `${100 - pct(range.end)}%` }}
            />
          </div>
          <label className="block text-xs text-muted-foreground">
            Start · {fmt(range.start)}
            <input
              type="range"
              min={0}
              max={duration}
              step={0.1}
              value={range.start}
              disabled={busy}
              onChange={(e) =>
                set(Math.min(Number(e.target.value), range.end - MIN_TRIM), range.end)
              }
              className="mt-2 w-full accent-[var(--primary)]"
            />
          </label>
          <label className="block text-xs text-muted-foreground">
            End · {fmt(range.end)}
            <input
              type="range"
              min={0}
              max={duration}
              step={0.1}
              value={range.end}
              disabled={busy}
              onChange={(e) =>
                set(range.start, Math.max(Number(e.target.value), range.start + MIN_TRIM))
              }
              className="mt-2 w-full accent-[var(--primary)]"
            />
          </label>
          <p className="text-xs text-muted-foreground">
            New length {fmt(range.end - range.start)} · free, runs on your device
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              disabled={busy}
              onClick={() => void run(true)}
              className="inline-flex items-center gap-2 bg-primary px-5 py-3 text-xs font-bold tracking-[0.22em] text-primary-foreground uppercase disabled:opacity-40"
            >
              {busy && <Loader2 className="size-4 animate-spin" />} Save as new clip
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void run(false)}
              className="border border-border px-5 py-3 text-xs font-bold tracking-[0.22em] uppercase hover:border-foreground disabled:opacity-40"
            >
              Download only
            </button>
          </div>
          {savedId && (
            <p className="text-xs text-foreground">
              Saved.{" "}
              <Link to="/project/$id" params={{ id: savedId }} className="text-primary underline">
                Open trimmed clip
              </Link>
            </p>
          )}
          {error && <p className="text-xs text-primary">{error}</p>}
        </div>
      )}
    </div>
  );
}
