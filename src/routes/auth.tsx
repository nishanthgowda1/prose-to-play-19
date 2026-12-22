import { createFileRoute, useNavigate, useSearch, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { SiteFooter, SiteNav } from "@/components/SiteChrome";
import { ResendConfirmation } from "@/components/ResendConfirmation";
import { describeAuthError } from "@/lib/auth-messages";

export const Route = createFileRoute("/auth")({
  validateSearch: (search: Record<string, unknown>): { next?: string } =>
    typeof search["next"] === "string" ? { next: search["next"] as string } : {},
  head: () => ({
    meta: [
      { title: "Sign in — Keep your clips on every device | Monolith" },
      {
        name: "description",
        content:
          "Sign in with email or Google to store every rendered clip, favourite and setting on your account and reach them from any device.",
      },
      { property: "og:title", content: "Sign in to Monolith" },
      {
        property: "og:description",
        content: "Keep every rendered clip, favourite and setting on your account.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthPage,
});

function safeNext(next: string | undefined) {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/gallery";
}

function AuthPage() {
  const navigate = useNavigate();
  const { next } = useSearch({ from: "/auth" });
  const target = safeNext(next);

  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [canResend, setCanResend] = useState(false);

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session) void navigate({ to: target, replace: true });
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      if (session) void navigate({ to: target, replace: true });
    });
    return () => sub.subscription.unsubscribe();
  }, [navigate, target]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setCanResend(false);
    setBusy(true);
    try {
      if (mode === "signup") {
        const { data, error: err } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin },
        });
        if (err) throw err;
        if (!data.session) {
          setNotice(
            "Check your inbox and spam folder, then open only the newest confirmation email.",
          );
          setCanResend(true);
        }
      } else {
        const { error: err } = await supabase.auth.signInWithPassword({ email, password });
        if (err) throw err;
      }
    } catch (err) {
      const failure = describeAuthError(err);
      setError(failure.message);
      setCanResend(failure.canResend);
    } finally {
      setBusy(false);
    }
  };

  const google = async () => {
    setError(null);
    setBusy(true);
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: window.location.origin,
    });
    if (result.error) {
      setError("Google sign-in failed. Try again or use email.");
      setBusy(false);
      return;
    }
    if (result.redirected) return;
  };

  return (
    <div className="min-h-screen bg-void text-foreground">
      <SiteNav />

      <main className="mx-auto max-w-[1400px] px-5 pt-32 pb-24 md:px-10 md:pt-40">
        <div className="mx-auto max-w-md">
          <p className="flex items-center gap-3 text-[11px] tracking-[0.4em] text-muted-foreground uppercase">
            <span className="h-px w-10 bg-primary" /> Account
          </p>
          <h1 className="mt-6 text-[clamp(2rem,7vw,3.5rem)] leading-[0.9] font-black tracking-tighter uppercase">
            {mode === "signin" ? "Sign in" : "Create account"}
          </h1>
          <p className="mt-4 text-sm text-muted-foreground">
            Your clips, favourites and settings follow your account on every device.
          </p>

          <button
            type="button"
            onClick={google}
            disabled={busy}
            className="mt-10 w-full border border-border px-6 py-4 text-xs font-bold tracking-[0.22em] uppercase transition-colors hover:border-foreground disabled:opacity-40"
          >
            Continue with Google
          </button>

          <div className="my-8 flex items-center gap-4 text-[11px] tracking-[0.3em] text-muted-foreground uppercase">
            <span className="h-px flex-1 bg-border" /> or <span className="h-px flex-1 bg-border" />
          </div>

          <form onSubmit={submit} className="space-y-4">
            <div>
              <label
                htmlFor="email"
                className="text-[11px] tracking-[0.3em] text-muted-foreground uppercase"
              >
                Email
              </label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                className="mt-2 w-full border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"
              />
            </div>
            <div>
              <label
                htmlFor="password"
                className="text-[11px] tracking-[0.3em] text-muted-foreground uppercase"
              >
                Password
              </label>
              <input
                id="password"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={mode === "signin" ? "current-password" : "new-password"}
                className="mt-2 w-full border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"
              />
            </div>

            {error && (
              <p className="border-l-2 border-primary bg-background px-4 py-3 text-sm">{error}</p>
            )}
            {notice && (
              <p className="border-l-2 border-border bg-background px-4 py-3 text-sm text-muted-foreground">
                {notice}
              </p>
            )}
            {canResend && <ResendConfirmation email={email} />}

            <button
              type="submit"
              disabled={busy}
              className="inline-flex w-full items-center justify-center gap-2 bg-primary px-6 py-4 text-xs font-bold tracking-[0.22em] text-primary-foreground uppercase transition-transform hover:-translate-y-0.5 disabled:translate-y-0 disabled:opacity-40"
            >
              {busy && <Loader2 className="size-4 animate-spin" />}
              {mode === "signin" ? "Sign in" : "Create account"}
            </button>
          </form>

          <button
            type="button"
            onClick={() => {
              setMode(mode === "signin" ? "signup" : "signin");
              setError(null);
              setNotice(null);
              setCanResend(false);
            }}
            className="mt-6 text-xs tracking-[0.18em] text-muted-foreground uppercase hover:text-foreground"
          >
            {mode === "signin" ? "No account? Create one" : "Already have an account? Sign in"}
          </button>

          <p className="mt-10 text-xs text-muted-foreground">
            Prefer to stay anonymous?{" "}
            <Link to="/studio" className="text-foreground underline">
              Keep rendering without an account
            </Link>{" "}
            — clips stay in this browser only.
          </p>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
