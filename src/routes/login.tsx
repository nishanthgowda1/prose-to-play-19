import { createFileRoute, useNavigate, useSearch, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { AuthShell, Field, FormError } from "@/components/AuthShell";
import { ResendConfirmation } from "@/components/ResendConfirmation";
import { describeAuthError } from "@/lib/auth-messages";

export const Route = createFileRoute("/login")({
  validateSearch: (search: Record<string, unknown>): { next?: string } =>
    typeof search["next"] === "string" ? { next: search["next"] as string } : {},
  head: () => ({
    meta: [
      { title: "Sign in — Monolith text to animation studio" },
      {
        name: "description",
        content:
          "Sign in to Monolith to render cinematic animations from text and reach your vault from any device.",
      },
      { property: "og:title", content: "Sign in to Monolith" },
      {
        property: "og:description",
        content: "Render cinematic animations from a single sentence.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LoginPage,
});

export function safeNext(next: string | undefined, fallback = "/dashboard") {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : fallback;
}

function LoginPage() {
  const navigate = useNavigate();
  const { next } = useSearch({ from: "/login" });
  const target = safeNext(next);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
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
    setCanResend(false);
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setError("Enter a valid email address.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    setBusy(true);
    try {
      const { error: err } = await supabase.auth.signInWithPassword({ email, password });
      if (err) throw err;
    } catch (err) {
      const failure = describeAuthError(err);
      setError(failure.message);
      setCanResend(failure.canResend);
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
    }
  };

  return (
    <AuthShell
      kicker="Access"
      title="Sign in"
      intro="Your scenes, renders and vault follow your account on every device."
    >
      <form onSubmit={submit} className="mt-10 space-y-4">
        <Field
          id="email"
          label="Email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <div className="relative">
          <Field
            id="password"
            label="Password"
            type={show ? "text" : "password"}
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <button
            type="button"
            onClick={() => setShow((v) => !v)}
            aria-label={show ? "Hide password" : "Show password"}
            className="absolute right-3 bottom-3 text-muted-foreground hover:text-foreground"
          >
            {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>

        <FormError message={error} />
        {canResend && <ResendConfirmation email={email} />}

        <button
          type="submit"
          disabled={busy}
          className="inline-flex w-full items-center justify-center gap-2 bg-primary px-6 py-4 text-xs font-bold tracking-[0.22em] text-primary-foreground uppercase transition-transform hover:-translate-y-0.5 disabled:translate-y-0 disabled:opacity-40"
        >
          {busy && <Loader2 className="size-4 animate-spin" />}
          {busy ? "Signing in…" : "Sign in →"}
        </button>
      </form>

      <button
        type="button"
        onClick={google}
        disabled={busy}
        className="mt-4 w-full border border-border px-6 py-4 text-xs font-bold tracking-[0.22em] uppercase transition-colors hover:border-foreground disabled:opacity-40"
      >
        Continue with Google
      </button>

      <div className="mt-8 flex flex-col gap-2 text-xs tracking-[0.18em] text-muted-foreground uppercase">
        <Link to="/forgot-password" className="hover:text-foreground">
          Forgot password?
        </Link>
        <span>
          No account?{" "}
          <Link to="/register" className="text-foreground underline">
            Create account
          </Link>
        </span>
      </div>
    </AuthShell>
  );
}
