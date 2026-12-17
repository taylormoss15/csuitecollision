# C Suite Collision: demo build brief

**Read this first.** This is the hand-off for Claude Code to build a clickable,
data-backed demo of the C Suite Collision product inside this repo. Everything
the demo needs (levels, metrics, anchors, weights, gates, stability rules, the
scoring engine and four sample shops) already exists in `lib/scoring/`. Your
job is the product UI on top of it.

Companion docs in this folder:

| File | What it holds |
|---|---|
| `PRODUCT.md` | The pitch, who uses it, what each role does every day, the LMS loop |
| `SCORING.md` | Every scoring rule in plain English, plus sources for the anchors |
| `INTEGRATIONS.md` | Every system we hook into, what it unlocks, what's hard, launch phase |
| `DATA-MODEL.md`, `schema.sql` | How every piece of data is stored (orgs, locations, raw source data, snapshots, versioned scores, events). Shape demo sample data this way |
| `ARCHITECTURE.md` | How the real system fits together (Cloudflare app, Postgres, connectors and token refresh, scoring jobs), hosting cost per free and paid shop, Cloudflare vs AWS |
| `PLATFORM.md` | Shop TV scoreboard, activity log of every email and interaction, Estimate Audit tool, optional production board, billing trial |
| `ONBOARDING.md` | Onboarding screens O1–O6: connect systems, self-rank, first-pass data check, day in the life, first targets and action plan |
| `../../lib/onboarding/providers.ts` | Editable list of providers per category and how each one connects |
| `../../lib/scoring/config.ts` | **Source of truth**: 8 levels, 8 areas, 32 metrics with formula, window, anchors, weights, owner, lesson |
| `../../lib/scoring/engine.ts` | Reference engine: metric score, area and overall roll-up, gates, next target, earned level vs pulse |
| `../../lib/scoring/sample-shops.ts` | Four fictional shops, each built to show one story |

## The one-sentence product

> "Your shop is leaking $X a month. We show you exactly where, in dollars,
> rank you against what top shops do, and train your people to fix it."

The loop the demo must make visible: **measure → diagnose → train → verify.**

## Who the demo is for

1. **A single-shop owner** (most buyers; usually a former tech). Needs to see
   dollars, not ratios, within 30 seconds.
2. **An MSO or a paint company** (strategic buyer). Needs the multi-location
   roll-up: which locations leak the most, and the dollars at stake across the
   group. Millions a month can ride on this for a large MSO, so the MSO view is
   not optional.

## What to build

A new route group in the existing Next.js app at **`/demo`**. Keep the marketing
site untouched except for one link ("See the demo") if it fits. Reuse the
existing design tokens (`app/globals.css`), `components/ui/*` and the chart
primitives in `components/dashboard/charts.tsx`. No backend: everything runs
from `lib/scoring` and the sample shops. Label every figure as sample data
(`components/ui/SampleTag.tsx`).

### Screen 1: Shop picker (`/demo`)
Four cards, one per sample shop, each with its overall score, level badge,
"Provisional" tag where it applies, and one-line story. Plus a fifth card,
"All locations (MSO view)", that treats the four shops as one group.

### Screen 2: Owner scoreboard (`/demo/[shop]`)
The hero screen. Top to bottom:
1. **Earned level badge + overall score**, with the **pulse** beside it
   (30-day arrow and delta, "trending down 6 pts, mostly touch time").
   Earned level and pulse are two different things; see `SCORING.md` §5.
2. **Gate banner** when a safety gate applies ("Capped at Advanced: pre/post
   scan rate is 80%. Scans are a safety gate with no grace period.").
3. **Provisional banner** when coverage < 70%, with "Connect QuickBooks to
   score Financial performance" style calls to action from `missingSources`.
4. **The leak list:** top 5 leaks ranked by **dollars per month** (see "Leak
   dollars" below). This is the money shot.
5. **Eight area tiles:** score, level, coverage, and the **next target** from
   `nextTarget()` written in plain words: "Estimating 55 → 60 (Established):
   cut post-blueprint supplements from 16% to 11.8%."
6. **Weekly trend chart** of the overall score with the earned-level line
   stepped under it (use `earnedLevels()` on `shop.weekly`). Ridgeline's slow
   month must show "at risk" without a demotion; Summit's must show a promotion.

### Screen 3: Area drill-down (`/demo/[shop]/[area]`)
One row per metric: value, score, level, the **eight level-threshold values**
(from `levelThresholds()`), formula, window, data source, owner, and "low data"
or "Not connected" states. Lower-is-better metrics must read naturally
("Elite ≤ 5%").

### Screen 4: Role views (`/demo/[shop]/role/[role]`)
One screen per role in `PRODUCT.md` (owner, manager, estimator, parts, front
desk, tech). Each shows only that role's numbers (filter `METRICS` by `owner`)
plus their daily list (stalled cars, updates due, open credits; fake the list
rows). This sells "how do my people work with it day to day."

### Screen 5: Accountability loop (`/demo/[shop]/plan`)
For each red metric (score < 60): the assigned Mike lesson (`metric.lesson`),
who owns it, a 30-day verify window, and status (assigned, in progress,
green and closed, escalated to owner). Static fake data is fine; the point is
to show the LMS loop.

### Screen 6: MSO roll-up (`/demo/group`)
Table of locations × areas (heatmap by level), group overall, total leak
dollars per month across locations, and the worst location per area. Sort by
dollars at stake.

### Screen 7: Metric Studio (`/demo/studio`)
Taylor asked for this directly: the scoring spreadsheet is too hard to work
through, so make it **one metric per card**, keyboard-driven, so he and Mike
can review all 32 quickly and stay engaged.
- Card shows: name, area, formula, window, source, provenance
  ("industry" vs "proposed" badge), the four anchors as editable fields, the
  live eight-level threshold strip, and a live preview of how each sample shop
  scores on that metric.
- Buttons: **Approve**, **Needs Mike**, **Skip**; arrow keys move between
  cards; a progress bar ("14 of 32 reviewed").
- Persist edits in `localStorage` and offer **Export JSON** (anchors + weights
  + notes) so the result can be pasted back into `lib/scoring/config.ts`.
- Area weights editable on a summary card at the end, with a live re-score of
  all four sample shops.

### Screens O1–O6: Onboarding (`/demo/onboarding/[step]`)
Follow `ONBOARDING.md` and the clickable reference in
`preview/onboarding-wizard.html`: connector page with in-place sign-in, "where do you
think you rank", "here's what we found" (you vs the data, data health, setup
problems with expert-help paths), a day in the life, pick your first targets
and action plan, and done. Build this right after the owner scoreboard: it is
the second most important part of the demo.

### Screen 8: Shop TV scoreboard (`/demo/[shop]/tv`)
Follow `PLATFORM.md` and `preview/shop-tv.html`. Wins come from the activity log.

## Leak dollars (for the leak list)

Scores rank and motivate; **dollars prioritise**. For the demo, estimate each
leak's monthly dollars from the shop profile with these simple, documented
formulas (put them in `lib/scoring/leaks.ts`, label them "estimate"):

| Leak | Monthly $ |
|---|---|
| Estimate leakage | `missedPerRO × monthlyROs` |
| Supplements after blueprint | `(supplement_ratio − 5%) × avgRO × monthlyROs × 0.25` (capacity lost to stalled cars, conservative) |
| Touch time | `(3.5 − touch_time) ÷ touch_time × monthlyROs × avgRO × labor share 0.35 × GP 0.6 × 0.25` (a quarter of the extra capacity is sellable) |
| Billing leakage | `(billing_leakage% − 0.5%) × monthlyROs × avgRO` |
| Parts GP | `(32% − parts_gp%) × parts share 0.45 × monthlyROs × avgRO` |
| Calibrations missed | `(95% − calibration_capture%) × monthlyROs × 0.3 calibrations/RO × $250` |
| Credits over 30 days | `credits_over_30% × parts buys/mo` (cash, label it "cash, not profit") |

Only show a leak when the metric is below its 90 anchor. Constants live in one
place so Taylor and Mike can tune them. These are demo estimates, not claims.

Each leak also shows **steps**: the value for each level above today, next
level first, with the dollars a month that step recovers versus today
(`metricSteps` in `lib/scoring/leaks.ts`). Owners see that 24% → 25% parts
margin is worth about $1.6k/mo, not only the full gap to Elite. Every metric
in "Metrics that matter" shows its next step the same way.

Sample shops are sized like real ones (Taylor, Dec 17): an average shop does
about $350k a month, many do more, lots of small shops do less. Ridgeline
~$352k, Summit ~$644k, Canyon ~$483k, Mesa ~$187k.

## Acceptance checklist

- [ ] `npm run typecheck` and `npm run build` pass.
- [ ] Ridgeline: overall ≈ 53.2, Progressing; leak list leads with parts margin
      (~$12.7k/mo), estimate leakage (~$11.2k) and supplements (~$9.7k) at
      ~$352k/month in sales.
- [ ] Summit: ≈ 86.8, Premier; weekly chart shows the promotion.
- [ ] Canyon: scores ≈ 85.3 but the badge says **Advanced**, with the gate banner.
- [ ] Mesa: Provisional, with connect-your-systems calls to action.
- [ ] Changing an anchor in Metric Studio updates thresholds and sample-shop
      scores live, and Export JSON round-trips.
- [ ] Every figure carries the sample-data label. No real shop names.
- [ ] Works at phone width (owners will open it on a phone) and passes axe.
- [ ] Onboarding: connecting a provider raises the coverage meter; O3 shows
      Ridgeline's guesses vs measured levels and at least four setup problems;
      O5 builds a plan with three targets and two setup/help items.
- [ ] Add a small test file for `lib/scoring/engine.ts` covering the four
      shops above, monotonic scoring for both directions, `valueForScore`
      inverting `scoreMetric`, and the earned-level rules.

## Out of scope for the demo

Auth, real integrations, a database, billing, emails. Stub the morning email
as a static preview card on the owner screen if there's time.

## Decisions still open (don't block on these; use the config as is)

1. Anchors marked `provenance: "proposed"` need Mike's sign-off (Metric
   Studio is how that happens). Capture and Marketing anchors are the weakest.
2. Should Financial performance stay at 20%? It mostly measures the outcome of
   the other seven areas. Alternative: 10%, moving weight to Operations and
   Estimating.
3. A typical shop lands in Progressing (Ridgeline ≈ 53). If the first score a
   shop sees should feel fairer, move the 60-point anchors toward the industry
   average. Decide on purpose.
4. Which of the seven executive functions launch (site marks CRO/HR/CTO/CEO as
   "soon").
