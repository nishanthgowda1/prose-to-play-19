/**
 * Local clip library. Anonymous — everything lives in the visitor's own browser
 * via IndexedDB, so clips survive reloads without any account.
 */

export type Clip = {
  id: string;
  idea: string;
  prompt: string;
  createdAt: number;
  blob: Blob;
  style?: string;
  aspect?: string;
  seconds?: string;
  favorite?: boolean;
};

export type ClipMeta = Omit<Clip, "blob">;

const DB_NAME = "monolith-clips";
const STORE = "clips";

function isBrowser() {
  return typeof window !== "undefined" && "indexedDB" in window;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: "id" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("Could not open local storage."));
  });
}

function tx<T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const t = db.transaction(STORE, mode);
        const req = run(t.objectStore(STORE));
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error ?? new Error("Storage request failed."));
        t.oncomplete = () => db.close();
      }),
  );
}

export async function saveClip(clip: Clip): Promise<void> {
  if (!isBrowser()) return;
  await tx("readwrite", (s) => s.put(clip));
}

export async function listClips(): Promise<Clip[]> {
  if (!isBrowser()) return [];
  const all = await tx<Clip[]>("readonly", (s) => s.getAll() as IDBRequest<Clip[]>);
  return all.sort((a, b) => b.createdAt - a.createdAt);
}

export async function deleteClip(id: string): Promise<void> {
  if (!isBrowser()) return;
  await tx("readwrite", (s) => s.delete(id));
}

/** Toggle the favourite flag on a stored clip. */
export async function toggleFavorite(id: string): Promise<void> {
  if (!isBrowser()) return;
  const clip = await tx<Clip | undefined>(
    "readonly",
    (s) => s.get(id) as IDBRequest<Clip | undefined>,
  );
  if (!clip) return;
  await tx("readwrite", (s) => s.put({ ...clip, favorite: !clip.favorite }));
}

/** Rename a stored clip's title. */
export async function renameClip(id: string, idea: string): Promise<void> {
  if (!isBrowser()) return;
  const clip = await tx<Clip | undefined>(
    "readonly",
    (s) => s.get(id) as IDBRequest<Clip | undefined>,
  );
  if (!clip) return;
  await tx("readwrite", (s) => s.put({ ...clip, idea }));
}

export async function clearClips(): Promise<void> {
  if (!isBrowser()) return;
  await tx("readwrite", (s) => s.clear());
}

/** Convert the base64 data URL returned by the server into a storable blob. */
export function dataUrlToBlob(dataUrl: string): Blob {
  const [, base64 = ""] = dataUrl.split(",");
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: "video/mp4" });
}
