/** Plain-language messages for sign-in, sign-up and email-link failures. */

export type AuthFailure = {
  message: string;
  /** True when sending a fresh confirmation email is the way forward. */
  canResend: boolean;
};

type AuthErrorLike = { code?: unknown; message?: unknown; status?: unknown };

export const RESEND_COOLDOWN_SECONDS = 60;

export function describeAuthError(error: unknown): AuthFailure {
  const e = (error ?? {}) as AuthErrorLike;
  const code = typeof e.code === "string" ? e.code : "";
  const message = typeof e.message === "string" ? e.message : "";

  if (code === "email_not_confirmed" || /email not confirmed/i.test(message)) {
    return {
      message: "Confirm your email first. Check your inbox and spam folder.",
      canResend: true,
    };
  }
  if (code === "weak_password" || /weak and easy to guess|weak password/i.test(message)) {
    return {
      message: "This password is too common. Use a longer, less predictable one.",
      canResend: false,
    };
  }
  if (
    code === "over_email_send_rate_limit" ||
    code === "over_request_rate_limit" ||
    e.status === 429 ||
    /you can only request this after/i.test(message)
  ) {
    return { message: "Please wait a minute before trying again.", canResend: false };
  }
  if (code === "invalid_credentials" || /invalid login/i.test(message)) {
    return {
      message: "That email and password combination is not recognised.",
      canResend: false,
    };
  }
  if (code === "user_already_exists" || /already registered|already exists/i.test(message)) {
    return {
      message: "An account with that email already exists. Try signing in.",
      canResend: false,
    };
  }
  return { message: message || "Something went wrong. Please try again.", canResend: false };
}

export type AuthLinkOutcome = "expired" | "confirmed" | null;

/** Reads what an email link reported when it sent the visitor back to the site. */
export function readAuthLinkOutcome(hash: string, search = ""): AuthLinkOutcome {
  const params = new URLSearchParams(hash.replace(/^#/, ""));
  const query = new URLSearchParams(search.replace(/^\?/, ""));
  const errorCode = params.get("error_code") ?? query.get("error_code");
  const error = params.get("error") ?? query.get("error");
  if (errorCode === "otp_expired" || (error === "access_denied" && errorCode !== null)) {
    return "expired";
  }
  if (params.get("access_token") && params.get("type") === "signup") return "confirmed";
  return null;
}
