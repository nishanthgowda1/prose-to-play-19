import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { readAuthLinkOutcome, type AuthLinkOutcome } from "@/lib/auth-messages";
import { ResendConfirmation } from "@/components/ResendConfirmation";

/** Tells a visitor arriving from an email link whether that link worked. */
export function AuthLinkNotice() {
  const [outcome, setOutcome] = useState<AuthLinkOutcome>(null);
  const [email, setEmail] = useState("");

  useEffect(() => {
    const found = readAuthLinkOutcome(window.location.hash, window.location.search);
    if (!found) return;
    setOutcome(found);
    if (found === "expired") {
      // Drop the failure details from the address so a refresh starts clean.
      window.history.replaceState(null, "", window.location.pathname);
    }
  }, []);

  if (!outcome) return null;

  return (
    <div
      role="alert"
      className="fixed inset-x-3 top-3 z-[100] mx-auto max-w-md border border-border border-l-2 border-l-primary bg-background p-5 text-foreground shadow-lg"
    >
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <p className="min-w-0 text-sm font-bold">
          {outcome === "expired"
            ? "This confirmation link has expired or was already used."
            : "Email confirmed, you are signed in."}
        </p>
        <button
          type="button"
          onClick={() => setOutcome(null)}
          aria-label="Dismiss"
          className="shrink-0 text-muted-foreground hover:text-foreground"
        >
          <X className="size-4" />
        </button>
      </div>
      {outcome === "expired" && (
        <div className="mt-3 space-y-3">
          <p className="text-sm text-muted-foreground">
            Your account is not confirmed yet. Enter your email to get a new link, then open only
            the newest email.
          </p>
          <div>
            <label
              htmlFor="auth-link-email"
              className="text-[11px] tracking-[0.3em] text-muted-foreground uppercase"
            >
              Account email
            </label>
            <input
              id="auth-link-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-2 w-full border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"
            />
          </div>
          <ResendConfirmation email={email} />
        </div>
      )}
    </div>
  );
}
