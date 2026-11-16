import { describe, expect, test } from "bun:test";
import { MAX_IMAGE_BYTES, validateFramePath, validateImage } from "../src/lib/animation-input";

describe("starting images", () => {
  test("accepts JPG, PNG and WebP up to 10 MB", () => {
    for (const type of ["image/jpeg", "image/png", "image/webp"]) {
      expect(() => validateImage({ type, size: MAX_IMAGE_BYTES })).not.toThrow();
    }
    expect(() => validateImage({ type: "image/jpeg", size: MAX_IMAGE_BYTES + 1 })).toThrow();
    expect(() => validateImage({ type: "image/svg+xml", size: 100 })).toThrow();
  });
  test("only accepts the current account's frame path", () => {
    expect(validateFramePath("owner/frames/one.jpg", "owner")).toBe("owner/frames/one.jpg");
    expect(() => validateFramePath("other/frames/one.jpg", "owner")).toThrow();
    expect(() => validateFramePath("owner/frames/../one.jpg", "owner")).toThrow();
  });
});
