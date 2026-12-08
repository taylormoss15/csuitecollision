/**
 * Site-wide configuration. Anything that will change when the business
 * confirms details (URLs, sign-in, contact) lives here, not in components.
 */
export const site = {
  name: "C Suite Collision",
  shortName: "csuite.",
  tagline: "Your shop's C-suite, on demand.",
  description:
    "Business intelligence for independent collision repair shops. Win more jobs and make more on every repair with the tools of a CFO, COO and CMO, built on the expertise of Mike Anderson, Collision Advice.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  // TODO: replace with the real application sign-in URL.
  signInUrl: "/sign-in",
} as const;

export const nav = [
  { label: "Platform", href: "/#platform" },
  { label: "Benchmarks", href: "/#benchmarks" },
  { label: "Pricing", href: "/#pricing" },
  { label: "About", href: "/#about" },
] as const;
