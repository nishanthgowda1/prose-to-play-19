import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { zodValidator, fallback } from "@tanstack/zod-adapter";
import { z } from "zod";
import { ArrowDownWideNarrow, ArrowUpNarrowWide, Download, Loader2, Search } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { listCloudClips, type ClipStatus } from "@/lib/cloud-clips";
import { styleLabel } from "@/lib/studio-constants";
import { PageShell } from "@/components/PageShell";
import { RequireAuth } from "@/components/RequireAuth";

const historySearchSchema = z.object({
  q: fallback(z.string(), "").default(""),
  sort: fallback(z.string(), "newest").default("newest"),
  status: fallback(z.string(), "all").default("all"),
});

export const Route = createFileRoute("/history")({
  validateSearch: zodValidator(historySearchSchema),
  head: () => ({
    meta: [
      { title: "Generation history — every render, cost and status | Monolith" },
      {
        name: "description",
        content:
          "A full log of your Monolith renders: prompts, credit costs, statuses, errors and downloads.",
      },
      { property: "og:title", content: "Monolith generation history" },
      {
        property: "og:description",
        content: "Every render you have run — status, prompt, credit cost, errors and downloads.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <RequireAuth>
      <HistoryPage />
    </RequireAuth>
  ),
});

const FILTERS = ["all", "completed", "processing", "failed"] as const;

const statusClass = (status: ClipStatus) =>
  status === "completed"
    ? "border border-border text-muted-foreground"
    : status === "processing"
      ? "border border-primary text-primary"
      : "bg-primary text-primary-foreground";

function HistoryPage() {
  const { user } = useAuth();
  const { q, sort, status } = Route.useSearch();
  const navigate = useNavigate({ from: "/history" });
  const clips = useQuery({
    queryKey: ["cloud-clips", user?.id],
    enabled: Boolean(user),
    queryFn: listCloudClips,
  });

  const query = q.trim().toLowerCase();
  const rows = clips.data ?? [];
  const visible = rows
    .filter((c) => status === "all" || c.status === status)
    .filter(
      (c) =>
        !query ||
        c.idea.toLowerCase().includes(query) ||
        c.prompt.toLowerCase().includes(query),
    )
    .sort((a, b) => (sort === "oldest" ? a.createdAt - b.createdAt : b.createdAt - a.createdAt));
  const spent = rows.reduce((sum, c) => sum + (c.cost ?? 0), 0);
  const newestFirst = sort !== "oldest";

  return (
    <PageShell
      kicker="History"
      title="Generation history"
      intro="Every render you have run — what it cost, whether it finished, and why it failed when it did not."
    >
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex min-w-56 flex-1 items-center gap-3 border border-border bg-background px-4 py-3 focus-within:border-primary">
          <Search className="size-4 shrink-0 text-muted-foreground" />
          <input
            type="search"
            value={q}
            onChange={(e) =>
              void navigate({ search: (prev) => ({ ...prev, q: e.target.value }), replace: true })
            }
            placeholder="Search ideas and prompts…"
            className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground/70"
          />
        </label>
        <button
          type="button"
          onClick={() =>
            void navigate({
              search: (prev) => ({ ...prev, sort: newestFirst ? "oldest" : "newest" }),
              replace: true,
            })
          }
          className="inline-flex items-center gap-2 border border-border px-4 py-3 text-[11px] font-bold tracking-[0.2em] uppercase transition-colors hover:border-foreground"
        >
          {newestFirst ? (
            <ArrowDownWideNarrow className="size-4" />
          ) : (
            <ArrowUpNarrowWide className="size-4" />
          )}
          {newestFirst ? "Newest first" : "Oldest first"}
        </button>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() =>
                void navigate({ search: (prev) => ({ ...prev, status: f }), replace: true })
              }
              className={`border px-4 py-2 text-[11px] tracking-[0.2em] uppercase transition-colors ${
                status === f
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border text-muted-foreground hover:border-foreground hover:text-foreground"
              }`}
            >
              {f}
            </button>
          ))}
        </div>
        <p className="text-[11px] tracking-[0.2em] text-muted-foreground uppercase">
          {visible.length} of {rows.length} renders · {spent} credits spent
        </p>
      </div>

      {clips.isLoading ? (
        <div className="mt-10 flex items-center gap-3 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Loading history…
        </div>
      ) : clips.isError ? (
        <p className="mt-10 border-l-2 border-primary px-4 py-3 text-sm">
          We could not load your history. Refresh the page to try again.
        </p>
      ) : visible.length === 0 ? (
        <div className="mt-10 border border-border p-10 text-center">
          <p className="text-lg font-black tracking-tight uppercase">
            {rows.length === 0 ? "No renders yet." : "Nothing matches."}
          </p>
          <p className="mt-3 text-sm text-muted-foreground">
            {rows.length === 0
              ? "Every render you start — finished or not — shows up here."
              : "Try a different search term or filter."}
          </p>
          {rows.length === 0 ? (
            <Link
              to="/studio"
              className="mt-8 inline-block bg-primary px-8 py-4 text-xs font-bold tracking-[0.22em] text-primary-foreground uppercase"
            >
              Open the studio →
            </Link>
          ) : (
            <button
              type="button"
              onClick={() =>
                void navigate({
                  search: { q: "", sort: "newest", status: "all" },
                  replace: true,
                })
              }
              className="mt-8 inline-block border border-border px-8 py-4 text-xs font-bold tracking-[0.22em] uppercase hover:border-foreground"
            >
              Clear search
            </button>
          )}
        </div>
      ) : (
        <div className="mt-10 space-y-px bg-border">
          {visible.map((clip) => (
            <article key={clip.id} className="bg-void p-5 md:p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-3">
                    <span
                      className={`px-2 py-1 text-[10px] tracking-[0.24em] uppercase ${statusClass(clip.status)}`}
                    >
                      {clip.status}
                    </span>
                    <span className="text-[11px] tracking-[0.2em] text-muted-foreground uppercase">
                      {new Date(clip.createdAt).toLocaleString()}
                    </span>
                    <span className="text-[11px] tracking-[0.2em] text-muted-foreground uppercase">
                      {clip.cost !== null ? `${clip.cost} credits` : "cost unknown"}
                    </span>
                  </div>
                  <p className="mt-3 text-sm font-bold uppercase">{clip.idea}</p>
                  <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                    {clip.prompt}
                  </p>
                  <p className="mt-3 text-[11px] tracking-[0.2em] text-muted-foreground uppercase">
                    {styleLabel(clip.style ?? "anime")}
                    {clip.aspect ? ` · ${clip.aspect}` : ""}
                    {clip.seconds ? ` · ${clip.seconds}s` : ""}
                    {clip.resolution ? ` · ${clip.resolution}` : ""}
                  </p>
                  {clip.status === "failed" && clip.errorMessage && (
                    <p className="mt-3 border-l-2 border-primary bg-background px-3 py-2 text-xs">
                      {clip.errorMessage}
                    </p>
                  )}
                </div>

                <div className="flex shrink-0 flex-wrap gap-2">
                  {clip.status === "completed" && clip.url && (
                    <a
                      href={clip.url}
                      download={`monolith-${clip.id}.mp4`}
                      className="inline-flex items-center gap-2 border border-border px-4 py-2.5 text-[11px] font-bold tracking-[0.2em] uppercase transition-colors hover:border-foreground"
                    >
                      <Download className="size-3.5" /> MP4
                    </a>
                  )}
                  {clip.status === "completed" && (
                    <Link
                      to="/project/$id"
                      params={{ id: clip.id }}
                      className="inline-flex items-center border border-border px-4 py-2.5 text-[11px] font-bold tracking-[0.2em] uppercase transition-colors hover:border-foreground"
                    >
                      Open
                    </Link>
                  )}
                  {clip.status === "failed" && (
                    <Link
                      to="/studio"
                      search={{ from: clip.id }}
                      className="inline-flex items-center border border-primary px-4 py-2.5 text-[11px] font-bold tracking-[0.2em] text-primary uppercase transition-colors hover:bg-primary hover:text-primary-foreground"
                    >
                      Retry
                    </Link>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </PageShell>
  );
}
