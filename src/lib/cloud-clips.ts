/**
 * Account-backed clip library. Metadata lives in the `clips` table and the MP4
 * files in the private `clips` storage bucket, both scoped to the signed-in user.
 */
import { supabase } from "@/integrations/supabase/client";

export type CloudClip = {
  id: string;
  idea: string;
  prompt: string;
  style: string | null;
  aspect: string | null;
  seconds: string | null;
  favorite: boolean;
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
  favorite: boolean;
  created_at: string;
  storage_path: string;
};

export type NewCloudClip = {
  idea: string;
  prompt: string;
  style?: string | undefined;
  aspect?: string | undefined;
  seconds?: string | undefined;
  favorite?: boolean | undefined;
  blob: Blob;
  createdAt?: number | undefined;
};


async function withUrls(rows: Row[]): Promise<CloudClip[]> {
  const paths = rows.map((r) => r.storage_path);
  const signed = paths.length
    ? ((await supabase.storage.from("clips").createSignedUrls(paths, 3600)).data ?? [])
    : [];
  const urlByPath = new Map(signed.map((s) => [s.path ?? "", s.signedUrl]));
  return rows.map((r) => ({
    id: r.id,
    idea: r.idea,
    prompt: r.prompt,
    style: r.style,
    aspect: r.aspect,
    seconds: r.seconds,
    favorite: r.favorite,
    createdAt: new Date(r.created_at).getTime(),
    storagePath: r.storage_path,
    url: urlByPath.get(r.storage_path) ?? null,
  }));
}

export async function listCloudClips(): Promise<CloudClip[]> {
  const { data, error } = await supabase
    .from("clips")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return withUrls((data ?? []) as Row[]);
}

export async function saveCloudClip(userId: string, clip: NewCloudClip): Promise<void> {
  const path = `${userId}/${crypto.randomUUID()}.mp4`;
  const upload = await supabase.storage
    .from("clips")
    .upload(path, clip.blob, { contentType: "video/mp4" });
  if (upload.error) throw upload.error;

  const { error } = await supabase.from("clips").insert({
    user_id: userId,
    idea: clip.idea,
    prompt: clip.prompt,
    style: clip.style ?? null,
    aspect: clip.aspect ?? null,
    seconds: clip.seconds ?? null,
    favorite: clip.favorite ?? false,
    storage_path: path,
    ...(clip.createdAt ? { created_at: new Date(clip.createdAt).toISOString() } : {}),
  });
  if (error) {
    await supabase.storage.from("clips").remove([path]);
    throw error;
  }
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
  await supabase.storage.from("clips").remove([storagePath]);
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
  await supabase.storage.from("clips").remove(clips.map((c) => c.storagePath));
}
