import { expect, test } from "bun:test";
import { renderCreditCost, requireOwnedJob } from "../src/lib/render-security";

test("render charges derive from duration and resolution", () => {
  expect(renderCreditCost("4", "720p")).toBe(10);
  expect(renderCreditCost("8", "1080p")).toBe(40);
  expect(() => renderCreditCost("invalid", "720p")).toThrow();
});

test("a video job cannot be read by another account", () => {
  const job = { id: "reservation", user_id: "owner" };
  expect(requireOwnedJob(job, "owner")).toEqual(job);
  expect(() => requireOwnedJob(job, "other")).toThrow("Video job not found");
  expect(() => requireOwnedJob(null, "owner")).toThrow("Video job not found");
});
