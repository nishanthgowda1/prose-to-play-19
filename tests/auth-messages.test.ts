import { expect, test } from "bun:test";
import { describeAuthError, readAuthLinkOutcome } from "../src/lib/auth-messages";

test("an unconfirmed email is explained and offers a new confirmation email", () => {
  const result = describeAuthError({ code: "email_not_confirmed", message: "Email not confirmed" });
  expect(result.message).toBe("Confirm your email first. Check your inbox and spam folder.");
  expect(result.canResend).toBe(true);
});

test("a too-common password gets a plain explanation", () => {
  const result = describeAuthError({
    message: "Password is known to be weak and easy to guess, please choose a different one.",
  });
  expect(result.message).toBe("This password is too common. Use a longer, less predictable one.");
  expect(result.canResend).toBe(false);
});

test("asking again too quickly tells the visitor to wait a minute", () => {
  const result = describeAuthError({
    code: "over_email_send_rate_limit",
    message: "For security purposes, you can only request this after 34 seconds.",
  });
  expect(result.message).toBe("Please wait a minute before trying again.");
});

test("a wrong password never offers a confirmation email", () => {
  expect(describeAuthError({ code: "invalid_credentials" }).canResend).toBe(false);
});

test("an expired or already used email link is reported as expired", () => {
  const hash =
    "#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired";
  expect(readAuthLinkOutcome(hash)).toBe("expired");
});

test("a working confirmation link is reported as confirmed", () => {
  expect(readAuthLinkOutcome("#access_token=abc&refresh_token=def&type=signup")).toBe("confirmed");
});

test("ordinary page links and password recovery links show no notice", () => {
  expect(readAuthLinkOutcome("#features")).toBe(null);
  expect(readAuthLinkOutcome("")).toBe(null);
  expect(readAuthLinkOutcome("#access_token=abc&type=recovery")).toBe(null);
});
