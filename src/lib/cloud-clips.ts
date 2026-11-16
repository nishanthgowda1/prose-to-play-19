/**
 * Account-backed clip library. Metadata lives in the `clips` table and the MP4
 * files in the private `clips` storage bucket, both scoped to the signed-in user.
 */
import { supabase } from "@/integrations/supabase/client";

export type ClipStatus = "processing" | "completed" | "failed";

export type CloudClip = {
  id: string;
  idea: string;
  prompt: string;
  style: string | null;
  aspect: string | null;
  seconds: string | null;
  camera: string | null;
  effect: string | null;
  mood: string | null;
  motion: string | null;
  resolution: string | null;
  status: ClipStatus;
  favorite: boolean;
  cost: number | null;
  errorMessage: string | null;
  createdAt: number;
  storagePath: string;
  url: string | null;
};

type Row = {
  id: string;
  idea: string;
  prompt: string;
  style: string | null;
  aspect: string | null;
  seconds: string | null;
  camera: string | null;
  effect: string | null;
  mood: string | null;
  motion: string | null;
  resolution: string | null;
  status: string | null;
  favorite: boolean;
  cost: number | null;
  error_message: string | null;
  created_at: string;
  storage_path: string;
};

export type NewCloudClip = {
  idea: string;
  prompt: string;
  style?: string | undefined;
  aspect?: string | undefined;
  seconds?: string | undefined;
  camera?: string | undefined;
  effect?: string | undefined;
  mood?: string | undefined;
  motion?: string | undefined;
  resolution?: string | undefined;
  favorite?: boolean | undefined;
  cost?: number | undefined;
  blob: Blob;
  createdAt?: number | undefined;
};

function toClip(r: Row, url: string | null): CloudClip {
  return {
    id: r.id,
    idea: r.idea,
    prompt: r.prompt,
    style: r.style,
    aspect: r.aspect,
    seconds: r.seconds,
    camera: r.camera,
    effect: r.effect,
    mood: r.mood,
    motion: r.motion,
    resolution: r.resolution,
    status: (r.status as ClipStatus) ?? "completed",
    favorite: r.favorite,
    cost: r.cost,
    errorMessage: r.error_message,
    createdAt: new Date(r.created_at).getTime(),
    storagePath: r.storage_path,
    url,
  };
}

async function withUrls(rows: Row[]): Promise<CloudClip[]> {
  const paths = rows.map((r) => r.storage_path).filter(Boolean);
  const signed = paths.length
    ? ((await supabase.storage.from("clips").createSignedUrls(paths, 3600)).data ?? [])
    : [];
  const urlByPath = new Map(signed.map((s) => [s.path ?? "", s.signedUrl]));
  return rows.map((r) => toClip(r, urlByPath.get(r.storage_path) ?? null));
}

export async function listCloudClips(): Promise<CloudClip[]> {
  const { data, error } = await supabase
    .from("clips")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return withUrls((data ?? []) as Row[]);
}

/** Reads a single clip. RLS makes another user's id return null rather than their data. */
export async function getCloudClip(id: string): Promise<CloudClip | null> {
  const { data, error } = await supabase.from("clips").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const row = data as Row;
  const signed = row.storage_path
    ? await supabase.storage.from("clips").createSignedUrl(row.storage_path, 3600)
    : null;
  return toClip(row, signed?.data?.signedUrl ?? null);
}

export async function saveCloudClip(userId: string, clip: NewCloudClip): Promise<string> {
  const path = `${userId}/${crypto.randomUUID()}.mp4`;
  const upload = await supabase.storage
    .from("clips")
    .upload(path, clip.blob, { contentType: "video/mp4" });
  if (upload.error) throw upload.error;

  const { data, error } = await supabase
    .from("clips")
    .insert({
      user_id: userId,
      idea: clip.idea,
      prompt: clip.prompt,
      style: clip.style ?? null,
      aspect: clip.aspect ?? null,
      seconds: clip.seconds ?? null,
      camera: clip.camera ?? null,
      effect: clip.effect ?? null,
      mood: clip.mood ?? null,
      motion: clip.motion ?? null,
      resolution: clip.resolution ?? null,
      status: "completed",
      favorite: clip.favorite ?? false,
      cost: clip.cost ?? null,
      storage_path: path,
      ...(clip.createdAt ? { created_at: new Date(clip.createdAt).toISOString() } : {}),
    })
    .select("id")
    .single();
  if (error) {
    await supabase.storage.from("clips").remove([path]);
    throw error;
  }
  return data.id as string;
}

export type NewHistoryEntry = {
  idea: string;
  prompt: string;
  style?: string | undefined;
  aspect?: string | undefined;
  seconds?: string | undefined;
  camera?: string | undefined;
  effect?: string | undefined;
  mood?: string | undefined;
  motion?: string | undefined;
  resolution?: string | undefined;
  cost?: number | undefined;
};

/** Records a render the moment it starts, so failures show up in the history too. */
export async function createHistoryEntry(userId: string, entry: NewHistoryEntry): Promise<string> {
  const { data, error } = await supabase
    .from("clips")
    .insert({
      user_id: userId,
      idea: entry.idea,
      prompt: entry.prompt,
      style: entry.style ?? null,
      aspect: entry.aspect ?? null,
      seconds: entry.seconds ?? null,
      camera: entry.camera ?? null,
      effect: entry.effect ?? null,
      mood: entry.mood ?? null,
      motion: entry.motion ?? null,
      resolution: entry.resolution ?? null,
      status: "processing",
      cost: entry.cost ?? null,
      storage_path: "",
    })
    .select("id")
    .single();
  if (error) throw error;
  return data.id as string;
}

/** Attaches the finished video to an existing history row. */
export async function completeHistoryEntry(id: string, blob: Blob): Promise<void> {
  const { data: row, error: readError } = await supabase
    .from("clips")
    .select("user_id")
    .eq("id", id)
    .single();
  if (readError) throw readError;

  const path = `${row.user_id}/${crypto.randomUUID()}.mp4`;
  const upload = await supabase.storage
    .from("clips")
    .upload(path, blob, { contentType: "video/mp4" });
  if (upload.error) throw upload.error;

  const { error } = await supabase
    .from("clips")
    .update({ status: "completed", storage_path: path, error_message: null })
    .eq("id", id);
  if (error) {
    await supabase.storage.from("clips").remove([path]);
    throw error;
  }
}

/** Marks a history row as failed with the reason. */
export async function failHistoryEntry(id: string, message: string): Promise<void> {
  const { error } = await supabase
    .from("clips")
    .update({ status: "failed", error_message: message })
    .eq("id", id);
  if (error) throw error;
}

export async function setCloudFavorite(id: string, favorite: boolean): Promise<void> {
  const { error } = await supabase.from("clips").update({ favorite }).eq("id", id);
  if (error) throw error;
}

export async function renameCloudClip(id: string, idea: string): Promise<void> {
  const { error } = await supabase.from("clips").update({ idea }).eq("id", id);
  if (error) throw error;
}

export async function deleteCloudClip(id: string, storagePath: string): Promise<void> {
  const { error } = await supabase.from("clips").delete().eq("id", id);
  if (error) throw error;
  if (storagePath) await supabase.storage.from("clips").remove([storagePath]);
}

export async function clearCloudClips(clips: CloudClip[]): Promise<void> {
  if (!clips.length) return;
  const { error } = await supabase
    .from("clips")
    .delete()
    .in(
      "id",
      clips.map((c) => c.id),
    );
  if (error) throw error;
  await supabase.storage.from("clips").remove(clips.map((c) => c.storagePath).filter(Boolean));
}
