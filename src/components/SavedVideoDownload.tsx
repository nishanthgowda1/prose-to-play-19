import { useState } from "react";
import { Download, Loader2 } from "lucide-react";
import { getCloudClip } from "@/lib/cloud-clips";
import { deliverVideo } from "@/lib/stitch-video";
import { Button } from "@/components/ui/button";

export function SavedVideoDownload({ id }: { id: string }) {
  const [blob, setBlob] = useState<Blob | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const prepare = async () => {
    setBusy(true);
    setError(null);
    try {
      const clip = await getCloudClip(id);
      if (!clip?.url) throw new Error("This video is unavailable.");
      const response = await fetch(clip.url);
      if (!response.ok) throw new Error("Could not download this video. Try again.");
      const file = await response.blob();
      setBlob(file);
      if (!matchMedia("(pointer: coarse)").matches) await deliverVideo(file, `monolith-${id}.mp4`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Download failed. Try again.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="max-w-60">
      <Button
        variant="outline"
        disabled={busy}
        className="h-auto rounded-none px-4 py-2.5 text-[11px] uppercase"
        onClick={() => (blob ? void deliverVideo(blob, `monolith-${id}.mp4`) : void prepare())}
      >
        {busy ? <Loader2 className="animate-spin" /> : <Download />}
        {busy ? "Preparing…" : blob ? "Download MP4" : "MP4"}
      </Button>
      {error && (
        <p role="alert" className="mt-2 text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
