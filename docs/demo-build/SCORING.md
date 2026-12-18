# How scoring works

All numbers live in `lib/scoring/config.ts`; the logic lives in
`lib/scoring/engine.ts`. This file explains the rules in plain English so
Taylor and Mike can argue about them.

## 1. Levels

Eight levels, absolute thresholds, **no curve**: every shop can reach Elite.

| Level | Score |
|---|---|
| Elite | 90+ |
| Premier | 80–89 |
| Advanced | 70–79 |
| Established | 60–69 |
| Progressing | 50–59 |
| Developing | 40–49 |
| Foundational | 30–39 |
| Emerging | 0–29 |

The same levels apply to a single metric, to an area and to the overall score.

## 2. Raw metric → 0–100

Each metric has four anchors: the raw values that score **0, 60, 90 and 100**.
The score is a straight line between anchors, capped at 0 and 100.

- **60** ≈ where a typical shop lands (start of Established).
- **90** = the top-shop standard (Elite on that metric).
- **100** = best in class.

Lower-is-better metrics (supplement ratio, DSO, WIP ratio…) just have anchors
in descending order. `valueForScore()` inverts the line, which is how the eight
per-level threshold values are produced (Total GP%: Elite 45, Premier 42.7,
Advanced 40.3, Established 38, Progressing 36.7…).

## 3. Roll-up

1. **Area score** = weighted average of the area's metrics that have data.
2. **Overall score** = weighted average of the scored areas:
   Financial 20 · Operations 15 · Estimating 15 · Labor 12 · Capture 12 ·
   Customer experience 10 · Quality and safety 8 · Marketing 8.
3. **Missing data is reweighted, never scored as zero.** An area needs data
   covering ≥ 50% of its weight to get a score, otherwise it shows "Not scored:
   connect X". The overall ranking is **Provisional** until ≥ 70% of total
   weight is covered.
4. **Ratios drive scores, dollars drive priorities.** Missed $/RO is not in
   the score (it overlaps capture rate and depends on severity mix). It drives
   the leak list.

## 4. Safety gates (immediate, no grace period)

- Repair quality and safety < 60 → overall level capped at **Advanced**.
- Pre/post scan rate < 95% → **Elite barred** (capped at Premier).

A shop that skips calibrations must not reach Elite on margin. This protects
credibility with OEMs and insurers. Performance metrics get a grace period;
safety does not.

## 5. Ranking vs pulse (protection against one bad month)

- **Earned level** (the badge) is sticky:
  - *Earn* a level: score at/above its threshold at **2 consecutive weekly checks**.
  - *Lose* it: score more than **3 points below** the threshold for
    **4 consecutive weekly checks**. Meanwhile the badge shows "at risk",
    which is when the matching Mike lesson gets pushed.
  - Never drop more than **one level per 4 weeks**.
- **Pulse** is the live 30-day read with an arrow and the main driver
  ("down 6 pts, mostly touch time"). A bad month shows up as a pulse warning,
  not a demotion. Warn at −5 points.

## 6. Data hygiene

- **Windows:** rolling 30 days for Operations, closed last 3 months for
  Financial (and the payroll-based labor ratios), rolling 90 days for everything else.
- **Minimum sample:** each metric has `minSample` (usually 20 ROs; 30 survey
  responses for NPS). Below it, carry the last score forward and mark "low data".
- **Broken integrations freeze scores** and say so. Never demote a shop because
  our sync broke.
- **Outliers:** dollar-weighted metrics cap each RO's contribution at the 95th
  percentile so one huge job can't decide the month.
- **Seasonality:** the 90-day window absorbs most hail/snow surges. Only add
  year-over-year comparison if real data shows we need it.

## 7. Next target

For each area, `nextTarget()` finds the single metric move that reaches the
next level with the fewest metric points, and states it in raw terms:
"Estimating 55 → 60: cut post-blueprint supplements from 16% to 11.8%."
The leak model attaches dollars to it.

## Sample results (engine output, Dec 2026 config)

| Shop | Overall | Badge | Note |
|---|---|---|---|
| Ridgeline (typical) | 53.2 | Progressing | 74% coverage; slow month shows "at risk", no demotion |
| Summit (top) | 86.8 | Premier | Promoted from Advanced after 2 checks over 80 |
| Canyon (skips scans) | 85.3 | **Advanced** (ungated Premier) | Quality 47.5 → gate |
| Mesa (just signed up) | 42.9 | Developing, **Provisional** | 31% coverage, estimate data only |

## Sources for anchors marked "industry"

- Supplement ratios: FenderBender, "Break the supplement mindset" (2021 survey) — https://www.fenderbender.com/articles/16578-break-the-supplement-mindset
- Cycle time, WIP ratio, touch time: Collision Repair magazine, "Uncharted territory" — https://www.collisionrepairmag.com/business/article/15774623/uncharted-territory
- Profit-center GP benchmarks, direct labor %: BodyShop Business — https://www.bodyshopbusiness.com/?p=4386 and https://www.bodyshopbusiness.com/rethinking-shop-profitability/
- Net profit brackets: 2017 FenderBender KPI survey — https://www.fenderbender.com/site-placement/home/article/11507754/2017-fenderbender-kpi-survey
- Calibrations on initial estimate (< 45%): CCC — https://www.cccis.com/news-and-insights/posts/the-current-state-of-calibrations-a-turning-point-for-collision-repair

## Changing the rules after launch (admin console)

`lib/scoring/config.ts` is version 1, the code default. Staff change weights,
anchors and gates in the admin console (`/admin/scoring`) as a draft, preview
which shops move, then publish. Publishing saves the full config as a new
`scoring_config` row (v2, v3, ...) with who published it and why, re-scores
every shop under it, and leaves older score snapshots tagged with the version
they were computed with. Rules for picking action items are versioned the same
way in `action_rules_version`. Area weights must add up to 100 and each
metric's anchors must run in one direction before a draft can be published.
