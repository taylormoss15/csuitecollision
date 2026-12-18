# Running the product app and what each account unlocks

The onboarding wizard (`/onboarding`) is real app code: it saves to Postgres,
signs people in by email link, logs every email and click, and starts a free
month. Every outside service has a **stand-in ("stub") mode**, so the whole
flow runs today with no vendor accounts. Each service switches to the real
thing as soon as its key is added. Nothing else in the code changes.

## Run it on your computer

```bash
npm install
npm run dev            # http://localhost:3000/onboarding
```

With no `DATABASE_URL`, it uses a built-in Postgres (PGlite) saved in
`.data/pglite`. Delete that folder to start over. Dev tools are on:

- **Dev outbox** (`/dev/outbox`): every email the app "sent", with its sign-in
  links, plus the activity log. Open an invite link here to see what a
  teammate sees.
- **View as role** (`/dev/team`): "Finish setup with sample data" skips the
  wizard, and "View as" signs you in as each sample teammate to see their screen.
- **Admin console** (`/admin`): start with `STAFF_EMAILS=you@example.com npm run dev`,
  sign in at `/signin` with that address and open the link from the dev outbox.
- **Simulate buttons**: "approval comes through" (CCC, Mitchell, PartsTrader),
  "sign-in expires" (to see the reconnect card), "finish crunching now".

Stand-in syncs take `STUB_SYNC_SECONDS` (default 20) and then load the
Ridgeline sample shop's numbers. Every screen that shows them says so.

## Accounts to set up, in order

| # | Account | What it unlocks | What to send us / set |
|---|---|---|---|
| 1 | **Neon** (neon.com, Launch plan, region AWS us-east-1) | The real database | Create a project, then in Cloudflare → Hyperdrive → Create, paste Neon's connection string. Add the Hyperdrive id to `wrangler.jsonc` (commented example there). Run `DATABASE_URL=<neon url> npm run db:migrate` once. |
| 2 | **Cloudflare Worker secrets** (you already have the Worker) | Signing and encryption | `APP_SECRET`: any long random string (`openssl rand -base64 48`). `APP_URL`: the app's public URL. `CRON_SECRET`: another random string. |
| 2b | **Staff list** | Who can open the admin console (`/admin`) | Worker secret `STAFF_EMAILS`: comma-separated emails of the first admins (for example Taylor and Mike). More staff can then be added on the admin Staff page. Anyone else gets a 404 at `/admin`. |
| 3 | **Cloudflare Cron Trigger** (or any scheduler) | "Your score is ready" emails and the free-month reminder | Every 5 minutes: `GET /api/cron` with header `Authorization: Bearer <CRON_SECRET>`. |
| 4 | **Resend** (you have it for the lead form) | Real emails: sign-in links, invites, score ready, billing | `RESEND_API_KEY` (already set for leads), `APP_EMAIL_FROM` from your verified domain. Add Resend's webhook → `/api/hooks/resend` later for opens and bounces. |
| 5 | **Stripe** | Card capture for the free trial, charges, one-click cancel | Create monthly Prices: C-Suite $999, C-Suite pilot $399, MSO $399 per location (quantity = locations). Set `STRIPE_SECRET_KEY`, `STRIPE_PRICE_CSUITE`, `STRIPE_PRICE_CSUITE_PILOT`, `STRIPE_PRICE_MSO`. The pilot's free months are sent to Checkout as `trial_end`. Add a webhook to `/api/hooks/stripe` for `customer.subscription.*` and `invoice.*`, and set `STRIPE_WEBHOOK_SECRET`. Turn **off** Stripe's own "trial ending" email, since we send ours 3 business days before. |
| 6 | **CCC Secure Share** (CCC partner program) | Real estimates and repair orders, the first and biggest connector | Apply as a CCC Secure Share partner. Ask about per-shop fees before announcing a free tier (ARCHITECTURE.md). |
| 7 | **Intuit Developer** (QuickBooks Online) | Real books | Create an app, get a client id and secret, and add the redirect URL `<APP_URL>/api/connect/callback` (that route is built with the QuickBooks connector). Intuit reviews apps before production use. |
| 8 | Others as needed | Mitchell, Solera/Audatex, Gusto, ADP Marketplace, Google Business Profile, PartsTrader | Each is a partner application. `lib/onboarding/providers.ts` marks the ones whose connection method still needs confirming (`verify: true`). |

Leave `DEV_TOOLS` unset in production: the outbox and simulate buttons are off
there by default.

## What is real and what is a stand-in

| Piece | Status |
|---|---|
| Accounts, organizations → locations, owner and team memberships | Real (Postgres) |
| Sign-in by one-time email link, sessions, invites with role | Real. Links are stored only as hashes. The link opens a "Continue" button so email scanners can't use it up |
| Self-ratings ("where you rank"), saved with range text and scoring config version | Real |
| Score, levels, coverage | Real engine (`lib/scoring`) over stored `metric_value` rows, saved as a versioned `score_snapshot` |
| Leak dollars and target dollars | Real model (`lib/scoring/leaks.ts`), assumptions to tune with Mike |
| Targets, 30/60/90 plan, data-fix choices | Real (`target`, `plan_item`, `data_health_issue`) |
| Activity log of every email, sign-in, connection change, billing event | Real (`activity_event`) |
| Free trial (pilot 2–3 months, else 30 days): dates, reminder 3 business days before, cancel | Real logic. Card capture is a stand-in until Stripe keys are set |
| Emails | Real through Resend once `RESEND_API_KEY` is set |
| Vendor connections (CCC, Mitchell, QuickBooks, ...) | **Stand-in.** Approval and sign-in screens are mock-ups; data is the sample shop. Real connectors are the next build, starting with CCC |
| File uploads (BMS/EMS, QuickBooks Desktop) | **Stand-in.** We record the upload; parsing and R2 storage come with the connector |
| MSO "pull locations from CCC enterprise" | Not built (needs CCC access). Spreadsheet upload works |
| Owner scorecard (`/scorecard`, sample shops at `/demo/[shop]`) | Real: score, earned level, pulse, gates, leaks, eight areas with next targets, weekly trend |
| Dashboard (`/dashboard`): owner home, a screen per role, scores, action plan, insights, team, lessons, connections, all-locations roll-up, "who sees what" | Real: role access (`lib/access.ts`) plus per-person extras the owner switches on, targets and tickable steps, adding targets, outside-help requests, lesson status, activity. **Stand-in:** the work lists on role screens (stalled cars, checker queue, credits, customers to update, short-pays, tech hours), month-to-date production and weekly findings come from `lib/connectors/sample-worklists.ts` and are labelled until the connectors land |
| Admin console (`/admin`, staff only) | Real: review queue of flagged action items and data problems, per-shop review (looks right / hide an item from a shop), scoring engine drafts with a live re-score preview and versioned publish (every shop is re-scored; old snapshots keep their version), action-item rules (add, edit, delete; training source, lesson link, steps to resolve; levels-up, max items, minimum $, "too big" flag), data problems (send fix steps or offer expert setup with an editable preset message, note from us, staff note; hold a number out of the score; mark fixed), setup experts with pricing and message presets, normal ranges, staff list. Data checks also run from the cron. **Placeholders:** expert prices and who handles what. Shop feedback ("doesn't fit us") isn't collected yet |
| Shop TV (`/tv/[token]`, managed at `/dashboard/tv`) | Real: no-sign-in display link (only its hash is stored), new link kills the old one, turn off. **Stand-in:** delivered $, cars and open ROs come from `lib/connectors/sample-production.ts` until the CCC connector lands; hours produced needs a time clock or payroll connection |

## Browser preview (no accounts needed)

`npm run preview:build` writes `browser-preview/dist`: the real pages,
components, server actions and SQL bundled to run inside one browser tab, with
Next's server pieces swapped for small shims (`browser-preview/shims`) and the
database as PGlite in the browser's IndexedDB. Serve the folder with any static
host (it's published as a private claude.ai page for review). Each viewer gets
their own private copy of the data; "Start over" wipes it. It is for clicking
through only: nothing is sent anywhere, and it is not how the product is hosted.
