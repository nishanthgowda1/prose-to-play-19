import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Download, Film, Loader2, Pencil, Star, Trash2 } from "lucide-react";
import { SiteFooter, SiteNav } from "@/components/SiteChrome";
import {
  clearClips,
  deleteClip,
  listClips,
  renameClip,
  toggleFavorite,
  type Clip,
} from "@/lib/library";
import { styleLabel } from "@/lib/studio-constants";

export const Route = createFileRoute("/gallery")({
  head: () => ({
    meta: [
      { title: "Vault — Your rendered clips | Monolith" },
      {
        name: "description",
        content:
          "Every clip you render is kept privately in your own browser. Search, favourite, rename, replay, download or delete them — no account required.",
      },
      { property: "og:title", content: "Vault — Your rendered clips" },
      {
        property: "og:description",
        content: "Search, favourite, replay, download or delete clips stored in your browser.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Gallery,
});

type Row = { clip: Clip; url: string };

function Gallery() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [query, setQuery] = useState("");
  const [onlyFaves, setOnlyFaves] = useState(false);

  const load = useCallback(async () => {
    const clips = await listClips();
    setRows((prev) => {
      prev?.forEach((r) => URL.revokeObjectURL(r.url));
      return clips.map((clip) => ({ clip, url: URL.createObjectURL(clip.blob) }));
    });
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const remove = async (id: string) => {
    await deleteClip(id);
    await load();
  };

  const fave = async (id: string) => {
    await toggleFavorite(id);
    await load();
  };

  const rename = async (clip: Clip) => {
    const next = window.prompt("Rename this clip", clip.idea);
    if (next && next.trim()) {
      await renameClip(clip.id, next.trim());
      await load();
    }
  };

  const wipe = async () => {
    await clearClips();
    await load();
  };

  const visible = useMemo(() => {
    if (!rows) return null;
    const q = query.trim().toLowerCase();
    return rows.filter(
      ({ clip }) =>
        (!onlyFaves || clip.favorite) &&
        (!q ||
          clip.idea.toLowerCase().includes(q) ||
          clip.prompt.toLowerCase().includes(q)),
    );
  }, [rows, query, onlyFaves]);

  const totalMb = rows
    ? (rows.reduce((n, r) => n + r.clip.blob.size, 0) / (1024 * 1024)).toFixed(1)
    : "0";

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
              Stored in this browser only. Clearing site data removes them, so download anything you
              want to keep forever.
            </p>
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
                {rows.length} clips · {totalMb} MB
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
            {visible.map(({ clip, url }) => (
              <article key={clip.id} className="flex flex-col bg-void p-4">
                <video src={url} controls loop playsInline className="w-full border border-border" />
                <div className="mt-4 flex items-start justify-between gap-3">
                  <h2 className="line-clamp-2 text-sm font-bold tracking-tight uppercase">
                    {clip.idea}
                  </h2>
                  <button
                    type="button"
                    onClick={() => fave(clip.id)}
                    aria-label={clip.favorite ? "Remove favourite" : "Mark as favourite"}
                    className={`shrink-0 transition-colors ${clip.favorite ? "text-primary" : "text-muted-foreground hover:text-foreground"}`}
                  >
                    <Star className="size-4" fill={clip.favorite ? "currentColor" : "none"} />
                  </button>
                </div>
                {(clip.style || clip.aspect || clip.seconds) && (
                  <p className="mt-2 flex flex-wrap gap-2 text-[10px] tracking-[0.16em] text-muted-foreground uppercase">
                    {clip.style && (
                      <span className="border border-border px-2 py-1">{styleLabel(clip.style)}</span>
                    )}
                    {clip.aspect && <span className="border border-border px-2 py-1">{clip.aspect}</span>}
                    {clip.seconds && (
                      <span className="border border-border px-2 py-1">{clip.seconds}s</span>
                    )}
                  </p>
                )}
                <p className="mt-3 line-clamp-3 flex-1 text-xs leading-relaxed text-muted-foreground">
                  {clip.prompt}
                </p>
                <div className="mt-4 flex items-center justify-between gap-3">
                  <span className="text-[11px] tracking-[0.2em] text-muted-foreground uppercase">
                    {new Date(clip.createdAt).toLocaleDateString()}
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => rename(clip)}
                      className="border border-border p-2.5 transition-colors hover:border-foreground"
                      aria-label="Rename clip"
                    >
                      <Pencil className="size-4" />
                    </button>
                    <a
                      href={url}
                      download={`monolith-${clip.id.slice(0, 8)}.mp4`}
                      className="border border-border p-2.5 transition-colors hover:border-foreground"
                      aria-label="Download clip"
                    >
                      <Download className="size-4" />
                    </a>
                    <button
                      type="button"
                      onClick={() => remove(clip.id)}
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
