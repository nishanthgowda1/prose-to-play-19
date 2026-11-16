import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowDown, ArrowUp, Download, Film, Loader2, Plus, X } from "lucide-react";
import { listCloudClips, getCloudClip, saveCloudClip, type CloudClip } from "@/lib/cloud-clips";
import { stitchedMetadata } from "@/lib/stitched-metadata";
import { useAuth } from "@/lib/auth";
import { deliverVideo, stitchVideos } from "@/lib/stitch-video";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export function StitchClips({ clip }: { clip: CloudClip }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [savedId, setSavedId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const pendingSave = useRef<{ blob: Blob; clips: CloudClip[] } | null>(null);
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<string[]>([clip.id]);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Blob | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const active = useRef(true);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);
  useEffect(() => {
    if (!result) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(result);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [result]);
  const clips = useQuery({
    queryKey: ["cloud-clips", user?.id],
    queryFn: listCloudClips,
    enabled: open && Boolean(user),
  });
  const available = (clips.data ?? []).filter((item) => item.status === "completed" && item.url);
  const lookup = new Map([clip, ...available].map((item) => [item.id, item]));
  const change = (ids: string[]) => {
    setSelected(ids);
    setResult(null);
    setError(null);
    setSavedId(null);
    pendingSave.current = null;
  };
  const move = (index: number, direction: number) => {
    const ids = [...selected];
    const id = ids[index];
    if (!id || index + direction < 0 || index + direction >= ids.length) return;
    ids.splice(index, 1);
    ids.splice(index + direction, 0, id);
    change(ids);
  };
  const saveResult = async (blob: Blob, sourceClips: CloudClip[]) => {
    if (!user) throw new Error("Sign in again to save this video.");
    setSaving(true);
    try {
      const { Input, BlobSource, ALL_FORMATS } = await import("mediabunny");
      const input = new Input({ source: new BlobSource(blob), formats: ALL_FORMATS });
      let seconds: number;
      try {
        seconds = await input.computeDuration();
      } finally {
        input.dispose();
      }
      const id = await saveCloudClip(user.id, { ...stitchedMetadata(sourceClips, seconds), blob });
      pendingSave.current = null;
      if (active.current) setSavedId(id);
      await queryClient.invalidateQueries({ queryKey: ["cloud-clips", user.id] });
    } catch (e) {
      if (active.current)
        setError(
          `Video ready, but not saved to history. ${e instanceof Error ? e.message : "Please try again."}`,
        );
    } finally {
      if (active.current) setSaving(false);
    }
  };
  const stitch = async () => {
    setBusy(true);
    setProgress(0);
    setError(null);
    setResult(null);
    setSavedId(null);
    try {
      const blobs: Blob[] = [];
      const sourceClips: CloudClip[] = [];
      for (const id of selected) {
        // Refresh signed links and re-check ownership/status before exporting.
        const item = await getCloudClip(id);
        if (!item?.url || item.status !== "completed")
          throw new Error("A selected clip is no longer available.");
        const response = await fetch(item.url);
        if (!response.ok) throw new Error("Could not load a clip. Please try again.");
        blobs.push(await response.blob());
        sourceClips.push(item);
      }
      const blob = await stitchVideos(blobs, (value) => {
        if (active.current) setProgress(value);
      });
      if (active.current) setResult(blob);
      pendingSave.current = { blob, clips: sourceClips };
      await saveResult(blob, sourceClips);
    } catch (e) {
      if (active.current)
        setError(e instanceof Error ? e.message : "Could not stitch the selected clips.");
    } finally {
      if (active.current) setBusy(false);
    }
  };
  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        if (!busy) setOpen(value);
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" className="h-auto rounded-none px-6 py-4 text-xs uppercase">
          <Film /> Stitch clips
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] max-w-2xl grid-cols-[minmax(0,1fr)] overflow-x-hidden overflow-y-auto rounded-none">
        <DialogTitle className="pr-6 uppercase">Stitch clips</DialogTitle>
        <DialogDescription>Combined MP4 · No generation credits</DialogDescription>
        <ol className="divide-y divide-border border-y border-border">
          {selected.map((id, index) => (
            <li key={id} className="flex min-w-0 items-center gap-3 py-3">
              <span className="text-sm text-primary">{String(index + 1).padStart(2, "0")}</span>
              <span className="min-w-0 flex-1 truncate text-sm">
                {lookup.get(id)?.idea ?? "Unavailable clip"}
              </span>
              <div className="flex shrink-0 gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  title="Move earlier"
                  aria-label={`Move clip ${index + 1} earlier`}
                  disabled={busy || index === 0}
                  onClick={() => move(index, -1)}
                >
                  <ArrowUp />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  title="Move later"
                  aria-label={`Move clip ${index + 1} later`}
                  disabled={busy || index === selected.length - 1}
                  onClick={() => move(index, 1)}
                >
                  <ArrowDown />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  title="Remove clip"
                  aria-label={`Remove clip ${index + 1}`}
                  disabled={busy}
                  onClick={() => change(selected.filter((value) => value !== id))}
                >
                  <X />
                </Button>
              </div>
            </li>
          ))}
        </ol>
        <h3 className="text-xs uppercase text-muted-foreground">Finished clips</h3>
        {clips.isLoading && <Loader2 className="size-4 animate-spin" />}
        {clips.isError && (
          <p role="alert" className="text-sm text-destructive">
            Could not load your clips.
          </p>
        )}
        <div className="max-h-48 overflow-y-auto">
          {available
            .filter((item) => !selected.includes(item.id))
            .sort((a, b) => a.createdAt - b.createdAt)
            .map((item) => (
              <div key={item.id} className="flex items-center gap-3 border-b border-border py-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm">{item.idea}</p>
                  <p className="text-xs text-muted-foreground">
                    {item.seconds}s · {item.resolution} ·{" "}
                    {new Date(item.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="icon"
                  title={`Add ${item.idea}`}
                  aria-label={`Add ${item.idea}`}
                  disabled={busy}
                  onClick={() => change([...selected, item.id])}
                >
                  <Plus />
                </Button>
              </div>
            ))}
        </div>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        {preview && (
          <video src={preview} controls playsInline className="max-h-64 w-full bg-background" />
        )}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-muted-foreground" role="status">
            {busy
              ? saving
                ? "Saving to history…"
                : `Stitching… ${progress}%`
              : `${selected.length} clips${savedId ? " · Saved to history" : result ? " · MP4 ready" : ""}`}
          </span>
          {result ? (
            <Button onClick={() => void deliverVideo(result, "monolith-stitched.mp4")}>
              <Download /> Download MP4
            </Button>
          ) : (
            <Button disabled={busy || selected.length < 2} onClick={() => void stitch()}>
              {busy ? <Loader2 className="animate-spin" /> : <Film />} Stitch video
            </Button>
          )}
        </div>
        {savedId && (
          <Button asChild variant="link" className="justify-start px-0">
            <Link to="/history" search={{ q: "", sort: "newest", status: "all" }}>
              View in history →
            </Link>
          </Button>
        )}
        {result && !savedId && !busy && (
          <Button
            variant="outline"
            disabled={saving}
            onClick={() => {
              const pending = pendingSave.current;
              if (pending) {
                setError(null);
                void saveResult(pending.blob, pending.clips);
              }
            }}
          >
            Retry saving
          </Button>
        )}
      </DialogContent>
    </Dialog>
  );
}
