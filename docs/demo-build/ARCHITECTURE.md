# System architecture and hosting cost

Draft v0.1 (Dec 16, 2026). How every part of C Suite Collision fits together
for the real build, what it costs to host a free shop and a paid shop, and
whether to stay on Cloudflare or move to AWS. Read with `DATA-MODEL.md`
(how data is stored) and `INTEGRATIONS.md` (what we connect to).

## The short answer

- **Stay on Cloudflare for the app, and use a managed Postgres that runs
  inside AWS** (Neon, in AWS us-east-1, reached through Cloudflare
  Hyperdrive). The database is the only part that is hard to move, and it
  is already "on AWS" and plain Postgres, so a later move is cheap.
- **Hosting a free shop costs about 15 to 25 cents a month** at any scale
  from 1,000 to 10,000 shops. A paid shop costs about **$1.50 a month** more,
  mostly for AI-written insights, plus card fees (about 3% of the bill).
- **Hosting is not what decides whether a free tier works.** Vendor data
  fees (CCC Secure Share, Mitchell, Audatex partner terms) and support time
  are likely 10 to 100 times larger. Get those numbers before launch.
- **Don't move to AWS now.** Reconsider only if one of the triggers in
  "When to move to AWS" happens.

## The parts

```
                        ┌───────────────────────────── Cloudflare ─────────────────────────────┐
 Owner / staff phone ──▶│  Web app Worker (Next.js via OpenNext)                               │
 Shop TV (display link)─▶│   marketing · sign-in · onboarding wizard · dashboards · TV · API   │
 Vendor webhooks ──────▶│   /hooks/ccc · /hooks/qbo · /hooks/stripe · /hooks/resend            │
                        │        │ reads/writes                     │ enqueue                  │
                        │        ▼                                  ▼                          │
                        │   Hyperdrive (pooled, cached)      Queues: sync · score · notify     │
                        │        │                                  │                          │
                        │        │          ┌───────────────────────┴───────────┐              │
                        │        │          ▼                                   ▼              │
                        │        │   Connector Worker                   Scoring Worker         │
                        │        │   (one job = one connection)         (lib/scoring engine)   │
                        │        │   refresh token → pull → diff →      metric_value →          │
                        │        │   raw rows + RO snapshots            score_snapshot → level  │
                        │        │          │                                   │              │
                        │  Cron Triggers: every 5 min "who is due", nightly rescore, weekly     │
                        │  level check, nightly benchmarks, token keep-alive                   │
                        │        │          ▼                                                  │
                        │        │   R2: raw payload archive, BMS file drops, old line detail  │
                        │        │   KV/cache: precomputed TV and scorecard JSON               │
                        └────────┼─────────────────────────────────────────────────────────────┘
                                 ▼
                   Neon Postgres (AWS us-east-1)          Outside services
                   46 tables from schema.sql              Resend (email) · Stripe (billing)
                   raw + derived + activity_event         Claude API (paid insights) · Sentry
```

### 1. Web app (one Cloudflare Worker)
The existing Next.js app grows into the product: marketing pages, sign-in by
magic link, the onboarding wizard, owner and staff dashboards, the MSO
roll-up and the TV page. It never calls a vendor directly during a page
load; it only reads Postgres (through Hyperdrive) or a cached JSON blob.
Sign-in: an open-source auth library storing sessions in Postgres (no
per-user fee). TV: a `display` token reads a precomputed JSON blob from
cache, refreshed after each rescore, so 15-minute TV refreshes cost nothing.

### 2. Connectors and token refresh (Connector Worker + Queues)
- Each `connection` row has `next_sync_at`. A Cron Trigger every 5 minutes
  picks the ones that are due and puts one message per connection on the
  `sync` queue. Queues give retries, back-off and a dead-letter queue for free.
- One queue message = one sync of one connection: get a fresh access token,
  pull changes since the last watermark, write raw rows, write a
  `repair_order_event` row for every field that changed (this is how we keep
  first promise date and repair start), save the raw response gzipped to R2,
  record a `sync_run`, then put a `score` message on the queue.
- **Push beats polling.** Where a vendor pushes changes (CCC Secure Share
  events, QuickBooks webhooks), a webhook endpoint drops a message on the
  same queue. Polling stays as the safety net.
- **Long-lived tokens.** Refresh tokens are encrypted (AES-GCM, key held as
  a Worker secret, never in the database) in a `connection_secret` table that
  `connection.secret_ref` points at. Rules:
  1. Refresh just before each sync, and run a daily keep-alive refresh on
     every OAuth connection so no token ever ages out from disuse.
  2. **Always save the new refresh token the vendor returns** (QuickBooks
     rotates it on each use) in the same database transaction as the refresh.
  3. **Lock the row while refreshing** (`SELECT … FOR UPDATE`). Two workers
     refreshing the same token at once is the most common way these
     connections silently break.
  4. On a refresh failure: mark `needs_reconnect`, freeze affected scores,
     log `connection_broken`, email the person who connected it a one-click
     reconnect link (ONBOARDING.md).
- Files and the desktop helper (BMS/EMS exports, QuickBooks Desktop Web
  Connector) upload to R2 through a signed URL; the upload event queues a
  parse job, same path as an API sync.

### 3. Scoring engine (Scoring Worker)
The same TypeScript `lib/scoring` engine the demo uses, run server-side so
there is one copy of the math.
- After a sync (debounced to at most once per 15 minutes per location):
  recompute `metric_value` with SQL aggregates in Postgres, then the score
  snapshot. Heavy lifting stays in SQL; the Worker does milliseconds of math.
- Nightly: full rescore of every location under the current `scoring_config`.
- Weekly: earned-level check (sticky levels, SCORING.md).
- Nightly: **ranking/benchmarks**, percentiles across shops that consented,
  written to a small table. Ranking is a read of that table, never a live
  cross-shop query.
- When Mike changes an anchor, a one-off job rescores history under the new
  config version side by side.

### 4. Insights and action plans (paid only)
Plan items and weekly insights written with the Claude API, run overnight
through the Batch API (half price). The free scorecard uses no AI at all,
which keeps the free tier's cost flat. Output goes to `plan_item` and is
logged in `activity_event`.

### 5. Email, activity log, billing
- Email through Resend; its delivery/open/bounce webhooks update the same
  `activity_event` row by provider message id (PLATFORM.md).
- Stripe for the free month and subscriptions; Stripe webhooks write
  `subscription` changes and billing events to the log.
- Errors to Sentry; Workers logs for everything else.

## Cost levers and what we recommend

| Lever | Recommendation | Why |
|---|---|---|
| Sync frequency | Free: estimating and management every hour (push where available), accounting and payroll daily. Paid: every 15 minutes (the TV and same-day numbers need it) | Hourly is the slowest we can go and still catch promise-date changes, which the score depends on. Paid at 15 minutes adds about 3 cents a shop |
| Dormant free shops | After 90 days with no sign-in, drop to one sync a day and email the owner; resume on next sign-in | Stops paying for shops that left without deleting their history |
| Raw data retention | Keep everything forever (DATA-MODEL rule 2), but **tier it**: RO headers, events, ledger and all scores stay in Postgres forever; line-level detail (estimate lines, call logs) stays in Postgres 25 months, then moves to R2 as compressed files that can be loaded back to rescore. Raw API responses go straight to R2 from day 1 | Postgres storage costs about 20 times R2 storage. This keeps a typical shop's database share under about 0.25 GB |
| Scoring compute | Event-driven plus nightly, never on page load; TV and dashboards read cached JSON | Keeps the database small and idle most of the time |
| AI | Paid tier only, overnight Batch API | The only per-shop cost that is more than pennies |
| Database host | Neon (Postgres on AWS) now. Revisit at about 5,000 shops: at that size its storage price ($0.35/GB) is about 3 times AWS RDS or Aurora storage, and moving is a dump and restore | Pay for what we use while small; plain Postgres keeps every exit open |

## Rough monthly cost

Assumptions per location: ~120 repair orders a month, ~2.5 estimate versions
each, ~60 lines per version (about 10 MB of new database rows a month before
tiering); 5 people getting email; free shops get a weekly scorecard email
(~30 emails a month), paid shops a daily morning email plus alerts (~150);
paid insights ≈ 8 Claude calls a month. 20% of shops paid in the 1,000 and
10,000 columns. All prices checked Dec 16, 2026 (sources below).

| Item | 100 shops | 1,000 shops | 10,000 shops |
|---|---|---|---|
| Cloudflare Workers Paid (base; Queues, Cron, Hyperdrive included) | $5 | $5 | $5 |
| Workers and Queues usage above the included amounts | $0 | ~$5 | ~$60 |
| Postgres compute (Neon, always on) | ~$20 (0.25 CU) | ~$80 (1 CU) | ~$450 (4 CU + read replica) |
| Postgres storage incl. backups (~0.25 GB a shop after tiering) | ~$10 | ~$100 | ~$1,000 (≈ $350 on AWS RDS/Aurora) |
| R2 archive | $0 (free tier) | ~$2 | ~$20 |
| Email (Resend) | $20 | $35 | ~$380 |
| Error tracking | $0 | ~$26 | ~$100 |
| **Platform total** | **~$55** | **~$250** | **~$2,000** |
| **Per free shop** | ~$0.55 (fixed costs dominate) | **~$0.20** | **~$0.15–0.20** |
| Extra per paid shop: AI insights (Claude, Batch API) | ~$0.50–1.00 | ~$0.50–1.00 | ~$0.50–1.00 |
| Extra per paid shop: card fees (~3% of $199–$499) | $6–15 | $6–15 | $6–15 |

Read it as: **a free shop costs us roughly a quarter a month; a paid shop
costs roughly $1.50 plus card fees.** Even if these numbers are off by three
times, hosting stays under a dollar per free shop.

### What is not in this table (and is probably bigger)
- **Vendor data access fees.** CCC Secure Share and the Mitchell/Audatex
  partner programs may charge per connected shop. If CCC charges, say, $10 a
  shop a month, that alone is 50 times our hosting cost and decides whether
  "free" works. Find out before announcing a free tier.
- Support time for connection problems (the reconnect flow exists to keep
  this low).
- Texting and phone minutes if we run our own front-desk layer (Day 60+).

## Should we move to AWS?

**Not now.** Reasons:
- At our size Cloudflare is cheaper and much simpler: no servers, no load
  balancers, no NAT gateways, no network setup. An equivalent AWS setup
  (Lambda or Fargate, SQS, API Gateway, RDS Multi-AZ, NAT) starts around
  $150–250 a month before any shop signs up and needs more engineering time.
- The database, the only hard part to move, already runs inside AWS and is
  standard Postgres. If we ever move the app, the code (TypeScript, SQL,
  queues) ports directly; it is weeks of work, not a rewrite.

**Move, or add AWS pieces, if any of these happen:**
1. A vendor (CCC, an insurer, a big MSO) requires us to call them from fixed
   IP addresses or over private networking. Cloudflare Workers don't have
   fixed outbound IPs on our plan. The cheap fix is one small AWS proxy with
   a fixed IP for that vendor only, not a full move.
2. A large customer's security review requires things like SOC 2 with
   AWS-specific controls or data kept in a particular region or account.
3. We need jobs longer than 15 minutes or heavy analytics across all shops
   (e.g. industry benchmark reports over years of line-level data). Add an
   AWS batch job or a warehouse beside the app rather than moving the app.
4. Database storage passes roughly 1–2 TB: move Postgres from Neon to RDS or
   Aurora (dump and restore, change one Hyperdrive setting).
5. AWS startup credits (AWS Activate) make it free for a year or two. Worth
   applying for; credits can pay for the database and any of the pieces above.

## Build order
1. Postgres (schema.sql) on Neon + Hyperdrive; magic-link sign-in.
2. Connector Worker + Queues + token store, starting with CCC, then QuickBooks.
3. Scoring Worker running `lib/scoring` against real rows; nightly jobs.
4. Email + activity log; Stripe free month.
5. TV cache, MSO roll-up, benchmarks; paid insights last.

## Sources (pricing checked Dec 16, 2026)
- Cloudflare Workers, Queues, Hyperdrive, KV, Workflows: https://developers.cloudflare.com/workers/platform/pricing/
- Cloudflare R2: https://developers.cloudflare.com/r2/pricing/
- Neon (Launch: $0.106/CU-hour, $0.35/GB-month): https://neon.com/pricing
- Supabase (alternative; Pro $25 + compute, disk $0.125/GB): https://supabase.com/pricing
- AWS Aurora (serverless $0.12/ACU-hour, storage $0.10/GB-month): https://aws.amazon.com/rds/aurora/pricing
- AWS RDS PostgreSQL (db.t4g.medium ≈ $47/month): https://aws.amazon.com/rds/postgresql/pricing
- Resend: https://resend.com/pricing
- Claude API pricing (Opus 5.5 $4/$20 per million tokens in/out): https://docs.claude.com/en/docs/about-claude/pricing
- Intuit refresh-token policy changes: https://blogs.intuit.com/tag/refresh-tokens
