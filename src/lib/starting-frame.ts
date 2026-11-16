import { supabase } from "@/integrations/supabase/client";
import { validateImage } from "./animation-input";

function canvasBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Could not prepare this image."))),
      "image/jpeg",
      0.92,
    );
  });
}

function drawFrame(source: CanvasImageSource, width: number, height: number) {
  const canvas = document.createElement("canvas");
  const scale = Math.min(1, 1920 / Math.max(width, height));
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Image preparation is unavailable in this browser.");
  context.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvasBlob(canvas);
}

export async function prepareImage(file: File): Promise<Blob> {
  validateImage(file);
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    return await drawFrame(image, image.naturalWidth, image.naturalHeight);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function finalFrame(url: string): Promise<Blob> {
  const video = document.createElement("video");
  video.crossOrigin = "anonymous";
  video.muted = true;
  video.playsInline = true;
  video.preload = "auto";
  try {
    await new Promise<void>((resolve, reject) => {
      video.onloadeddata = () => resolve();
      video.onerror = () =>
        reject(new Error("Could not read the original clip. Reopen it and try again."));
      video.src = url;
    });
    if (!Number.isFinite(video.duration) || video.duration <= 0)
      throw new Error("This clip has no readable final frame.");
    await new Promise<void>((resolve, reject) => {
      video.onseeked = () => resolve();
      video.onerror = () => reject(new Error("Could not read the final frame."));
      video.currentTime = Math.max(0, video.duration - 0.08);
    });
    return await drawFrame(video, video.videoWidth, video.videoHeight);
  } finally {
    video.removeAttribute("src");
    video.load();
  }
}

export async function uploadStartingFrame(userId: string, blob: Blob) {
  const path = `${userId}/frames/${crypto.randomUUID()}.jpg`;
  const { error } = await supabase.storage
    .from("clips")
    .upload(path, blob, { contentType: "image/jpeg" });
  if (error) throw new Error("Could not upload the starting image. Please try again.");
  return path;
}

export async function removeStartingFrame(path: string) {
  await supabase.storage.from("clips").remove([path]);
}
