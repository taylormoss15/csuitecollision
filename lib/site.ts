/**
 * Site-wide configuration. Anything that will change when the business
 * confirms details (URLs, sign-in, contact) lives here, not in components.
 */
export const site = {
  name: "C Suite Collision",
  shortName: "csuite.",
  tagline: "Your shop's C-suite, on demand.",
  description:
    "A world-class executive team for your collision shop. See how your shop ranks, set targets for every part of the business, and get a plan that keeps your team accountable.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://csuitecollision.com",
  email: "team@csuitecollision.com",
  legalName: "C Suite Collision",
  // Set to the application URL when sign-in is ready. While null, every
  // "Sign in" control renders disabled with a "Coming soon" hint.
  signInUrl: null as string | null,
} as const;

export const nav = [
  { label: "Platform", href: "/#platform" },
  { label: "How it works", href: "/#how" },
  { label: "Levels", href: "/#benchmarks" },
  { label: "Pricing", href: "/#pricing" },
] as const;
