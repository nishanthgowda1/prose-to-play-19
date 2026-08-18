import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useProfile, updateDisplayName, useInvalidateProfile, FREE_CREDITS } from "@/lib/profile";
import { listCloudClips } from "@/lib/cloud-clips";
import { supabase } from "@/integrations/supabase/client";
import { PageShell, Stat } from "@/components/PageShell";
import { RequireAuth } from "@/components/RequireAuth";
import { Field, FormError, FormNotice } from "@/components/AuthShell";

export const Route = createFileRoute("/profile")({
  head: () => ({
    meta: [
      { title: "Profile — your Monolith account" },
      {
        name: "description",
        content:
          "Review your Monolith account: display name, email, join date, renders created and credits used.",
      },
      { property: "og:title", content: "Your Monolith profile" },
      { property: "og:description", content: "Account details, render history and credit usage." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <RequireAuth>
      <ProfilePage />
    </RequireAuth>
  ),
});

function ProfilePage() {
  const { user } = useAuth();
  const { data: profile, isLoading } = useProfile(user?.id);
  const invalidate = useInvalidateProfile();
  const clips = useQuery({
    queryKey: ["cloud-clips", user?.id],
    enabled: Boolean(user),
    queryFn: listCloudClips,
  });

  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pwBusy, setPwBusy] = useState(false);
  const [password, setPassword] = useState("");

  useEffect(() => {
    if (profile?.displayName) setName(profile.displayName);
  }, [profile?.displayName]);

  const saveName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setError(null);
    setNotice(null);
    if (name.trim().length < 2) return setError("Name must be at least 2 characters.");
    setBusy(true);
    try {
      await updateDisplayName(user.id, name.trim());
      await invalidate(user.id);
      setNotice("Profile updated.");
    } catch {
      setError("Could not save your profile. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    if (password.length < 6) return setError("Password must be at least 6 characters.");
    setPwBusy(true);
    const { error: err } = await supabase.auth.updateUser({ password });
    setPwBusy(false);
    if (err) {
      setError(err.message);
      return;
    }
    setPassword("");
    setNotice("Password changed.");
  };

  const total = clips.data?.length ?? 0;
  const completed = clips.data?.filter((c) => c.status === "completed").length ?? 0;
  const used = profile ? Math.max(0, FREE_CREDITS - profile.credits) : 0;

  return (
    <PageShell kicker="Profile" title="Your account" intro={user?.email ?? ""}>
      <div className="grid gap-px bg-border sm:grid-cols-3">
        <Stat label="Animations created" value={clips.isLoading ? "—" : total} />
        <Stat label="Completed renders" value={clips.isLoading ? "—" : completed} />
        <Stat label="Credits used" value={isLoading ? "—" : used} />
      </div>

      <div className="mt-16 grid gap-px bg-border lg:grid-cols-2">
        <div className="bg-void p-8 md:p-10">
          <div className="flex items-center gap-4">
            <span className="flex size-14 items-center justify-center border border-border text-xl font-black uppercase">
              {(profile?.displayName ?? user?.email ?? "M").slice(0, 1)}
            </span>
            <div>
              <p className="text-sm font-bold uppercase">{profile?.displayName ?? "No name set"}</p>
              <p className="text-xs text-muted-foreground">{user?.email}</p>
            </div>
          </div>
          <p className="mt-8 text-[11px] tracking-[0.3em] text-muted-foreground uppercase">
            Account created
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            {profile ? new Date(profile.createdAt).toLocaleDateString() : "—"}
          </p>

          <form onSubmit={saveName} className="mt-10 space-y-4">
            <Field
              id="display-name"
              label="Display name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-2 border border-border px-6 py-4 text-xs font-bold tracking-[0.22em] uppercase hover:border-foreground disabled:opacity-40"
            >
              {busy && <Loader2 className="size-4 animate-spin" />} Edit profile
            </button>
          </form>
        </div>

        <div className="bg-void p-8 md:p-10">
          <h2 className="text-lg font-black tracking-tight uppercase">Change password</h2>
          <form onSubmit={changePassword} className="mt-6 space-y-4">
            <Field
              id="new-password"
              label="New password"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button
              type="submit"
              disabled={pwBusy}
              className="inline-flex items-center gap-2 bg-primary px-6 py-4 text-xs font-bold tracking-[0.22em] text-primary-foreground uppercase disabled:opacity-40"
            >
              {pwBusy && <Loader2 className="size-4 animate-spin" />} Change password
            </button>
          </form>

          <div className="mt-8">
            <FormError message={error} />
            <FormNotice message={notice} />
          </div>

          <Link
            to="/settings"
            className="mt-10 inline-block text-xs tracking-[0.22em] text-muted-foreground uppercase hover:text-foreground"
          >
            Account settings →
          </Link>
        </div>
      </div>
    </PageShell>
  );
}
