import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { AuthShell, Field, FormError, FormNotice } from "@/components/AuthShell";
import { ResendConfirmation } from "@/components/ResendConfirmation";
import { describeAuthError } from "@/lib/auth-messages";

export const Route = createFileRoute("/register")({
  head: () => ({
    meta: [
      { title: "Create your Monolith account — free render credits" },
      {
        name: "description",
        content:
          "Create a Monolith account to turn sentences into cinematic animated scenes. New accounts start with 100 free render credits.",
      },
      { property: "og:title", content: "Create your Monolith account" },
      { property: "og:description", content: "Start with 100 free render credits." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: RegisterPage,
});

function RegisterPage() {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [agree, setAgree] = useState(false);
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [canResend, setCanResend] = useState(false);

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      if (session) void navigate({ to: "/dashboard", replace: true });
    });
    return () => sub.subscription.unsubscribe();
  }, [navigate]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setCanResend(false);
    if (name.trim().length < 2) return setError("Enter your full name.");
    if (!/^\S+@\S+\.\S+$/.test(email)) return setError("Enter a valid email address.");
    if (password.length < 6) return setError("Password must be at least 6 characters.");
    if (password !== confirm) return setError("Passwords do not match.");
    if (!agree) return setError("You must accept the terms to continue.");

    setBusy(true);
    try {
      const { data, error: err } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: window.location.origin,
          data: { display_name: name.trim() },
        },
      });
      if (err) throw err;
      if (!data.session) {
        setNotice(
          "Check your inbox and spam folder, then open only the newest confirmation email.",
        );
        setCanResend(true);
      }
    } catch (err) {
      setError(describeAuthError(err).message);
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
      setError("Google sign-up failed. Try again or use email.");
      setBusy(false);
    }
  };

  return (
    <AuthShell
      kicker="New account"
      title="Create your Monolith account"
      intro="Every new account starts with 100 render credits — enough for ten short scenes."
    >
      <form onSubmit={submit} className="mt-10 space-y-4">
        <Field
          id="name"
          label="Full name"
          required
          autoComplete="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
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
            autoComplete="new-password"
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
        <Field
          id="confirm"
          label="Confirm password"
          type={show ? "text" : "password"}
          required
          autoComplete="new-password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
        />

        <label className="flex items-start gap-3 text-xs text-muted-foreground">
          <input
            type="checkbox"
            checked={agree}
            onChange={(e) => setAgree(e.target.checked)}
            className="mt-0.5 size-4 accent-[oklch(0.55_0.22_27)]"
          />
          <span>I agree to the Terms of Service and Privacy Policy.</span>
        </label>

        <FormError message={error} />
        <FormNotice message={notice} />
        {canResend && <ResendConfirmation email={email} />}

        <button
          type="submit"
          disabled={busy}
          className="inline-flex w-full items-center justify-center gap-2 bg-primary px-6 py-4 text-xs font-bold tracking-[0.22em] text-primary-foreground uppercase transition-transform hover:-translate-y-0.5 disabled:translate-y-0 disabled:opacity-40"
        >
          {busy && <Loader2 className="size-4 animate-spin" />}
          {busy ? "Creating account…" : "Create account →"}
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

      <p className="mt-8 text-xs tracking-[0.18em] text-muted-foreground uppercase">
        Already have an account?{" "}
        <Link to="/login" className="text-foreground underline">
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}
