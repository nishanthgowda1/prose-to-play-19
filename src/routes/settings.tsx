import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { alertsEnabled, setAlertsEnabled } from "@/lib/notify";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { listCloudClips, clearCloudClips } from "@/lib/cloud-clips";
import { PageShell } from "@/components/PageShell";
import { RequireAuth } from "@/components/RequireAuth";
import { signOutEverywhere } from "@/components/SiteChrome";
import { FormError, FormNotice } from "@/components/AuthShell";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings — account, privacy and security | Monolith" },
      {
        name: "description",
        content:
          "Manage your Monolith account: motion preferences, privacy, security, signing out and deleting everything you have rendered.",
      },
      { property: "og:title", content: "Monolith settings" },
      {
        property: "og:description",
        content: "Account, appearance, privacy and security controls.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <RequireAuth>
      <SettingsPage />
    </RequireAuth>
  ),
});

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="bg-void p-8 md:p-10">
      <h2 className="text-lg font-black tracking-tight uppercase">{title}</h2>
      <div className="mt-6 space-y-4 text-sm text-muted-foreground">{children}</div>
    </section>
  );
}

function Confirm({
  open,
  title,
  body,
  confirmLabel,
  busy,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  title: string;
  body: string;
  confirmLabel: string;
  busy: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  if (!open) return null;
  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-5 backdrop-blur-sm"
    >
      <div className="w-full max-w-md border border-border bg-void p-8">
        <h3 className="text-xl font-black tracking-tight uppercase">{title}</h3>
        <p className="mt-4 text-sm text-muted-foreground">{body}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="border border-border px-6 py-3 text-xs font-bold tracking-[0.22em] uppercase"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className="inline-flex items-center gap-2 bg-primary px-6 py-3 text-xs font-bold tracking-[0.22em] text-primary-foreground uppercase disabled:opacity-40"
          >
            {busy && <Loader2 className="size-4 animate-spin" />} {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

function SettingsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const clips = useQuery({
    queryKey: ["cloud-clips", user?.id],
    enabled: Boolean(user),
    queryFn: listCloudClips,
  });

  const [reducedMotion, setReducedMotion] = useState(false);
  const [emailUpdates, setEmailUpdates] = useState(true);
  const [alerts, setAlerts] = useState(true);
  useEffect(() => setAlerts(alertsEnabled()), []);
  const [confirmWipe, setConfirmWipe] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const wipe = async () => {
    setBusy(true);
    setError(null);
    try {
      await clearCloudClips(clips.data ?? []);
      await queryClient.invalidateQueries({ queryKey: ["cloud-clips", user?.id] });
      setConfirmWipe(false);
      setNotice("Every render has been deleted from your account.");
    } catch {
      setError("We could not delete your renders. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const logout = async () => {
    await signOutEverywhere(queryClient);
    void navigate({ to: "/", replace: true });
  };

  const toggle = (value: boolean) =>
    `relative inline-flex h-6 w-11 shrink-0 border transition-colors ${
      value ? "border-primary bg-primary" : "border-border bg-background"
    }`;

  return (
    <PageShell
      kicker="Settings"
      title="Controls"
      intro="Account preferences, privacy and the destructive buttons, all in one place."
    >
      <div className="grid gap-px bg-border lg:grid-cols-2">
        <Card title="Account">
          <p>Signed in as {user?.email}.</p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              to="/profile"
              className="border border-border px-6 py-3 text-xs font-bold tracking-[0.22em] text-foreground uppercase hover:border-foreground"
            >
              Edit profile
            </Link>
            <Link
              to="/subscription"
              className="border border-border px-6 py-3 text-xs font-bold tracking-[0.22em] text-foreground uppercase hover:border-foreground"
            >
              Credits
            </Link>
          </div>
        </Card>

        <Card title="Appearance">
          <p>Monolith ships one theme: black, bone and red. Motion can be dialled down.</p>
          <label className="flex items-center justify-between gap-4 pt-2 text-foreground">
            <span className="text-xs tracking-[0.2em] uppercase">Reduce interface motion</span>
            <button
              type="button"
              role="switch"
              aria-checked={reducedMotion}
              onClick={() => {
                const next = !reducedMotion;
                setReducedMotion(next);
                document.documentElement.dataset["reducedMotion"] = next ? "true" : "false";
              }}
              className={toggle(reducedMotion)}
            >
              <span
                className={`absolute top-0.5 size-4 bg-foreground transition-all ${
                  reducedMotion ? "left-6" : "left-0.5"
                }`}
              />
            </button>
          </label>
        </Card>

        <Card title="Notifications">
          <label className="flex items-center justify-between gap-4 text-foreground">
            <span className="text-xs tracking-[0.2em] uppercase">
              Alert me when a render finishes
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={alerts}
              onClick={() => void setAlertsEnabled(!alerts).then(setAlerts)}
              className={toggle(alerts)}
            >
              <span
                className={`absolute top-0.5 size-4 bg-foreground transition-all ${
                  alerts ? "left-6" : "left-0.5"
                }`}
              />
            </button>
          </label>
          <p className="text-xs">
            Plays a sound and shows a device notification while Monolith is open in a tab.
          </p>
          <label className="flex items-center justify-between gap-4 text-foreground">
            <span className="text-xs tracking-[0.2em] uppercase">Product email updates</span>
            <button
              type="button"
              role="switch"
              aria-checked={emailUpdates}
              onClick={() => setEmailUpdates((v) => !v)}
              className={toggle(emailUpdates)}
            >
              <span
                className={`absolute top-0.5 size-4 bg-foreground transition-all ${
                  emailUpdates ? "left-6" : "left-0.5"
                }`}
              />
            </button>
          </label>
          <p className="text-xs">
            Render results are shown in the studio and vault; we do not email finished clips.
          </p>
        </Card>

        <Card title="Privacy">
          <p>
            Your renders live in a private bucket keyed to your user id and are served through
            short-lived signed links. No other account can read them.
          </p>
          <p className="text-xs">Prompts are sent to the render engine to generate your clip.</p>
        </Card>

        <Card title="Security">
          <p>Change your password from your profile, or sign out of this browser.</p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              to="/profile"
              className="border border-border px-6 py-3 text-xs font-bold tracking-[0.22em] text-foreground uppercase hover:border-foreground"
            >
              Change password
            </Link>
            <button
              type="button"
              onClick={logout}
              className="border border-border px-6 py-3 text-xs font-bold tracking-[0.22em] text-foreground uppercase hover:border-foreground"
            >
              Log out
            </button>
          </div>
        </Card>

        <Card title="Danger zone">
          <p>
            Deleting your renders removes every clip and its file permanently. This cannot be
            undone.
          </p>
          <FormError message={error} />
          <FormNotice message={notice} />
          <button
            type="button"
            onClick={() => setConfirmWipe(true)}
            className="bg-primary px-6 py-3 text-xs font-bold tracking-[0.22em] text-primary-foreground uppercase"
          >
            Delete all my renders
          </button>
          <p className="text-xs">
            To close the account itself, email support@monolith.studio from your registered address
            and we will remove it within 30 days.
          </p>
        </Card>
      </div>

      <Confirm
        open={confirmWipe}
        title="Delete everything?"
        body={`This permanently deletes ${clips.data?.length ?? 0} render(s) and their video files.`}
        confirmLabel="Delete permanently"
        busy={busy}
        onCancel={() => setConfirmWipe(false)}
        onConfirm={wipe}
      />
    </PageShell>
  );
}
