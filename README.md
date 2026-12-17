# C Suite Collision — marketing site

Next.js (App Router) · TypeScript · Tailwind CSS v4 · Geist · Motion · Lucide.

```bash
npm install
npm run dev        # http://localhost:3000
npm run build && npm start
npm run typecheck
```

## Deploy (Cloudflare Workers)

The site runs on Cloudflare Workers through the OpenNext adapter
(`wrangler.jsonc`, `open-next.config.ts`). No other hosting is needed.

**Connect once** (Cloudflare dashboard → Workers & Pages → Create → Import a repository):

| Setting | Value |
| --- | --- |
| Build command | `npx opennextjs-cloudflare build` |
| Deploy command | `npx opennextjs-cloudflare deploy` |
| Build variables | `NEXT_PUBLIC_SITE_URL=https://csuitecollision.com`, `NEXT_PUBLIC_CF_BEACON_TOKEN=<token>` |

Then on the Worker → Settings:

- **Variables and Secrets:** add `RESEND_API_KEY` as a secret, plus `LEAD_EMAIL_TO`
  and `LEAD_EMAIL_FROM` if you want something other than the defaults.
- **Domains & Routes:** add `csuitecollision.com` and `www.csuitecollision.com`.

Every push to the connected branch redeploys. To deploy by hand: `npx wrangler login`, then `npm run deploy`.
`npm run preview` runs the production build locally in the Workers runtime.

**Email (Resend):** verify `csuitecollision.com` in Resend (Domains → Add) and add the DNS
records it gives you in Cloudflare DNS. Until the domain is verified, Resend
only sends from its test address.

**Analytics:** Cloudflare → Analytics & Logs → Web Analytics → Add a site, then copy the
token into `NEXT_PUBLIC_CF_BEACON_TOKEN`. It's cookieless, so no consent banner is needed.

## Structure

```
app/
  layout.tsx            Fonts, SEO + Open Graph metadata, skip link, providers
  page.tsx              Homepage: composes the sections in order
  globals.css           Design tokens (colour, type scale, radius, motion)
  opengraph-image.tsx   Generated 1200×630 social image
  api/lead/route.ts     Scorecard form endpoint (see "Lead capture")
  privacy, terms, sign-in   Placeholder pages
components/
  brand/Logo.tsx        "csuite." wordmark + geometric C mark
  ui/                   Button, Container, Eyebrow, SampleTag, Placeholder, Reveal
  dashboard/            Hero dashboard, showcase panels, SVG chart primitives
  sections/             One file per homepage section
  lead/                 Lead dialog, form, provider, LeadButton
lib/
  site.ts               URLs, nav, copy constants
  lead.ts               Lead types + shared validation
```

## Design tokens

All tokens live in `app/globals.css` under `@theme` and become Tailwind
utilities: `bg-ink`, `text-muted`, `bg-green`, `text-green-dark`, `border-line`,
`rounded-control` (8px), `rounded-card` (12px), `text-display`,
`text-headline`, `text-title`, `text-lede`, plus `section-y` for vertical rhythm.

Electric Green (`#A3F550`) is used for fills only, never for text on white.
Use `text-green-dark` (`#306B20`) when green text sits on a light surface.

## Lead capture: the backend hook

Every "Get your free scorecard" button opens one dialog (`components/lead`).
The form validates in the browser and POSTs JSON to `/api/lead`, which
validates again and then:

- emails the request to `LEAD_EMAIL_TO` through Resend when `RESEND_API_KEY` is set
  (reply-to is the visitor's email, so you can answer directly), and/or
- forwards it to `LEAD_WEBHOOK_URL` when that is set.

With neither set, the API returns `503 { status: "not_configured" }` and the
visitor is told plainly that **nothing was sent**. The visitor only sees a
success message once every configured destination accepts the request.

Copy `.env.example` to `.env.local` to configure.

## Content still to supply

Search for `<Placeholder` and `TODO(content)`:

- Team names, roles, one-line bios and photos (`sections/Team.tsx`)
- FAQ answers: security, integrations, QuickBooks, contracts, scorecard
  contents, benchmark method (`sections/FAQ.tsx`)
- Legal review of the draft Privacy Policy and Terms of Use, plus a governing-law clause
- The real sign-in URL (`site.signInUrl` in `lib/site.ts`); until then Sign in shows as disabled

Every product figure on the site is illustrative sample data and is labelled
that way next to the figures.

## Accessibility and motion

- Semantic landmarks, skip link, one `h1`, labelled sections
- Product tabs follow the WAI-ARIA tabs pattern (arrow keys, Home and End)
- The rotating pain points pause on hover and focus, have a pause button, and
  stay paused for visitors who prefer reduced motion. Screen readers get the
  full list instead.
- `MotionConfig reducedMotion="user"` plus a CSS fallback for reduced motion
- The modal uses the native `<dialog>`, so focus is trapped, Esc closes it and
  focus goes back to the button that opened it
- Passes axe-core (WCAG 2 A/AA plus best practice) at desktop and mobile widths

## Product app (onboarding wizard)

The real product starts at `/onboarding` (sign-in, wizard, account, cron and
Stripe webhook routes). `npm run dev` works with no setup: it uses a local
built-in Postgres and stand-ins for email, billing and vendor connections.
`docs/SETUP.md` lists the accounts that turn each stand-in into the real thing.
