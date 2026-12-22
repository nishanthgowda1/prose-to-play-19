# Fix sign-in after email confirmation

## What I found

- Two accounts were created today with email and password: `nishanth.1bc23ai013@vtu.ac.in` and `nightalpha2005@gmail.com`. Neither is confirmed in the account records, so password sign-in is refused with "Email not confirmed".
- The confirmation link that was opened at 07:16 was rejected as invalid or expired. A second confirmation email had been requested 18 seconds earlier, which cancels the link in any older email.
- After a rejected link, the website simply opens the home page and shows nothing about the failure. That is why it looked like confirmation worked.
- There is no way on the website to ask for a new confirmation email. Trying "Create account" again was blocked, first by a 60-second wait and then by "password is too easy to guess".
- Google sign-in is working normally for other accounts.

## What you can do right now

For `nightalpha2005@gmail.com`: use Continue with Google and pick that account. Google accounts need no confirmation email.
Or open only the newest Monolith email (sent 07:24 UTC / 12:54 IST) and click its link once.

## Changes to the website

1. Show a clear message when a confirmation link fails
   - When someone lands on the site from an expired or already-used link, show "This confirmation link has expired or was already used" with a button to send a new one, instead of silently opening the home page.
   - When a link succeeds, show "Email confirmed, you are signed in".

2. Add "Resend confirmation email"
   - On the sign-in pages, when sign-in fails with "Email not confirmed", show a Resend confirmation email button for the address typed in.
   - After sending, show "Sent. Open only the newest email" and disable the button for 60 seconds, matching the wait the backend enforces.

3. Clearer messages in place of raw errors
   - Email not confirmed: "Confirm your email first. Check inbox and spam."
   - Weak password: "This password is too common. Use a longer, less predictable one."
   - Too many requests: "Please wait a minute before trying again."
   - Creating an account with an address that already exists but is unconfirmed: offer Resend instead of a second sign-up.

4. Check
   - Create a test account in the browser, confirm the unconfirmed message and Resend button appear, open an old link and confirm the expired message appears, then confirm with the newest link and sign in.

## Technical details

- Files: `src/routes/auth.tsx`, `src/routes/login.tsx`, `src/routes/register.tsx`, and a small shared helper `src/lib/auth-messages.ts` that maps error codes (`email_not_confirmed`, `weak_password`, `over_email_send_rate_limit`, `otp_expired`) to messages, with a unit test.
- Failed links return to the site with `#error=access_denied&error_code=otp_expired`; read this once in `src/routes/__root.tsx` on load, show the message, and clear the hash.
- Resend uses `supabase.auth.resend({ type: "signup", email, options: { emailRedirectTo: window.location.origin } })`.
- No database or sign-in setting changes. Email confirmation stays on.

## Optional ideas

- Turn off email confirmation so new accounts can sign in immediately. Simpler for a demo, but anyone could register with an email address they do not own. Only if you ask for it.
- After these changes, publish so the live site gets them.
