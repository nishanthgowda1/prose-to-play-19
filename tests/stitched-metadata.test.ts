import { expect, test } from "bun:test";
import { stitchedMetadata } from "../src/lib/stitched-metadata";
import type { CloudClip } from "../src/lib/cloud-clips";

test("stitched history preserves segment order and charges no extra credits", () => {
  const clips = [
    {
      idea: "Opening",
      prompt: "A warrior arrives",
      aspect: "16:9",
      resolution: "720p",
      style: "anime",
    },
    { idea: "Continuation", prompt: "The warrior bows" },
  ] as CloudClip[];
  const metadata = stitchedMetadata(clips, 8.077);
  expect(metadata.cost).toBe(0);
  expect(metadata.seconds).toBe("8.08");
  expect(metadata.prompt).toBe(
    "Segment 1: Opening\nA warrior arrives\n\nSegment 2: Continuation\nThe warrior bows",
  );
});
