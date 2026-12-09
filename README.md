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
(`wrangler.jsonc`, `open-next.config.ts`).

```bash
npx wrangler login     # once
npm run preview        # build and run locally in the Workers runtime
npm run deploy         # build and deploy
```

Set `NEXT_PUBLIC_SITE_URL` before building (it is baked into canonical and
Open Graph URLs) and set `LEAD_WEBHOOK_URL` as a Worker secret:
`npx wrangler secret put LEAD_WEBHOOK_URL`. Attach the domain under
Workers & Pages → csuite-collision → Settings → Domains & Routes.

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
validates again and forwards to `LEAD_WEBHOOK_URL`.

- `LEAD_WEBHOOK_URL` **not set**: the API returns `503 { status: "not_configured" }`
  and the visitor is told plainly that **nothing was sent**.
- Set: the payload `{ name, shopName, email, locations, source, submittedAt }`
  is forwarded, and the visitor only sees a success message once the
  destination returns a 2xx response.

Copy `.env.example` to `.env.local` to configure.

## Content still to supply

Search for `<Placeholder` and `TODO(content)`:

- Team names, roles, one-line bios and photos (`sections/Team.tsx`)
- FAQ answers: security, integrations, QuickBooks, contracts, scorecard
  contents, benchmark method (`sections/FAQ.tsx`)
- Privacy policy and terms; the real sign-in URL (`lib/site.ts`)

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
