import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Loader2, Plus } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useProfile } from "@/lib/profile";
import { listCloudClips } from "@/lib/cloud-clips";
import { styleLabel } from "@/lib/studio-constants";
import { PageShell, Stat } from "@/components/PageShell";
import { RequireAuth } from "@/components/RequireAuth";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — your Monolith renders and credits" },
      {
        name: "description",
        content:
          "Your Monolith control room: render credits, recent animated scenes and a direct route back into the studio.",
      },
      { property: "og:title", content: "Monolith dashboard" },
      {
        property: "og:description",
        content: "Credits, recent renders and a route into the studio.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <RequireAuth>
      <DashboardPage />
    </RequireAuth>
  ),
});

function DashboardPage() {
  const { user } = useAuth();
  const { data: profile } = useProfile(user?.id);
  const clips = useQuery({
    queryKey: ["cloud-clips", user?.id],
    enabled: Boolean(user),
    queryFn: listCloudClips,
  });

  const rows = clips.data ?? [];
  const completed = rows.filter((c) => c.status === "completed").length;
  const processing = rows.filter((c) => c.status === "processing").length;
  const name = profile?.displayName ?? user?.email?.split("@")[0] ?? "director";

  return (
    <PageShell kicker="Dashboard" title={`Welcome back, ${name}`} intro="Create something new.">
      <Link
        to="/studio"
        className="inline-flex items-center gap-3 bg-primary px-8 py-5 text-sm font-bold tracking-[0.22em] text-primary-foreground uppercase transition-transform hover:-translate-y-0.5"
      >
        <Plus className="size-4" /> New animation
      </Link>

      <div className="mt-12 grid gap-px bg-border sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Total creations" value={clips.isLoading ? "—" : rows.length} />
        <Stat label="Completed" value={clips.isLoading ? "—" : completed} />
        <Stat label="Processing" value={clips.isLoading ? "—" : processing} />
        <Stat label="Credits remaining" value={profile ? profile.credits : "—"} />
      </div>

      <section className="mt-20">
        <div className="flex items-end justify-between gap-4">
          <h2 className="text-2xl font-black tracking-tight uppercase">Recent creations</h2>
          <Link
            to="/gallery"
            className="text-xs tracking-[0.22em] text-muted-foreground uppercase hover:text-foreground"
          >
            Open vault →
          </Link>
        </div>

        {clips.isLoading ? (
          <div className="mt-10 flex items-center gap-3 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" /> Loading projects…
          </div>
        ) : clips.isError ? (
          <p className="mt-10 border-l-2 border-primary px-4 py-3 text-sm">
            We could not load your projects. Refresh the page to try again.
          </p>
        ) : rows.length === 0 ? (
          <div className="mt-10 border border-border p-10 text-center">
            <p className="text-lg font-black tracking-tight uppercase">No animations yet.</p>
            <p className="mt-3 text-sm text-muted-foreground">
              Your first scene is one sentence away.
            </p>
            <Link
              to="/studio"
              className="mt-8 inline-block bg-primary px-8 py-4 text-xs font-bold tracking-[0.22em] text-primary-foreground uppercase"
            >
              Start creating →
            </Link>
          </div>
        ) : (
          <div className="mt-10 grid gap-px bg-border sm:grid-cols-2 lg:grid-cols-3">
            {rows.slice(0, 6).map((clip) => (
              <Link
                key={clip.id}
                to="/project/$id"
                params={{ id: clip.id }}
                className="group bg-void p-5 transition-colors hover:bg-background"
              >
                <div className="aspect-video w-full overflow-hidden border border-border bg-background">
                  {clip.url ? (
                    <video
                      src={clip.url}
                      muted
                      playsInline
                      preload="metadata"
                      className="size-full object-cover"
                    />
                  ) : (
                    <div className="flex size-full items-center justify-center text-[11px] tracking-[0.3em] text-muted-foreground uppercase">
                      No preview
                    </div>
                  )}
                </div>
                <p className="mt-4 line-clamp-2 text-sm font-bold uppercase">{clip.idea}</p>
                <p className="mt-2 text-[11px] tracking-[0.2em] text-muted-foreground uppercase">
                  {styleLabel(clip.style ?? "anime")} ·{" "}
                  {new Date(clip.createdAt).toLocaleDateString()}
                </p>
                <span
                  className={`mt-3 inline-block px-2 py-1 text-[10px] tracking-[0.24em] uppercase ${
                    clip.status === "completed"
                      ? "border border-border text-muted-foreground"
                      : clip.status === "processing"
                        ? "border border-primary text-primary"
                        : "bg-primary text-primary-foreground"
                  }`}
                >
                  {clip.status}
                </span>
              </Link>
            ))}
          </div>
        )}
      </section>
    </PageShell>
  );
}
