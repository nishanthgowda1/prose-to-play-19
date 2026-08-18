import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { AuthShell, Field, FormError, FormNotice } from "@/components/AuthShell";

export const Route = createFileRoute("/forgot-password")({
  head: () => ({
    meta: [
      { title: "Reset your password — Monolith" },
      {
        name: "description",
        content:
          "Request a password reset link for your Monolith animation studio account and get back to rendering scenes.",
      },
      { property: "og:title", content: "Reset your Monolith password" },
      { property: "og:description", content: "Request a secure password reset link by email." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ForgotPasswordPage,
});

function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setError("Enter a valid email address.");
      return;
    }
    setBusy(true);
    const { error: err } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/settings`,
    });
    setBusy(false);
    if (err) {
      setError("We could not send the reset link right now. Please try again shortly.");
      return;
    }
    setNotice("If that address has an account, a reset link is on its way.");
  };

  return (
    <AuthShell
      kicker="Recovery"
      title="Forgot password"
      intro="We will email you a secure link to set a new password."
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
        <FormError message={error} />
        <FormNotice message={notice} />
        <button
          type="submit"
          disabled={busy}
          className="inline-flex w-full items-center justify-center gap-2 bg-primary px-6 py-4 text-xs font-bold tracking-[0.22em] text-primary-foreground uppercase transition-transform hover:-translate-y-0.5 disabled:translate-y-0 disabled:opacity-40"
        >
          {busy && <Loader2 className="size-4 animate-spin" />}
          {busy ? "Sending…" : "Send reset link →"}
        </button>
      </form>

      <p className="mt-8 text-xs tracking-[0.18em] text-muted-foreground uppercase">
        <Link to="/login" search={{ next: undefined }} className="hover:text-foreground">
          Back to sign in
        </Link>
      </p>
    </AuthShell>
  );
}
