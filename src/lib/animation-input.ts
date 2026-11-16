export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

export function validateImage(file: { type: string; size: number }) {
  if (!IMAGE_TYPES.includes(file.type)) throw new Error("Choose a JPG, PNG or WebP image.");
  if (file.size > MAX_IMAGE_BYTES) throw new Error("The image must be 10 MB or smaller.");
}

export function validateFramePath(path: string, userId: string) {
  if (!path.startsWith(`${userId}/frames/`) || path.includes("..") || !path.endsWith(".jpg")) {
    throw new Error("Starting image unavailable for this account.");
  }
  return path;
}
