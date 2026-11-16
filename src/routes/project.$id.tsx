import { createFileRoute, Link, useNavigate, useParams } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Download, Loader2, Share2, Star, Trash2 } from "lucide-react";
import { useAuth } from "@/lib/auth";
import {
  deleteCloudClip,
  getCloudClip,
  renameCloudClip,
  setCloudFavorite,
} from "@/lib/cloud-clips";
import { styleLabel } from "@/lib/studio-constants";
import { PageShell } from "@/components/PageShell";
import { Button } from "@/components/ui/button";
import { RequireAuth } from "@/components/RequireAuth";
import { StitchClips } from "@/components/StitchClips";
import { TrimClip } from "@/components/TrimClip";

export const Route = createFileRoute("/project/$id")({
  head: () => ({
    meta: [
      { title: "Project details — Monolith render" },
      {
        name: "description",
        content:
          "Play, download, rename, share or re-render a single Monolith animation and inspect the exact scene data behind it.",
      },
      { property: "og:title", content: "Monolith project details" },
      { property: "og:description", content: "Play, download and inspect a rendered scene." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <RequireAuth>
      <ProjectPage />
    </RequireAuth>
  ),
});

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-6 border-b border-border/60 py-3 last:border-0">
      <span className="text-[11px] tracking-[0.24em] text-muted-foreground uppercase">{label}</span>
      <span className="text-right text-sm">{value}</span>
    </div>
  );
}

function ProjectPage() {
  const { id } = useParams({ from: "/project/$id" });
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [shared, setShared] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [title, setTitle] = useState("");

  const clip = useQuery({
    queryKey: ["cloud-clip", id],
    queryFn: () => getCloudClip(id),
  });

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ["cloud-clip", id] });
    await queryClient.invalidateQueries({ queryKey: ["cloud-clips", user?.id] });
  };

  if (clip.isLoading) {
    return (
      <PageShell kicker="Project" title="Loading…">
        <Loader2 className="size-5 animate-spin text-muted-foreground" />
      </PageShell>
    );
  }

  if (clip.isError) {
    return (
      <PageShell kicker="Project" title="Unavailable" intro="We could not load this project.">
        <Link to="/gallery" className="text-xs tracking-[0.22em] uppercase underline">
          Back to the vault
        </Link>
      </PageShell>
    );
  }

  const data = clip.data;
  if (!data) {
    return (
      <PageShell
        kicker="Project"
        title="Scene not found"
        intro="This render does not exist, or it belongs to another account."
      >
        <Link
          to="/gallery"
          className="bg-primary px-8 py-4 text-xs font-bold tracking-[0.22em] text-primary-foreground uppercase"
        >
          Back to the vault →
        </Link>
      </PageShell>
    );
  }

  const download = () => {
    if (!data.url) return;
    const a = document.createElement("a");
    a.href = data.url;
    a.download = `${data.idea.slice(0, 40).replace(/\W+/g, "-") || "monolith"}.mp4`;
    a.click();
  };

  const share = async () => {
    await navigator.clipboard.writeText(window.location.href);
    setShared(true);
    setTimeout(() => setShared(false), 2500);
  };

  const remove = async () => {
    setBusy(true);
    try {
      await deleteCloudClip(data.id, data.storagePath);
      await refresh();
      void navigate({ to: "/gallery" });
    } finally {
      setBusy(false);
    }
  };

  const saveTitle = async () => {
    if (title.trim().length < 2) return;
    setBusy(true);
    try {
      await renameCloudClip(data.id, title.trim());
      await refresh();
      setRenaming(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <PageShell
      kicker="Project"
      title={data.idea}
      intro={`Rendered ${new Date(data.createdAt).toLocaleString()}`}
    >
      <div className="grid gap-10 lg:grid-cols-[2fr_1fr]">
        <div>
          <div className="border border-border bg-background">
            {data.url ? (
              <video src={data.url} controls playsInline preload="metadata" className="w-full" />
            ) : (
              <div className="flex aspect-video items-center justify-center text-xs tracking-[0.3em] text-muted-foreground uppercase">
                No playable file
              </div>
            )}
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            {data.status === "completed" && data.url && <StitchClips key={data.id} clip={data} />}
            {data.status === "completed" && data.url && (
              <TrimClip key={`trim-${data.id}`} clip={data} />
            )}
            <button
              type="button"
              onClick={download}
              disabled={!data.url}
              className="inline-flex items-center gap-2 bg-primary px-6 py-4 text-xs font-bold tracking-[0.22em] text-primary-foreground uppercase disabled:opacity-40"
            >
              <Download className="size-4" /> Download
            </button>
            <button
              type="button"
              onClick={share}
              className="inline-flex items-center gap-2 border border-border px-6 py-4 text-xs font-bold tracking-[0.22em] uppercase hover:border-foreground"
            >
              <Share2 className="size-4" /> {shared ? "Link copied" : "Share"}
            </button>
            <button
              type="button"
              onClick={async () => {
                await setCloudFavorite(data.id, !data.favorite);
                await refresh();
              }}
              className={`inline-flex items-center gap-2 border px-6 py-4 text-xs font-bold tracking-[0.22em] uppercase ${
                data.favorite
                  ? "border-primary text-primary"
                  : "border-border hover:border-foreground"
              }`}
            >
              <Star className="size-4" /> {data.favorite ? "Favourited" : "Favourite"}
            </button>
            {data.status === "completed" && data.url && (
              <Button
                asChild
                variant="outline"
                className="h-auto rounded-none px-6 py-4 text-xs uppercase"
              >
                <Link to="/studio" search={{ continue: data.id }}>
                  Continue clip →
                </Link>
              </Button>
            )}
            <Link
              to="/studio"
              search={{ from: data.id }}
              className="border border-border px-6 py-4 text-xs font-bold tracking-[0.22em] uppercase hover:border-foreground"
            >
              Edit prompt / regenerate
            </Link>
            <button
              type="button"
              onClick={remove}
              disabled={busy}
              className="inline-flex items-center gap-2 border border-border px-6 py-4 text-xs font-bold tracking-[0.22em] uppercase hover:border-primary hover:text-primary disabled:opacity-40"
            >
              <Trash2 className="size-4" /> Delete
            </button>
          </div>

          <div className="mt-10">
            {renaming ? (
              <div className="flex flex-wrap gap-3">
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="flex-1 border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"
                />
                <button
                  type="button"
                  onClick={saveTitle}
                  className="bg-primary px-6 py-3 text-xs font-bold tracking-[0.22em] text-primary-foreground uppercase"
                >
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => setRenaming(false)}
                  className="border border-border px-6 py-3 text-xs font-bold tracking-[0.22em] uppercase"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setTitle(data.idea);
                  setRenaming(true);
                }}
                className="text-xs tracking-[0.22em] text-muted-foreground uppercase hover:text-foreground"
              >
                Rename project
              </button>
            )}
          </div>
        </div>

        <aside>
          <h2 className="text-lg font-black tracking-tight uppercase">Scene data</h2>
          <div className="mt-6 border border-border p-6">
            <Row label="Status" value={data.status} />
            <Row label="Style" value={styleLabel(data.style ?? "anime")} />
            <Row label="Camera" value={data.camera ?? "—"} />
            <Row label="Motion" value={data.motion ?? "—"} />
            <Row label="Atmosphere" value={data.effect ?? "—"} />
            <Row label="Mood" value={data.mood ?? "—"} />
            <Row label="Framing" value={data.aspect ?? "—"} />
            <Row label="Duration" value={data.seconds ? `${data.seconds}s` : "—"} />
            <Row label="Resolution" value={data.resolution ?? "720p"} />
          </div>

          <h3 className="mt-10 text-[11px] tracking-[0.3em] text-muted-foreground uppercase">
            Prompt
          </h3>
          <p className="mt-3 border-l-2 border-primary bg-background p-5 text-sm leading-relaxed text-muted-foreground">
            {data.prompt}
          </p>
        </aside>
      </div>
    </PageShell>
  );
}
