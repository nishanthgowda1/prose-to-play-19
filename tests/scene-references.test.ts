import { expect, test } from "bun:test";
import { selectedReference } from "../src/lib/scene-references";

test("multiple Scene 01 images use only the chosen starting frame", () => {
  const first = { id: "first", blob: new Blob(["first"]) };
  const second = { id: "second", blob: new Blob(["second"]) };
  expect(selectedReference([first, second], "second")?.blob).toBe(second.blob);
});

test("removing the chosen image falls back to the remaining image", () => {
  const first = { id: "first", blob: new Blob(["first"]) };
  expect(selectedReference([first], "removed")?.id).toBe("first");
});

test("clearing images returns text-only generation", () => {
  expect(selectedReference([], "removed")).toBeNull();
});
