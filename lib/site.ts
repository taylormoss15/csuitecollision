/**
 * Site-wide configuration. Anything that will change when the business
 * confirms details (URLs, sign-in, contact) lives here, not in components.
 */
export const site = {
  name: "C Suite Collision",
  shortName: "csuite.",
  tagline: "Your shop's C-suite, on demand.",
  description:
    "Business intelligence for independent collision repair shops. Win more jobs and make more on every repair with the tools of a CFO, COO and CMO.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://csuitecollision.com",
  email: "team@csuitecollision.com",
  legalName: "C Suite Collision",
  // Set to the application URL when sign-in is ready. While null, every
  // "Sign in" control renders disabled with a "Coming soon" hint.
  signInUrl: null as string | null,
} as const;

export const nav = [
  { label: "Platform", href: "/#platform" },
  { label: "Benchmarks", href: "/#benchmarks" },
  { label: "Pricing", href: "/#pricing" },
  { label: "Team", href: "/#team" },
] as const;
