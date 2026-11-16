import { expect, test } from "bun:test";
import { segmentCount } from "../src/lib/studio-constants";
import { creditCost } from "../src/lib/profile";

test("long videos split into 8 second segments", () => {
  expect(segmentCount("8")).toBe(1);
  expect(segmentCount("16")).toBe(2);
  expect(segmentCount("32")).toBe(4);
});

test("16 second video costs two 8 second segments", () => {
  expect(creditCost("16", "720p")).toBe(2 * creditCost("8", "720p"));
  expect(creditCost("16", "720p")).toBe(40);
});
