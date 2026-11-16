import type { CloudClip } from "./cloud-clips";

export function stitchedMetadata(clips: CloudClip[], seconds: number) {
  const first = clips[0];
  if (!first || clips.length < 2) throw new Error("Select at least two clips.");
  return {
    idea: `Stitched · ${first.idea.slice(0, 100)}`,
    prompt: clips
      .map((clip, index) => `Segment ${index + 1}: ${clip.idea}\n${clip.prompt}`)
      .join("\n\n"),
    seconds: String(Math.round(seconds * 100) / 100),
    aspect: first.aspect ?? undefined,
    resolution: first.resolution ?? undefined,
    style: first.style ?? undefined,
    cost: 0,
  };
}
