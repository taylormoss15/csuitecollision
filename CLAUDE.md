# CLAUDE.md

C Suite Collision: an "executive team on demand" for collision repair shops.
It ranks a shop across eight areas (Emerging → Elite), shows where it leaks
money in dollars, and assigns training to the person who owns each problem.

## Product app (real build, Dec 2026)

The onboarding wizard is real app code under `app/onboarding/**`, with
sign-in (`app/signin`, `app/auth/verify`), `app/account`, `app/welcome`,
`app/connect/**`, `app/api/cron` and `app/api/hooks/stripe`. Read
`docs/SETUP.md` first: it says what runs for real and what is a stand-in.

- All database access goes through `lib/db` (`query`, `tx`), plain
  parameterised SQL. Pass jsonb as `json(x)` with `$n::text::jsonb`.
  Schema changes are new files in `db/migrations/` (never edit an applied one);
  `npm run db:migrate` applies them to `DATABASE_URL`, and local PGlite applies
  them on start.
- Wizard reads and writes live in `lib/onboarding/service.ts`; every action
  that a person or the system takes logs to `activity_event` via
  `lib/activity.ts`. Emails only go through `lib/email` (which logs them).
- Outside services (email, billing, vendor connectors) have stub modes chosen
  in `lib/app-env.ts`. Stub data comes from `lib/connectors/sample.ts` and
  must be labelled with `SampleNotice` / `SampleTag`.
- The dashboard lives under `app/dashboard/**` (reads and writes in
  `lib/dashboard/service.ts`). Who sees what is `lib/access.ts`: pages and
  actions check capabilities with `requireMember(cap)` / `m.caps`, never role names.
- The shop TV is `app/tv/[token]` (no sign-in; `display` token, see
  `lib/tv/service.ts`) and is managed at `/dashboard/tv`. Month-to-date
  production for both the TV and the owner home comes from `lib/tv/production.ts`.
  The TV never shows one person's miss: targets show the team, wins first names.
- The staff admin console lives under `app/admin/**` (reads and writes in
  `lib/admin/service.ts`, pure helpers in `lib/admin/model.ts`). Every page and
  action calls `requireStaff()` (`STAFF_EMAILS` env or the `staff_member` table).
  Published scoring and rules versions live in `scoring_config` and
  `action_rules_version`; `lib/scoring/live.ts` applies the newest version
  onto the config objects (refreshed from `getDb()` every 30 s), so code keeps
  importing `lib/scoring/config.ts` and `plan-catalog.ts` as before.
- The public demo is `app/demo/[shop]` (scorecard, `year`, `today`). Its made-up
  13 months of jobs come from `lib/demo/shop-history.ts`, measured by
  `lib/demo/measure.ts`; after changing either, run `npm run demo:tune`
  then `npm run demo:check`.
  The real CCC importer isn't built yet; when it is, it must load 12 full months.
- Editable lists: `lib/onboarding/providers.ts` (systems),
  `lib/onboarding/plan-catalog.ts` (targets and data problems),
  `lib/billing/plans.ts` (plans), `lib/email/templates.ts` (email copy),
  `lib/dashboard/help-catalog.ts` (outside help in the action plan).
- Real CCC ONE exports: read `docs/demo-build/CCC-DATA.md` before importing any
  (report-to-table map, gaps, storage rules; draft tables in `ccc-schema-draft.sql`).
  This repo is public: never commit shop files, names or results.

## Earlier task: the product demo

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
npm run db:migrate # apply db/migrations to DATABASE_URL
```

Check the wizard end to end at http://localhost:3000/onboarding (dev outbox at /dev/outbox).

Stack: Next.js 16 (App Router), React 19, TypeScript, Tailwind v4, Motion,
Lucide; deployed to Cloudflare Workers via OpenNext (see README.md).
