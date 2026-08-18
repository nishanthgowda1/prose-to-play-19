import { createFileRoute, Link } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth";
import { useProfile } from "@/lib/profile";
import { PageShell } from "@/components/PageShell";
import { RequireAuth } from "@/components/RequireAuth";

export const Route = createFileRoute("/subscription")({
  head: () => ({
    meta: [
      { title: "Subscription and credits — Monolith" },
      {
        name: "description",
        content:
          "Check your remaining Monolith render credits and see the plans that will be available when billing opens.",
      },
      { property: "og:title", content: "Monolith subscription and credits" },
      { property: "og:description", content: "Check your remaining render credits and plans." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <RequireAuth>
      <SubscriptionPage />
    </RequireAuth>
  ),
});

function SubscriptionPage() {
  const { user } = useAuth();
  const { data: profile, isLoading } = useProfile(user?.id);

  return (
    <PageShell
      kicker="Billing"
      title="Credits"
      intro="Monolith is in open preview. Everyone runs on the free credit grant while paid billing is being finished."
    >
      <div className="grid gap-px bg-border md:grid-cols-2">
        <div className="bg-void p-8 md:p-10">
          <p className="text-[11px] tracking-[0.3em] text-muted-foreground uppercase">
            Credits remaining
          </p>
          <p className="mt-4 text-6xl font-black tracking-tighter">
            {isLoading ? "—" : (profile?.credits ?? 0)}
          </p>
          <p className="mt-4 text-sm text-muted-foreground">
            Credits are spent when a render is submitted. A 4 second 720p clip costs 10 credits.
          </p>
        </div>

        <div className="bg-void p-8 md:p-10">
          <p className="text-[11px] tracking-[0.3em] text-muted-foreground uppercase">Plan</p>
          <p className="mt-4 text-3xl font-black tracking-tighter uppercase">Free preview</p>
          <p className="mt-4 text-sm text-muted-foreground">
            Paid plans and top-ups are not connected to a payment provider yet. When they are, they
            will appear here — no card details are collected today.
          </p>
          <div className="mt-8 flex flex-wrap gap-4">
            <Link
              to="/pricing"
              className="border border-border px-6 py-4 text-xs font-bold tracking-[0.22em] uppercase hover:border-foreground"
            >
              See plans
            </Link>
            <Link
              to="/contact"
              className="bg-primary px-6 py-4 text-xs font-bold tracking-[0.22em] text-primary-foreground uppercase"
            >
              Request more credits →
            </Link>
          </div>
        </div>
      </div>
    </PageShell>
  );
}
