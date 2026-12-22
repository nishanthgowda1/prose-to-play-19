import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { describeAuthError, RESEND_COOLDOWN_SECONDS } from "@/lib/auth-messages";

/** Sends a fresh account confirmation email, with the wait the backend enforces. */
export function ResendConfirmation({ email }: { email: string }) {
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(0);
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    if (wait <= 0) return;
    const timer = window.setTimeout(() => setWait((s) => s - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [wait]);

  const send = async () => {
    const address = email.trim();
    if (!/^\S+@\S+\.\S+$/.test(address)) {
      setStatus("Enter your email address above first.");
      return;
    }
    setBusy(true);
    setStatus(null);
    const { error } = await supabase.auth.resend({
      type: "signup",
      email: address,
      options: { emailRedirectTo: window.location.origin },
    });
    setBusy(false);
    if (error) {
      setStatus(describeAuthError(error).message);
      return;
    }
    setStatus("Sent. Open only the newest email.");
    setWait(RESEND_COOLDOWN_SECONDS);
  };

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={send}
        disabled={busy || wait > 0}
        className="inline-flex w-full items-center justify-center gap-2 border border-border px-6 py-3 text-xs font-bold tracking-[0.22em] uppercase transition-colors hover:border-foreground disabled:opacity-40"
      >
        {busy && <Loader2 className="size-4 animate-spin" />}
        {wait > 0 ? `Resend available in ${wait}s` : "Resend confirmation email"}
      </button>
      {status && (
        <p role="status" className="text-sm text-muted-foreground">
          {status}
        </p>
      )}
    </div>
  );
}
