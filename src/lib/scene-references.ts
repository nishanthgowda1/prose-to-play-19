export type SceneReference = { id: string; blob: Blob };

export function selectedReference(images: SceneReference[], selectedId: string | null) {
  return images.find((image) => image.id === selectedId) ?? images[0] ?? null;
}
