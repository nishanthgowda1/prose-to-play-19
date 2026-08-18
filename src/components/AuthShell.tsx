import type { ReactNode } from "react";
import { SiteFooter, SiteNav } from "@/components/SiteChrome";

export function AuthShell({
  kicker,
  title,
  intro,
  children,
}: {
  kicker: string;
  title: string;
  intro: string;
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen bg-void text-foreground">
      <SiteNav />
      <main className="mx-auto max-w-[1400px] px-5 pt-32 pb-24 md:px-10 md:pt-40">
        <div className="mx-auto max-w-md border border-border bg-background/40 p-6 md:p-10">
          <p className="flex items-center gap-3 text-[11px] tracking-[0.4em] text-muted-foreground uppercase">
            <span className="h-px w-10 bg-primary" /> {kicker}
          </p>
          <h1 className="mt-6 text-[clamp(2rem,7vw,3.25rem)] leading-[0.9] font-black tracking-tighter uppercase">
            {title}
          </h1>
          <p className="mt-4 text-sm text-muted-foreground">{intro}</p>
          {children}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

export function Field({
  id,
  label,
  ...props
}: { id: string; label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <label htmlFor={id} className="text-[11px] tracking-[0.3em] text-muted-foreground uppercase">
        {label}
      </label>
      <input
        id={id}
        {...props}
        className="mt-2 w-full border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"
      />
    </div>
  );
}

export function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="border-l-2 border-primary bg-background px-4 py-3 text-sm">
      {message}
    </p>
  );
}

export function FormNotice({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p className="border-l-2 border-border bg-background px-4 py-3 text-sm text-muted-foreground">
      {message}
    </p>
  );
}
