import { expect, test } from "bun:test";
import { storyboardCost } from "../src/lib/storyboard";
import { clampTrim, isValidTrim } from "../src/lib/trim-range";

test("storyboard costs the sum of its scenes", () => {
  expect(storyboardCost([{ seconds: "4" }, { seconds: "8" }, { seconds: "6" }])).toBe(10 + 20 + 15);
});

test("trim must end after it starts and stay inside the clip", () => {
  expect(isValidTrim(1, 3, 4)).toBe(true);
  expect(isValidTrim(3, 2, 4)).toBe(false);
  expect(isValidTrim(0, 5, 4)).toBe(false);
  expect(clampTrim(-1, 9, 4)).toEqual({ start: 0, end: 4 });
  expect(clampTrim(3.8, 3.9, 4)).toEqual({ start: 3.5, end: 3.9 });
});
