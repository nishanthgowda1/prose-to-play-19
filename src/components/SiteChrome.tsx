import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { InstallApp } from "@/components/InstallApp";

const PUBLIC_LINKS = [
  { to: "/", label: "Home" },
  { to: "/studio", label: "Studio" },
  { to: "/storyboard", label: "Storyboard" },
  { to: "/gallery", label: "Vault" },
  { to: "/features", label: "Features" },
  { to: "/pricing", label: "Pricing" },
] as const;

const MORE_LINKS = [
  { to: "/how-it-works", label: "Process" },
  { to: "/about", label: "About" },
  { to: "/faq", label: "FAQ" },
  { to: "/contact", label: "Contact" },
] as const;

const AUTHED_LINKS = [
  { to: "/dashboard", label: "Dashboard" },
  { to: "/studio", label: "Studio" },
  { to: "/storyboard", label: "Storyboard" },
  { to: "/gallery", label: "Vault" },
  { to: "/history", label: "History" },
  { to: "/settings", label: "Settings" },
] as const;

export async function signOutEverywhere(
  queryClient: ReturnType<typeof useQueryClient>,
): Promise<void> {
  await queryClient.cancelQueries();
  queryClient.clear();
  await supabase.auth.signOut();
}

export function SiteNav() {
  const [open, setOpen] = useState(false);
  const [solid, setSolid] = useState(false);
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const links = user ? AUTHED_LINKS : PUBLIC_LINKS;

  const signOut = async () => {
    await signOutEverywhere(queryClient);
    setOpen(false);
    void navigate({ to: "/", replace: true });
  };

  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 border-b transition-colors duration-300 ${
        solid || open ? "border-border bg-void/90 backdrop-blur-md" : "border-transparent"
      }`}
    >
      <nav className="mx-auto flex max-w-[1400px] items-center justify-between px-5 py-4 md:px-10">
        <Link to="/" className="group flex items-center gap-3" onClick={() => setOpen(false)}>
          <span className="size-3 bg-primary transition-transform duration-300 group-hover:rotate-45" />
          <span className="text-sm font-bold tracking-[0.32em] uppercase">Monolith</span>
        </Link>

        <ul className="hidden items-center gap-7 lg:flex">
          {links.map((l) => (
            <li key={l.label}>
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
            <InstallApp />
          </li>
          {user ? (
            <>
              <li>
                <Link
                  to="/profile"
                  className="flex size-8 items-center justify-center border border-border text-[11px] font-bold uppercase transition-colors hover:border-primary"
                  title={user.email ?? "Profile"}
                >
                  {(user.email ?? "M").slice(0, 1)}
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={signOut}
                  className="text-xs tracking-[0.22em] text-muted-foreground uppercase transition-colors hover:text-foreground"
                >
                  Log out
                </button>
              </li>
            </>
          ) : (
            <>
              <li>
                <Link
                  to="/login"

                  className="text-xs tracking-[0.22em] text-muted-foreground uppercase transition-colors hover:text-foreground"
                >
                  Login
                </Link>
              </li>
              <li>
                <Link
                  to="/register"
                  className="border border-primary bg-primary px-4 py-2 text-xs font-bold tracking-[0.22em] text-primary-foreground uppercase transition-colors hover:bg-transparent hover:text-primary"
                >
                  Get started
                </Link>
              </li>
            </>
          )}
        </ul>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="lg:hidden"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
        >
          {open ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </nav>

      <div
        className={`fixed inset-x-0 top-[57px] bottom-0 z-40 origin-top overflow-y-auto border-t border-border bg-void px-5 pb-16 transition-all duration-300 lg:hidden ${
          open
            ? "pointer-events-auto translate-y-0 opacity-100"
            : "pointer-events-none -translate-y-3 opacity-0"
        }`}
      >
        <ul>
          {[...links, ...MORE_LINKS].map((l) => (
            <li key={l.label} className="border-b border-border/60">
              <Link
                to={l.to}
                onClick={() => setOpen(false)}
                className="block py-4 text-lg font-bold tracking-[0.18em] uppercase transition-colors hover:text-primary"
              >
                {l.label}
              </Link>
            </li>
          ))}
        </ul>

        <div className="mt-8 flex flex-col gap-3">
          <InstallApp className="py-4" />
          {user ? (
            <>
              <Link
                to="/profile"
                onClick={() => setOpen(false)}
                className="border border-border px-6 py-4 text-center text-xs font-bold tracking-[0.22em] uppercase"
              >
                Profile
              </Link>
              <button
                type="button"
                onClick={signOut}
                className="bg-primary px-6 py-4 text-xs font-bold tracking-[0.22em] text-primary-foreground uppercase"
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"

                onClick={() => setOpen(false)}
                className="border border-border px-6 py-4 text-center text-xs font-bold tracking-[0.22em] uppercase"
              >
                Login
              </Link>
              <Link
                to="/register"
                onClick={() => setOpen(false)}
                className="bg-primary px-6 py-4 text-center text-xs font-bold tracking-[0.22em] text-primary-foreground uppercase"
              >
                Get started
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

const FOOTER_PRODUCT = [
  { to: "/studio", label: "Studio" },
  { to: "/gallery", label: "Vault" },
  { to: "/history", label: "History" },
  { to: "/features", label: "Features" },
  { to: "/pricing", label: "Pricing" },
] as const;

const FOOTER_COMPANY = [
  { to: "/about", label: "About" },
  { to: "/how-it-works", label: "Process" },
  { to: "/faq", label: "FAQ" },
  { to: "/contact", label: "Contact" },
] as const;

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-void">
      <div className="mx-auto grid max-w-[1400px] gap-10 px-5 py-14 md:grid-cols-4 md:px-10">
        <div>
          <div className="flex items-center gap-3">
            <span className="size-3 bg-primary" />
            <span className="text-xs tracking-[0.32em] uppercase">Monolith</span>
          </div>
          <p className="mt-4 text-[11px] tracking-[0.3em] text-muted-foreground uppercase">
            Text to animation
          </p>
          <p className="mt-4 max-w-xs text-xs leading-relaxed text-muted-foreground">
            Write a sentence, choose a look, and render a cinematic clip. Everything you make stays
            tied to your account.
          </p>
        </div>

        <div>
          <p className="text-[11px] tracking-[0.3em] text-muted-foreground uppercase">Product</p>
          <ul className="mt-4 space-y-2">
            {FOOTER_PRODUCT.map((l) => (
              <li key={l.to}>
                <Link to={l.to} className="text-xs uppercase hover:text-primary">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="text-[11px] tracking-[0.3em] text-muted-foreground uppercase">Company</p>
          <ul className="mt-4 space-y-2">
            {FOOTER_COMPANY.map((l) => (
              <li key={l.to}>
                <Link to={l.to} className="text-xs uppercase hover:text-primary">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="text-[11px] tracking-[0.3em] text-muted-foreground uppercase">Elsewhere</p>
          <ul className="mt-4 space-y-2 text-xs uppercase">
            <li>
              <a
                href="https://github.com"
                target="_blank"
                rel="noreferrer"
                className="hover:text-primary"
              >
                GitHub
              </a>
            </li>
            <li>
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noreferrer"
                className="hover:text-primary"
              >
                Instagram
              </a>
            </li>
            <li>
              <a
                href="https://youtube.com"
                target="_blank"
                rel="noreferrer"
                className="hover:text-primary"
              >
                YouTube
              </a>
            </li>
            <li>
              <a
                href="https://linkedin.com"
                target="_blank"
                rel="noreferrer"
                className="hover:text-primary"
              >
                LinkedIn
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-border">
        <div className="mx-auto flex max-w-[1400px] flex-col gap-3 px-5 py-6 text-[11px] tracking-[0.2em] text-muted-foreground uppercase md:flex-row md:items-center md:justify-between md:px-10">
          <span>© 2026 Monolith</span>
          <div className="flex gap-6">
            <Link to="/about" className="hover:text-foreground">
              Privacy policy
            </Link>
            <Link to="/about" className="hover:text-foreground">
              Terms of service
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
