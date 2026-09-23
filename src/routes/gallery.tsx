import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CloudUpload,
  Download,
  Film,
  Loader2,
  Maximize2,
  Pencil,
  Star,
  Trash2,
} from "lucide-react";
import { SiteFooter, SiteNav } from "@/components/SiteChrome";
import {
  clearClips,
  deleteClip,
  listClips,
  renameClip,
  toggleFavorite,
  type Clip,
} from "@/lib/library";
import {
  clearCloudClips,
  deleteCloudClip,
  listCloudClips,
  renameCloudClip,
  saveCloudClip,
  setCloudFavorite,
  type CloudClip,
} from "@/lib/cloud-clips";
import { useAuth } from "@/lib/auth";
import { styleLabel } from "@/lib/studio-constants";

export const Route = createFileRoute("/gallery")({
  head: () => ({
    meta: [
      { title: "Vault — Your rendered clips | Monolith" },
      {
        name: "description",
        content:
          "Every clip you render is kept on your account and reachable from any device. Search, favourite, rename, replay, download or delete them.",
      },
      { property: "og:title", content: "Vault — Your rendered clips" },
      {
        property: "og:description",
        content: "Search, favourite, replay, download or delete clips saved to your account.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Gallery,
});

type Row = {
  id: string;
  idea: string;
  prompt: string;
  style?: string | null;
  aspect?: string | null;
  seconds?: string | null;
  favorite: boolean;
  createdAt: number;
  url: string;
  size: number;
  cloudPath?: string;
};

function Gallery() {
  const { user, loading: authLoading } = useAuth();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [localCount, setLocalCount] = useState(0);
  const [query, setQuery] = useState("");
  const [onlyFaves, setOnlyFaves] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const local = await listClips();
    setLocalCount(user ? local.length : 0);

    let next: Row[];
    if (user) {
      const cloud: CloudClip[] = await listCloudClips();
      next = cloud
        .filter((c) => c.url)
        .map((c) => ({
          id: c.id,
          idea: c.idea,
          prompt: c.prompt,
          style: c.style,
          aspect: c.aspect,
          seconds: c.seconds,
          favorite: c.favorite,
          createdAt: c.createdAt,
          url: c.url!,
          size: 0,
          cloudPath: c.storagePath,
        }));
    } else {
      next = local.map((c: Clip) => ({
        id: c.id,
        idea: c.idea,
        prompt: c.prompt,
        style: c.style ?? null,
        aspect: c.aspect ?? null,
        seconds: c.seconds ?? null,
        favorite: Boolean(c.favorite),
        createdAt: c.createdAt,
        url: URL.createObjectURL(c.blob),
        size: c.blob.size,
      }));
    }

    setRows((prev) => {
      prev?.forEach((r) => {
        if (!r.cloudPath) URL.revokeObjectURL(r.url);
      });
      return next;
    });
  }, [user]);

  useEffect(() => {
    if (authLoading) return;
    void load().catch((e) => setError((e as Error).message));
  }, [authLoading, load]);

  const remove = async (row: Row) => {
    if (row.cloudPath) await deleteCloudClip(row.id, row.cloudPath);
    else await deleteClip(row.id);
    await load();
  };

  const fave = async (row: Row) => {
    if (row.cloudPath) await setCloudFavorite(row.id, !row.favorite);
    else await toggleFavorite(row.id);
    await load();
  };

  const rename = async (row: Row) => {
    const next = window.prompt("Rename this clip", row.idea);
    if (!next || !next.trim()) return;
    if (row.cloudPath) await renameCloudClip(row.id, next.trim());
    else await renameClip(row.id, next.trim());
    await load();
  };

  const wipe = async () => {
    if (!rows) return;
    if (user)
      await clearCloudClips(
        rows.map((r) => ({ id: r.id, storagePath: r.cloudPath! }) as CloudClip),
      );
    else await clearClips();
    await load();
  };

  const syncLocal = async () => {
    if (!user) return;
    setSyncing(true);
    setError(null);
    try {
      const local = await listClips();
      for (const clip of local) {
        await saveCloudClip(user.id, {
          idea: clip.idea,
          prompt: clip.prompt,
          style: clip.style,
          aspect: clip.aspect,
          seconds: clip.seconds,
          favorite: clip.favorite,
          blob: clip.blob,
          createdAt: clip.createdAt,
        });
      }
      await clearClips();
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSyncing(false);
    }
  };

  const visible = useMemo(() => {
    if (!rows) return null;
    const q = query.trim().toLowerCase();
    return rows.filter(
      (r) =>
        (!onlyFaves || r.favorite) &&
        (!q || r.idea.toLowerCase().includes(q) || r.prompt.toLowerCase().includes(q)),
    );
  }, [rows, query, onlyFaves]);

  return (
    <div className="min-h-screen bg-void text-foreground">
      <SiteNav />

      <main className="mx-auto max-w-[1400px] px-5 pt-32 pb-24 md:px-10 md:pt-40">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="flex items-center gap-3 text-[11px] tracking-[0.4em] text-muted-foreground uppercase">
              <span className="h-px w-10 bg-primary" /> Vault
            </p>
            <h1 className="mt-6 text-[clamp(2.25rem,8vw,6rem)] leading-[0.88] font-black tracking-tighter uppercase">
              Your clips
            </h1>
            <p className="mt-4 max-w-md text-sm text-muted-foreground">
              {user
                ? `Signed in as ${user.email ?? "your account"} — every clip, favourite and setting syncs to any device you sign in on.`
                : "These clips live in this browser only. Sign in to keep them on your account and reach them from any device."}
            </p>
            {!user && (
              <Link
                to="/auth"
                search={{ next: "/gallery" }}
                className="mt-6 inline-flex bg-primary px-6 py-3.5 text-xs font-bold tracking-[0.22em] text-primary-foreground uppercase transition-transform hover:-translate-y-0.5"
              >
                Sign in to sync
              </Link>
            )}
          </div>
          {rows && rows.length > 0 && (
            <button
              type="button"
              onClick={wipe}
              className="inline-flex items-center gap-2 self-start border border-border px-5 py-3 text-xs font-bold tracking-[0.22em] uppercase transition-colors hover:border-primary hover:text-primary"
            >
              <Trash2 className="size-4" /> Empty vault
            </button>
          )}
        </div>

        {user && localCount > 0 && (
          <div className="mt-10 flex flex-col gap-4 border border-border bg-background p-5 md:flex-row md:items-center md:justify-between">
            <p className="text-sm text-muted-foreground">
              {localCount} clip{localCount === 1 ? "" : "s"} from this browser aren't on your
              account yet.
            </p>
            <button
              type="button"
              onClick={syncLocal}
              disabled={syncing}
              className="inline-flex items-center gap-2 bg-primary px-5 py-3 text-xs font-bold tracking-[0.22em] text-primary-foreground uppercase disabled:opacity-50"
            >
              {syncing ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <CloudUpload className="size-4" />
              )}
              Sync to my account
            </button>
          </div>
        )}

        {error && (
          <p className="mt-6 border-l-2 border-primary bg-background px-4 py-3 text-sm">{error}</p>
        )}

        {rows && rows.length > 0 && (
          <div className="mt-10 flex flex-col gap-3 border-y border-border py-4 md:flex-row md:items-center md:justify-between">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search clips…"
              aria-label="Search clips"
              className="w-full border border-border bg-background px-4 py-3 text-sm outline-none placeholder:text-muted-foreground/70 focus:border-primary md:max-w-sm"
            />
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => setOnlyFaves((v) => !v)}
                className={`inline-flex items-center gap-2 border px-4 py-2.5 text-[11px] font-bold tracking-[0.18em] uppercase transition-colors ${
                  onlyFaves
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border text-muted-foreground hover:border-foreground hover:text-foreground"
                }`}
              >
                <Star className="size-4" /> Favourites
              </button>
              <span className="text-[11px] tracking-[0.2em] text-muted-foreground uppercase">
                {rows.length} clips
              </span>
            </div>
          </div>
        )}

        {visible === null ? (
          <div className="mt-20 flex justify-center">
            <Loader2 className="size-6 animate-spin text-primary" />
          </div>
        ) : visible.length === 0 ? (
          <div className="mt-16 border border-border bg-background px-8 py-24 text-center">
            <Film className="mx-auto size-8 text-primary" strokeWidth={1.25} />
            <p className="mt-6 text-sm text-muted-foreground">
              {rows && rows.length > 0 ? "No clips match that filter." : "Nothing here yet."}
            </p>
            <Link
              to="/studio"
              className="mt-8 inline-flex bg-primary px-7 py-4 text-xs font-bold tracking-[0.24em] text-primary-foreground uppercase transition-transform hover:-translate-y-0.5"
            >
              Render your first clip
            </Link>
          </div>
        ) : (
          <div className="mt-14 grid grid-cols-1 gap-px bg-border sm:grid-cols-2 xl:grid-cols-3">
            {visible.map((row) => (
              <article key={row.id} className="flex flex-col bg-void p-4">
                <video
                  src={row.url}
                  controls
                  loop
                  playsInline
                  className="w-full border border-border"
                />
                <div className="mt-4 flex items-start justify-between gap-3">
                  <h2 className="line-clamp-2 text-sm font-bold tracking-tight uppercase">
                    {row.idea}
                  </h2>
                  <button
                    type="button"
                    onClick={() => fave(row)}
                    aria-label={row.favorite ? "Remove favourite" : "Mark as favourite"}
                    className={`shrink-0 transition-colors ${row.favorite ? "text-primary" : "text-muted-foreground hover:text-foreground"}`}
                  >
                    <Star className="size-4" fill={row.favorite ? "currentColor" : "none"} />
                  </button>
                </div>
                {(row.style || row.aspect || row.seconds) && (
                  <p className="mt-2 flex flex-wrap gap-2 text-[10px] tracking-[0.16em] text-muted-foreground uppercase">
                    {row.style && (
                      <span className="border border-border px-2 py-1">
                        {styleLabel(row.style)}
                      </span>
                    )}
                    {row.aspect && (
                      <span className="border border-border px-2 py-1">{row.aspect}</span>
                    )}
                    {row.seconds && (
                      <span className="border border-border px-2 py-1">{row.seconds}s</span>
                    )}
                  </p>
                )}
                <p className="mt-3 line-clamp-3 flex-1 text-xs leading-relaxed text-muted-foreground">
                  {row.prompt}
                </p>
                <div className="mt-4 flex items-center justify-between gap-3">
                  <span className="text-[11px] tracking-[0.2em] text-muted-foreground uppercase">
                    {new Date(row.createdAt).toLocaleDateString()}
                  </span>
                  <div className="flex gap-2">
                    {row.cloudPath && (
                      <Link
                        to="/project/$id"
                        params={{ id: row.id }}
                        className="border border-border p-2.5 transition-colors hover:border-foreground"
                        aria-label="Open project"
                      >
                        <Maximize2 className="size-4" />
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={() => rename(row)}
                      className="border border-border p-2.5 transition-colors hover:border-foreground"
                      aria-label="Rename clip"
                    >
                      <Pencil className="size-4" />
                    </button>
                    <a
                      href={row.url}
                      download={`monolith-${row.id.slice(0, 8)}.mp4`}
                      className="border border-border p-2.5 transition-colors hover:border-foreground"
                      aria-label="Download clip"
                    >
                      <Download className="size-4" />
                    </a>
                    <button
                      type="button"
                      onClick={() => remove(row)}
                      className="border border-border p-2.5 transition-colors hover:border-primary hover:text-primary"
                      aria-label="Delete clip"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
