import type { ReactNode } from "react";
import { SiteFooter, SiteNav } from "@/components/SiteChrome";

export function PageShell({
  kicker,
  title,
  intro,
  children,
}: {
  kicker: string;
  title: string;
  intro?: string;
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen bg-void text-foreground">
      <SiteNav />
      <main className="mx-auto max-w-[1400px] px-5 pt-32 pb-24 md:px-10 md:pt-40">
        <header className="max-w-3xl">
          <p className="flex items-center gap-3 text-[11px] tracking-[0.4em] text-muted-foreground uppercase">
            <span className="h-px w-10 bg-primary" /> {kicker}
          </p>
          <h1 className="mt-6 text-[clamp(2.25rem,8vw,5rem)] leading-[0.85] font-black tracking-tighter uppercase">
            {title}
          </h1>
          {intro && <p className="mt-6 text-sm leading-relaxed text-muted-foreground">{intro}</p>}
        </header>
        <div className="mt-16">{children}</div>
      </main>
      <SiteFooter />
    </div>
  );
}

export function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <p className="text-[11px] tracking-[0.3em] text-muted-foreground uppercase">{children}</p>
  );
}

export function Stat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="border border-border p-6">
      <p className="text-[11px] tracking-[0.3em] text-muted-foreground uppercase">{label}</p>
      <p className="mt-3 text-4xl font-black tracking-tighter">{value}</p>
    </div>
  );
}
