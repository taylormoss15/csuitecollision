# Data model: how to store everything so we never have to re-collect it

Draft v0.1 (Dec 2026). The demo runs on sample data, but **every sample object
in the demo should already have the shape described here**, so the real
backend is a swap of the data source, not a rewrite. A draft Postgres schema
is in `schema.sql` beside this file.

## Seven rules

1. **The location is the unit, the organization owns it.** A single shop is an
   organization with one location. An MSO is an organization with many. A
   partner (paint company, insurer, consultant) is an organization that is
   *granted* access to other organizations' locations. Never put shop data on
   the user or on the org directly.
2. **Keep raw data forever; scores are derived.** Store every estimate, every
   estimate version, every repair order, every status change and every ledger
   line we pull, with the source system's own id. Scores, levels and leak
   dollars are computed from raw data and can always be recomputed.
3. **Version the scoring config.** Every score snapshot records the
   `config_version` (anchors, weights, gates) it was computed with. When Mike
   changes an anchor, old scores stay as they were and we can re-score
   history under the new config side by side.
4. **Capture history the source doesn't keep.** CCC shows the current promise
   date, status and estimate; we must record every change as it happens
   (first promise date, repair start, stage moves, blueprint lock). Data we
   don't snapshot on day 1 is gone. Start the snapshotting the day a shop connects.
5. **Append-only events for everything people and the system do.** Emails,
   texts, logins, lesson assignments, level changes, connection breaks, billing.
   One `activity_event` table, never updated, only inserted.
6. **Money in integer cents, time in UTC plus the location's time zone.**
   Work days, months and "today" are computed in the location's time zone.
7. **People belong to locations through roles, not to one shop.** An estimator
   can work at two locations; a regional manager sees five.

## Entities

### Who and where
| Table | What it holds | Key fields |
|---|---|---|
| `organization` | Shop owner company, MSO, or partner | `kind` (shop, mso, partner), name, billing customer id |
| `location` | One physical shop | org id, name, address, time zone, labor rates, monthly targets |
| `person` | A human who can sign in | name, email (unique), phone |
| `membership` | Person ↔ location with a role | person, location (or org-wide), role (owner, manager, estimator, parts, front_desk, painter, tech, bookkeeper, regional, partner_viewer) |
| `partner_grant` | A partner's access to a shop | partner org, shop org or location, scope (scores only, full), granted_by, revoked_at |
| `invite` | Pending invites | email, role, location, sent_at, accepted_at, magic-link token hash |
| `display` | A TV scoreboard link | location, token hash, created_by, revoked_at |

### Connections
| Table | What it holds |
|---|---|
| `connection` | Location (or org) ↔ provider: provider id, method (oauth, approve, file, ours, manual), status (connected, waiting, needs_reconnect, uploaded, off), connected_by, last_sync_at, secret reference (vault key, never the token itself) |
| `sync_run` | Each pull: connection, started/finished, records read, cursor/watermark, error |
| `connection_event` | Status changes (broke, reconnected, revoked), append-only |

### Raw data (one table family per source domain, all keyed by `location_id` + source id)
| Table | From | Notes |
|---|---|---|
| `vehicle` | Estimates / ROs | VIN, year/make/model/trim, ADAS equipment from VIN decode |
| `repair_order` | Management system | Source RO id, customer type (insurer/customer-pay), insurer, dates (in, repair start, complete, delivered), total, status. One row per RO, current state |
| `repair_order_event` | **Our snapshots** | Every change to status, stage, promise date, repair start, assigned tech: field, old, new, observed_at. This is where "first promise date" and touch time come from |
| `estimate` | Estimating system | Belongs to an RO (or unsold), estimator |
| `estimate_version` | Estimating system | Every version: original, each supplement, with totals by category, timestamp, and `is_blueprint_lock` |
| `estimate_line` | Estimating system | Line type, operation, part number, labor hours by type, amounts. Needed by the Estimate Audit tool |
| `audit_finding` | **Our Estimate Audit tool** | Estimate version + rule id + rule version: missed operation, $ value, required calibration, status (flagged, added, dismissed with reason) |
| `part_order` / `part_return` / `vendor_credit` | Parts platforms | Order, return, credit with dates and amounts |
| `time_entry` | Management system / payroll | Tech, RO, clock in/out, flagged hours |
| `ledger_entry` | QuickBooks etc. | Account, amount, date, class/department, source txn id |
| `account_map` | Onboarding setup | Shop's chart of accounts → our profit centers (parts, body labor, paint labor, P&M, sublet, overhead). Fixing "costs aren't split" lives here |
| `payroll_entry` | Payroll | Person, period, gross, taxes, direct vs indirect |
| `call` / `message` | Phones / texting | Direction, duration, answered live, classification (status call, new lead), RO match |
| `review` | Google Business Profile | Rating, text, replied_at |
| `survey_response` | Our NPS survey | Score, RO |
| `quality_log` | One-tap logging | Comeback or rework, RO, hours, reason |

### Scoring (derived, versioned)
| Table | What it holds |
|---|---|
| `scoring_config` | Versioned copy of `lib/scoring/config.ts` (anchors, weights, gates, stability), with `effective_from` |
| `metric_value` | Location, metric id, window (e.g. rolling90 ending date), raw value, sample size, data-quality flag (ok, low_data, frozen, setup_problem) |
| `score_snapshot` | Location, as-of date, config version, metric scores, area scores, overall, coverage, provisional, gates applied |
| `earned_level` | Location (and area), level, status (steady, at_risk, promoted, demoted, gated), since. Weekly checks append rows |
| `self_rating` | Onboarding guesses: person, location, metric id, guessed level, guessed range (as shown), config version, created_at. Keeps "you thought vs your numbers" accurate even after anchors change |
| `leak_estimate` | Location, leak type, monthly $, model version, inputs used |
| `data_health_issue` | Location, issue type (costs_not_split, repair_start_missing…), evidence, blocks (metric ids), resolution choice (self/help), resolved_at |

### Plans and accountability
| Table | What it holds |
|---|---|
| `target` | Location, metric, from, to, due date, owner (person or role), status, $ value at creation |
| `plan_item` | Location, type (target, fix_data, get_help, train, process), text, due day (30/60/90), owner, status |
| `lesson` / `lesson_assignment` | LMS lesson (Mike, Collision Advice, I-CAR, ours); assignment to a person for a metric, with assigned/opened/completed/verified dates |
| `production_target` | Location, month, $ target, car target, work-day calendar. Powers the TV pace |
| `win` | Derived from events, approved for the TV wall (person first name, text, location) |

### Money and messages
| Table | What it holds |
|---|---|
| `subscription` | Org, plan (scorecard_free, csuite, mso), locations count, trial_ends_at, status, payment-provider ids. No card data stored by us |
| `activity_event` | Append-only: at, org, location, person, channel (email, sms, web, tv, system), kind, ref, meta JSON, provider message id |

## Are we painting ourselves into a corner? Things the demo must not hard-code

| Risk | Do this instead |
|---|---|
| Treating "the shop" as the account | Org → locations from day 1, even for one shop |
| Storing only the score, level or leak $ | Store raw rows + `metric_value`; recompute anything |
| Guesses saved as a level name only | Save metric id, guessed range text, and config version |
| Promise date / repair start read from CCC "current" fields | Snapshot changes into `repair_order_event` from the first sync |
| One provider per category | `connection` is many-per-location (they can have GoTo and Podium) |
| One role per person | `membership` rows per location |
| Plan prices or level thresholds in components | Read from `scoring_config` and the billing provider |
| The TV page using a staff login | Separate `display` token, read-only, revocable |
| Partner (paint company) seeing shop data by default | Explicit, revocable `partner_grant` with scope, logged |
| Pooling shop data into benchmarks without saying so | Terms of service and a consent flag on the org before any cross-shop benchmark |
| Estimate checker results living only in the audit tool | `audit_finding` rows tied to `estimate_version` and rule version |

## Where to host it

Postgres. The app runs on Cloudflare Workers; connect with Cloudflare
Hyperdrive to a managed Postgres (Neon or Supabase are common choices). Keep
raw-data sync jobs in a separate worker or queue so a slow CCC pull never
blocks the app. Secrets (OAuth refresh keys) go in a secrets vault, referenced
from `connection.secret_ref`. The full system design, sync schedule,
retention tiers and cost per shop are in `ARCHITECTURE.md`.
