import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { PageShell } from "@/components/PageShell";
import { Field, FormError, FormNotice } from "@/components/AuthShell";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact Monolith — support for the animation studio" },
      {
        name: "description",
        content:
          "Questions about renders, credits or your vault? Send the Monolith team a message and we will get back to you by email.",
      },
      { property: "og:title", content: "Contact Monolith" },
      { property: "og:description", content: "Questions about renders, credits or your vault?" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ContactPage,
});

function ContactPage() {
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState<string | null>(null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!/^\S+@\S+\.\S+$/.test(email)) return setError("Enter a valid email address.");
    if (message.trim().length < 10) return setError("Tell us a little more (10 characters min).");

    const href = `mailto:support@monolith.studio?subject=${encodeURIComponent(
      subject || "Monolith support",
    )}&body=${encodeURIComponent(`${message}\n\n— ${email}`)}`;
    window.location.href = href;
    setSent("Your mail client is opening with the message ready to send.");
  };

  return (
    <PageShell
      kicker="Contact"
      title="Talk to the studio"
      intro="Render failures, credit questions, feature requests or press — this reaches the same small team."
    >
      <div className="grid gap-px bg-border lg:grid-cols-3">
        <div className="bg-void p-8 md:p-10">
          <h2 className="text-lg font-black tracking-tight uppercase">Direct</h2>
          <p className="mt-4 text-sm text-muted-foreground">support@monolith.studio</p>
          <p className="mt-8 text-[11px] tracking-[0.3em] text-muted-foreground uppercase">
            Response time
          </p>
          <p className="mt-2 text-sm text-muted-foreground">Usually within two working days.</p>
        </div>

        <form onSubmit={submit} className="space-y-4 bg-void p-8 md:p-10 lg:col-span-2">
          <Field
            id="email"
            label="Your email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <Field
            id="subject"
            label="Subject"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
          />
          <div>
            <label
              htmlFor="message"
              className="text-[11px] tracking-[0.3em] text-muted-foreground uppercase"
            >
              Message
            </label>
            <textarea
              id="message"
              rows={6}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="mt-2 w-full resize-y border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"
            />
          </div>

          <FormError message={error} />
          <FormNotice message={sent} />

          <button
            type="submit"
            className="bg-primary px-8 py-4 text-xs font-bold tracking-[0.22em] text-primary-foreground uppercase transition-transform hover:-translate-y-0.5"
          >
            Send message →
          </button>
        </form>
      </div>
    </PageShell>
  );
}
