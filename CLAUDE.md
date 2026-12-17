# CLAUDE.md

C Suite Collision: an "executive team on demand" for collision repair shops.
It ranks a shop across eight areas (Emerging → Elite), shows where it leaks
money in dollars, and assigns training to the person who owns each problem.

## Current task: build the product demo

Start with `docs/demo-build/BRIEF.md`. It lists the screens, the acceptance
checklist and the open decisions. Then read, in order:
`docs/demo-build/PRODUCT.md`, `docs/demo-build/SCORING.md`,
`docs/demo-build/INTEGRATIONS.md`, `docs/demo-build/ONBOARDING.md`, `docs/demo-build/PLATFORM.md`.
Clickable references live in `docs/demo-build/preview/`. Before writing any
sample data or backend code, read `docs/demo-build/DATA-MODEL.md` and
`docs/demo-build/schema.sql`: demo data must already use those shapes.

## Ground rules

- `lib/scoring/config.ts` is the single source of truth for levels, areas,
  metrics, anchors, weights, gates and stability rules. Never hard-code a
  threshold or weight in a component.
- `lib/scoring/engine.ts` is the reference engine. Extend it; don't fork the
  math into components. If you change a rule, update `SCORING.md` too.
- All figures are fictional sample data and must be labelled with
  `components/ui/SampleTag.tsx`. Never use a real shop's name.
- The marketing site (`app/page.tsx`, `components/sections/*`) is live. Build
  the demo under `app/demo/**` and leave the marketing site alone except for
  a link to the demo.
- Design: reuse tokens in `app/globals.css` and `components/ui/*`. Electric
  Green `#A3F550` is for fills only, never for text on white.
- Model every shop as an organization with locations (even a single shop),
  keep raw data and derive scores, and version scores by config version.
- Keep it accessible (the site passes axe) and phone-friendly.

## Commands

```bash
npm install
npm run dev        # http://localhost:3000
npm run typecheck
npm run build
```

Stack: Next.js 16 (App Router), React 19, TypeScript, Tailwind v4, Motion,
Lucide; deployed to Cloudflare Workers via OpenNext (see README.md).
