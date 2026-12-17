# Integrations: what we hook into, and why

Short answer: **three integrations unlock about 80% of the score.**

1. **Estimating data (CCC ONE first, then Mitchell and Audatex).** Estimating,
   leakage, calibrations, scans, close rate, and with workfile dates most of
   Operations and Customer experience.
2. **QuickBooks (plus payroll), with a required chart-of-accounts setup at
   onboarding.** Financial performance and Labor.
3. **Our own phones and texting layer (the front-desk product).** Capture and
   Customer experience. Owning this layer turns the hardest metrics into easy ones.

The ids below match `IntegrationId` in `lib/scoring/config.ts`.

| Id | Systems | Metrics it feeds | What's hard | Difficulty | Phase |
|---|---|---|---|---|---|
| `estimating` | CCC ONE (via CCC Secure Share, CCC's app-developer network; the shop authorizes sharing), Mitchell Cloud Estimating, Audatex/Qapter. **Fallback: CIECA BMS/EMS export files** uploaded or dropped in a folder | Supplements, leakage, calibrations, scans, close rate, parts GP (partial), touch time, key-to-key, promise date | Access is a partner/political process; CCC can slow you. Must know which estimate version was the locked blueprint | Med | Launch |
| `management` | CCC ONE workfile, Mitchell RepairCenter, Shopmonkey, Tekmetric, Shop-Ware, Steer, Rome, etc. | Touch time, key-to-key, WIP ratio, promise date, tech hours, billing leakage | Date quality: "repair start" often blank or back-filled; promise dates overwritten (snapshot the first one) | Med–Hard | Launch |
| `rulesEngine` | **Ours.** OEM repair procedures, P-pages / not-included operations, ADAS rules, VIN decode | Leakage capture, calibration capture | This is the IP: the rules are the product | Easy data, hard IP | Launch |
| `partsPlatforms` | PartsTrader, OEC CollisionLink, CCC Parts, vendor statements | Parts GP, parts accuracy, credits over 30 days | True cost needs vendor invoices; credits live in three places and nobody reconciles them | Med–Hard | Day 30 |
| `accounting` | QuickBooks Online (API), QuickBooks Desktop (Web Connector) | Total GP, net profit, DSO, labor GP, billing leakage | Chart of accounts not split by profit center; owner perks in expenses; cash vs accrual | Med–Hard | Day 30 |
| `payroll` | QuickBooks Payroll, Gusto, ADP | Direct labor %, labor GP, hours per tech | Direct vs indirect payroll split must be set up at onboarding | Med | Day 30 |
| `phones` | **Ours** (front-desk product), or RingCentral / Weave via API | Calls answered live, status calls per RO | Needs call classification ("where's my car?") | Easy if we own it | Day 60 |
| `texting` | **Ours**, or Podium / Kenect / Broadly via API | Follow-up within 48h, lead response time, update compliance | Messages sent from personal phones are invisible | Easy if we own it | Day 60 |
| `googleBusiness` | Google Business Profile API | Reviews per 100 ROs, rating, review response rate | Shop must grant access | Easy | Launch |
| `listings` | Mike's profile tool | Listing accuracy | Coverage of directories | Easy | Launch |
| `survey` | Our NPS survey, or insurer CSI feed | NPS | CSI feeds are hard to get; own survey needs volume | Med | Day 60 |
| `scanTools` | asTech, Repairify, OEM scan-tool reports | Scan rate (proof), calibration capture (proof) | A scan line on the estimate isn't proof it happened | Hard but defensible | Day 60 |
| `manualLog` | One-tap logging in our app | Comebacks, internal rework | No system captures it; infer comebacks from repeat VINs within 90 days, confirm by tap | Hard | Day 60 |

## Phasing

- **Launch (estimate + management data only):** Estimating, Operations (minus
  parts), calibrations, scans, close rate, promise date, Marketing. Enough for
  the "missed dollars" demo and the leak list. Most shops will be
  **Provisional**, which is an honest push to connect more.
- **Day 30:** QuickBooks + payroll + parts platforms → Financial and Labor.
- **Day 60+:** phones, texting, survey, scan-tool reports, rework logging.

Don't hold launch for Labor clocking or comebacks: hardest data, slowest to sell.

## Do connections keep pulling data long term?

Yes, with monitoring. None of these needs the shop to log in again day to day.

- **Sign-in connections (OAuth: QuickBooks Online, Xero, Gusto, Google):** we
  hold a refresh key and renew access in the background (QuickBooks access
  lasts about an hour and renews automatically). They break if the shop
  revokes access, the person who connected loses access, or the key goes
  unused too long or hits the vendor's maximum lifetime (Intuit tightened its
  refresh-token policy recently: check current terms). Daily syncs keep keys fresh.
- **Approved-in-vendor connections (CCC Secure Share, Mitchell, ADP
  Marketplace):** stay on until the shop turns them off in that software.
- **Files and desktop helper:** keep working while the shop PC is on and the
  helper is installed; alert when no file arrives for 2 days.

Design rule: every connection reports health, a break freezes the affected
scores and alerts the owner, and reconnecting is one click (see ONBOARDING.md).

## For the demo

No real integrations. Each sample shop has a `connected` list; show connected
systems as green chips and the rest as "Connect" buttons that do nothing but
explain which metrics they would unlock (derive this from `metric.sources`).

## To verify before building real integrations

- Current CCC Secure Share terms for third-party analytics apps
  (https://cccsecureshare.com/), and whether shops can export BMS freely.
- Mitchell and Audatex partner programs for estimate line data.
- QuickBooks Online API rate limits and Desktop Web Connector support.
