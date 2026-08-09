import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";


const LINKS = [
  { to: "/", label: "Index" },
  { to: "/studio", label: "Studio" },
  { to: "/features", label: "Features" },
  { to: "/how-it-works", label: "Process" },
  { to: "/gallery", label: "Vault" },
  { to: "/faq", label: "FAQ" },
  { to: "/manifesto", label: "Manifesto" },
] as const;


export function SiteNav() {
  const [open, setOpen] = useState(false);
  const [solid, setSolid] = useState(false);
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const signOut = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    setOpen(false);
    void navigate({ to: "/auth", replace: true });
  };


  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 border-b transition-colors duration-300 ${
        solid ? "border-border bg-void/85 backdrop-blur-md" : "border-transparent"
      }`}
    >
      <nav className="mx-auto flex max-w-[1400px] items-center justify-between px-5 py-4 md:px-10">
        <Link to="/" className="group flex items-center gap-3">
          <span className="size-3 bg-primary transition-transform duration-300 group-hover:rotate-45" />
          <span className="text-sm font-bold tracking-[0.32em] uppercase">Monolith</span>
        </Link>

        <ul className="hidden items-center gap-8 md:flex">
          {LINKS.map((l) => (
            <li key={l.to}>
              <Link
                to={l.to}
                className="text-xs tracking-[0.22em] text-muted-foreground uppercase transition-colors hover:text-foreground"
                activeProps={{ className: "text-foreground" }}
                activeOptions={{ exact: l.to === "/" }}
              >
                {l.label}
              </Link>
            </li>
          ))}
          <li>
            <Link
              to="/studio"
              className="border border-primary bg-primary px-4 py-2 text-xs font-bold tracking-[0.22em] text-primary-foreground uppercase transition-colors hover:bg-transparent hover:text-primary"
            >
              Generate
            </Link>
          </li>
          <li>
            {user ? (
              <button
                type="button"
                onClick={signOut}
                title={user.email ?? undefined}
                className="text-xs tracking-[0.22em] text-muted-foreground uppercase transition-colors hover:text-foreground"
              >
                Sign out
              </button>
            ) : (
              <Link
                to="/auth"
                className="text-xs tracking-[0.22em] text-muted-foreground uppercase transition-colors hover:text-foreground"
              >
                Sign in
              </Link>
            )}
          </li>
        </ul>


        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="md:hidden"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
        >
          {open ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </nav>

      {open && (
        <ul className="border-t border-border bg-void px-5 pb-6 md:hidden">
          {LINKS.map((l) => (
            <li key={l.to} className="border-b border-border/60">
              <Link
                to={l.to}
                onClick={() => setOpen(false)}
                className="block py-4 text-sm tracking-[0.22em] uppercase"
              >
                {l.label}
              </Link>
            </li>
          ))}
          <li className="border-b border-border/60">
            {user ? (
              <button
                type="button"
                onClick={signOut}
                className="block w-full py-4 text-left text-sm tracking-[0.22em] uppercase"
              >
                Sign out
              </button>
            ) : (
              <Link
                to="/auth"
                onClick={() => setOpen(false)}
                className="block py-4 text-sm tracking-[0.22em] uppercase"
              >
                Sign in
              </Link>
            )}
          </li>
        </ul>

      )}
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-void">
      <div className="mx-auto flex max-w-[1400px] flex-col gap-6 px-5 py-10 md:flex-row md:items-center md:justify-between md:px-10">
        <div className="flex items-center gap-3">
          <span className="size-3 bg-primary" />
          <span className="text-xs tracking-[0.32em] uppercase">Monolith</span>
        </div>
        <p className="max-w-md text-xs leading-relaxed text-muted-foreground">
          Text becomes motion. Clips are generated on demand and kept only in your own browser —
          no account, nothing uploaded anywhere.
        </p>
        <div className="flex flex-wrap gap-6 text-xs tracking-[0.22em] text-muted-foreground uppercase">
          <Link to="/studio" className="hover:text-foreground">
            Studio
          </Link>
          <Link to="/features" className="hover:text-foreground">
            Features
          </Link>
          <Link to="/how-it-works" className="hover:text-foreground">
            Process
          </Link>
          <Link to="/gallery" className="hover:text-foreground">
            Vault
          </Link>
          <Link to="/faq" className="hover:text-foreground">
            FAQ
          </Link>
          <Link to="/manifesto" className="hover:text-foreground">
            Manifesto
          </Link>
        </div>
      </div>
    </footer>
  );
}

