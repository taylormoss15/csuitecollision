# CCC ONE report exports: what they give us, what's missing, how to store them

Dec 2026. Based on reviewing one real multi-shop export: 16 Excel reports,
about 80 shops, 11 weeks. **This repo is public, so no shop names, customer
details or dollar results are in here.** The files themselves must never be
committed; keep originals in a private bucket.

Table design: `ccc-schema-draft.sql` (beside this file). It was tested by
applying it after migrations 0001–0005 on Postgres 16 and loading all 16
reports into it. It is a draft: nothing applies it yet.

## What each report is for

| CCC report | Goes to | Drives | Watch out for |
|---|---|---|---|
| Cycle Time RO Completion | `repair_order` | Touch time, key-to-key | "Repairs Started" just copies "Vehicle In" on 3 of 4 jobs. Day counts are weekdays counting both ends; our key-to-key is calendar days |
| Repair Phase Cycle Time | `repair_phase` | Real production start, where cars wait | About 80% of completed jobs have a usable production phase. A third of phases have actual hours exactly equal to target, so they were probably auto-filled |
| Vehicles Delivered | `repair_order` | Sales, job cost, job GP | "Target Date" is the current date, not the first promise. Includes a few future deliveries. The sales figure includes tax |
| Production Schedule | `ro_snapshot` | Open cars, WIP, stalled cars, TV | One moment in time: has to be saved daily. Scheduled-out date is blank on most open cars |
| Captured Jobs Detail | `estimate` | Close rate | Unsold rows have no id (they say "Opportunity"); the created timestamp is unique and works as the key |
| Supplements | `estimate_version` | Supplement growth per job | No dates on versions. `TTL` rows are total losses: exclude those jobs. "Lock Status" means the version was committed, not that the blueprint was signed off |
| Labor Hours (by Technician) | `labor_assignment` | Labor GP, tech output | Some shops flag hours, some clock, some do neither. Contains house accounts ("Shop Tech") |
| Timecard History | `time_entry`, `time_entry_revision` | Days worked, edited hours | An edit log, not a timesheet: no clock-out. Fewer than a third of the shops appear |
| Parts Detail | `part_order` | Parts GP, order and invoice dates | Lines repeat (ordered row, then invoiced row): only count invoiced rows as cost |
| Part Status | `part_order` | Back-orders, open parts | Open jobs only |
| Credit Memos (by Vendor) | `part_return` | Open credits, return reasons | A third of rows are "Correction" (bookkeeping, not a real return). Leave them out of return rates |
| Sales Journal | `sales_posting` | Monthly sales by type | Corrections post as new rows, so always sum; never overwrite |
| Receipts | `payment` | Collections, write-offs | Write-offs sit in the same list as payments; voided rows are included |
| Accounts Receivable Detail | `ar_snapshot` | DSO, aging, credit balances | One moment in time. Nearly half the rows are credit balances, so show owed and credits separately |
| Diagnostic Scan Report | `scan_event` | Scan rate, calibrations | Only connected scan vendors. Some vendors never say pre or post |
| Workfile Activity | `ro_note` | Customer contact | No date and no author, and each note type appears once per job. Can't measure timing or volume |

## What we can score from this

| | Metrics (of 32) |
|---|---|
| **Usable now (8)** | Touch time, key-to-key, WIP, credits over 30 days, parts GP, DSO, close rate, scan rate (connected vendors only) |
| **Rough version only (9)** | Total GP, labor GP and direct labor % (CCC cost has no payroll taxes, benefits or overhead); billing leakage (write-offs only); hours per tech-day; parts accuracy (return reasons); supplement ratio (from first estimate, not blueprint); calibration capture; comebacks (warranty jobs, repeat VINs) |
| **Not from these files (15)** | Net profit, supplements after production start, leakage capture, promise date, follow-up in 48 hrs, update compliance, NPS, rework, calls answered, status calls, lead response, all four Marketing metrics |

## What to ask for next, in order

1. **The Location column on every report** (or one export per shop). RO numbers
   repeat across shops, and 11 of the 16 reports don't say which shop a row
   belongs to.
2. **Estimate lines and version dates** (CIECA BMS/EMS files, or CCC Secure
   Share). Unlocks all of Estimating, including the missed-operations checker,
   and calibration capture.
3. **The same date range for every report, 12 months back.** Parts Detail covered
   only the last few weeks of deliveries in this export, so parts margin can't be
   compared with the other numbers.
4. **Production Schedule and A/R every day from now on.** First promise date and
   stage changes only exist if we save them as they happen.
5. **A timesheet report** with clock-in, clock-out and hours for every shop.
6. **Workfile notes with date and author**, plus CCC survey (CSI) scores.
7. **QuickBooks P&L by month and payroll** for net profit and true labor cost.
8. **Google reviews and phone logs** for Marketing and Capture.
9. **A setup sheet per group:** shop list, DRP list, labor rates, which phases
   mean "waiting", which CCC names are real technicians.

## Storage rules this data taught us

1. **A job is shop + RO number, never RO number alone.** Matching on RO number
   alone merged different shops' jobs in our load test.
2. **Say how we know the shop** (`location_basis`): `reported` by CCC, `matched`
   by job, or inferred from the `estimator`. If a vehicle disagrees or nothing
   fits, the row goes to `import_unplaced` and stays out of scores.
3. **Every row points to its file** (`import_batch`), and every load is checked
   against the report's own grand total. The same file twice changes nothing.
4. **Snapshots and events are different.** Production Schedule and A/R are saved
   per day. Sales, payments, returns and scans are only ever added.
5. **CCC names are not app users.** Estimators and techs go in `source_person`
   (no email needed) and link to `person` when someone joins.
6. **Translate words once.** Shop names, insurer spellings (hundreds) and repair
   phases (47 names) map to ours in alias tables, not in dashboard code.
7. **Customer names and phones live in `customer`**, away from the numbers.
   Dashboards and the TV never read it. Claim numbers and VINs are also private.
8. **Leave out:** test records, placeholder staff, future deliveries, zero-hour
   jobs (from touch time) and total losses (from cycle time and supplements).

## Rule changes to decide with Mike

- **Touch time start:** use the first body, paint, frame or mechanical phase and
  fall back to "Repairs Started" only when there is no phase.
- **Supplement ratio:** show "growth from first estimate" as its own number until
  version dates arrive. Scoring it on the after-blueprint anchors is unfair.
- **Key-to-key and touch time anchors:** check them against real shops before
  launch. See the private results; the current key-to-key scale is too steep.
- **Scan rate:** only score shops whose scan vendor is connected, and don't trip
  the safety gate on "unknown" pre/post.
- **GP from CCC:** label it "job GP" so nobody confuses it with the P&L.

## Loading order

Shops and aliases → people → repair orders → estimates and versions → phases →
labor → parts and returns → sales, payments, A/R → scans and notes → rebuild
`metric_value` → score. Everything after "repair orders" can rerun on its own.
