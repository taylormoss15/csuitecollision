import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import { Container } from "@/components/ui/Container";
import { SignIn } from "@/components/ui/SignIn";
import { site } from "@/lib/site";

const columns = [
  {
    title: "Product",
    links: [
      { label: "Platform", href: "/#platform" },
      { label: "How it works", href: "/#how" },
      { label: "Levels", href: "/#benchmarks" },
      { label: "Pricing", href: "/#pricing" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "Team", href: "/#team" },
      { label: "Contact", href: `mailto:${site.email}` },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Privacy", href: "/privacy" },
      { label: "Terms", href: "/terms" },
    ],
  },
];

const linkClass = "text-[0.9375rem] transition-colors hover:text-muted";

export function Footer() {
  return (
    <footer className="border-t border-line bg-white">
      <Container className="py-16 lg:py-20">
        <div className="grid gap-12 md:grid-cols-12">
          <div className="md:col-span-5">
            <Logo />
            <p className="mt-5 max-w-xs text-[0.9375rem] text-muted">{site.tagline}</p>
            <a href={`mailto:${site.email}`} className="mt-6 inline-block text-[0.9375rem] underline-offset-4 hover:underline">
              {site.email}
            </a>
          </div>
          <nav aria-label="Footer" className="grid grid-cols-2 gap-8 sm:grid-cols-4 md:col-span-7">
            {columns.map((col) => (
              <div key={col.title}>
                <p className="font-mono text-[0.6875rem] tracking-[0.12em] text-muted">{col.title.toUpperCase()}</p>
                <ul className="mt-4 space-y-3">
                  {col.links.map((l) => (
                    <li key={l.label}>
                      <Link href={l.href} className={linkClass}>
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            <div>
              <p className="font-mono text-[0.6875rem] tracking-[0.12em] text-muted">ACCOUNT</p>
              <ul className="mt-4 space-y-3">
                <li>
                  <SignIn className="text-[0.9375rem]" />
                </li>
              </ul>
            </div>
          </nav>
        </div>
        <div className="mt-16 flex flex-col gap-3 border-t border-line pt-8 text-[0.8125rem] text-muted sm:flex-row sm:justify-between">
          <p>© {new Date().getFullYear()} {site.legalName}. All rights reserved.</p>
          <p>Product figures shown on this site are illustrative sample data.</p>
        </div>
      </Container>
    </footer>
  );
}
