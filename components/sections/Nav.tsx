"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { Container } from "@/components/ui/Container";
import { LeadButton } from "@/components/lead/LeadButton";
import { nav, site } from "@/lib/site";
import { cn } from "@/lib/cn";

export function Nav() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 border-b transition-[background-color,border-color] duration-300",
        scrolled || menuOpen ? "border-line bg-white/90 backdrop-blur-md" : "border-transparent bg-white",
      )}
    >
      <Container className="flex h-16 items-center justify-between gap-6">
        <Link href="/" aria-label="C Suite Collision, home" className="-m-1 rounded-control p-1">
          <Logo />
        </Link>

        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-1 xl:gap-3">
            {nav.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="rounded-control px-3 py-2 text-[0.9375rem] text-muted transition-colors hover:text-ink"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          <Link
            href={site.signInUrl}
            className="rounded-control px-3 py-2 text-[0.9375rem] text-muted transition-colors hover:text-ink"
          >
            Sign in
          </Link>
          <LeadButton source="nav" size="md">
            Get your free scorecard
          </LeadButton>
        </div>

        <button
          type="button"
          className="-mr-2 inline-flex size-10 items-center justify-center rounded-control lg:hidden"
          aria-expanded={menuOpen}
          aria-controls="mobile-menu"
          onClick={() => setMenuOpen((v) => !v)}
        >
          {menuOpen ? <X className="size-5" aria-hidden="true" /> : <Menu className="size-5" aria-hidden="true" />}
          <span className="sr-only">{menuOpen ? "Close menu" : "Open menu"}</span>
        </button>
      </Container>

      <div id="mobile-menu" hidden={!menuOpen} className="border-t border-line bg-white lg:hidden">
        <Container className="py-4">
          <nav aria-label="Mobile">
            <ul>
              {nav.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => setMenuOpen(false)}
                    className="flex h-12 items-center border-b border-line text-lg tracking-[-0.02em]"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href={site.signInUrl}
                  onClick={() => setMenuOpen(false)}
                  className="flex h-12 items-center text-lg tracking-[-0.02em] text-muted"
                >
                  Sign in
                </Link>
              </li>
            </ul>
          </nav>
          <LeadButton source="nav-mobile" size="lg" className="mt-4 w-full" onClick={() => setMenuOpen(false)}>
            Get your free scorecard
          </LeadButton>
        </Container>
      </div>
    </header>
  );
}
