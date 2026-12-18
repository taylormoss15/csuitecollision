# Onboarding flow (demo screens O1–O7)

> **Round 2 (Dec 15) supersedes the details below where they differ.** Flow:
> **Connect › Where you rank › Your team › What we found › Start free month ›
> First targets › You're set** (step bar with › separators and "Step N of 7").
> - **Connect first what takes longest to tabulate** (CCC estimating and
>   management). We start crunching the moment they connect.
> - **Phones, texting and training are multi-select.** Phones adds GoTo
>   Connect, Podium Phones, Hey Lily. Training adds Collision Advice; the
>   C Suite Collision LMS is on by default.
> - **Where you rank** shows one headline metric per area with the eight level
>   ranges as buttons (e.g. touch time Elite ≥ 4.5 hrs, Premier 4–4.5), built
>   from the anchors with `levelThresholds()`. A sticky bar shows their guessed
>   overall level; "What we found" opens with **You thought vs Your numbers say**.
> - **Your team** comes before results so it can be done while we tabulate.
>   Each invite has name, email and role; each person gets an email with their
>   username and a one-click sign-in link (passwordless) to their role view.
> - **What we found** shows a "We're crunching your numbers" state until
>   tabulation finishes, with progress per source and "we'll email you when
>   it's ready; you'll pick up right here". Instant if we already have the
>   shop's CCC data. Then: overall guess vs data, leak list with **only the
>   top leak visible** (the rest blurred behind "Start your free trial"),
>   per-area guess vs number, "What we can't measure correctly yet" (setup
>   problems, each with what it blocks), and "Still coming in".
> - **Start free trial:** plan picker (Scorecard free, C-Suite $999
>   recommended, or $399 for pilot shops, MSO $399/location), card captured
>   by the payment provider, $0 today, first charge after the pilot's 2–3
>   free months (day 30 for other shops), reminder email 3 business days before,
>   one-click cancel. "Skip" keeps the free scorecard (score + top leak).
> - **First targets** (needs the trial): top 3 recommendations pre-checked,
>   "View more" reveals alternates, max 3. A separate "Fix what we can't
>   measure yet" section where each setup problem gets "Myself" or "Get help";
>   both feed the 30/60/90 plan.
> - Reference: `preview/onboarding-wizard.html`.
>
> **Round 3 (Dec 15):** step 0 **Your business**: one shop, multiple locations
> (MSO) or partner (paint company, insurer, consultant). MSO path shows **bulk
> onboarding**: upload a locations spreadsheet or pull locations from CCC ONE
> enterprise, connect group systems once (CCC enterprise, group accounting and
> payroll), invite each location manager to finish their location (phones,
> team, their own "where you rank"), with a status per location. Partners
> book a call and get a branded invite for their shops.
> The connect bar reads "We can measure N% of your scorecard" with "70%:
> official score" marked. Team step has 10 rows with the business email
> domain filled in (caret before the @). "What we found" shows the range they
> guessed next to their 90-day average and how many levels apart.
> **Pricing (Taylor, Dec 17):** scorecard free for good (score, levels,
> guesses vs numbers, TV scoreboard, #1 leak); paid C-Suite plan holds the
> insights (full leak list, plan, lessons, role views, morning email,
> follow-up). Pilot shops get 2–3 free months with a card, then $399/mo;
> the standard price is $999/mo.

Goal: in about 20 minutes an owner connects their systems, guesses where they
rank, sees what the data really says (including what's missing or set up
wrong), meets the daily routine, and leaves with three targets and a plan.

The provider lists live in `lib/onboarding/providers.ts` so Taylor can edit
them without touching UI code.

Route: `/demo/onboarding/[step]`. Use the Ridgeline sample shop as the shop
being onboarded. Progress bar across the top; every step can be skipped and
come back later.

---

## O1. "What does your shop use?" (connector page)

One card per category, in this order: **Estimating, Management system,
Finances, HR and payroll, Parts, Phones, Texting and reviews, Scans and
calibrations, Training.** Each card asks its plain question ("What do you
write estimates in?") and shows the providers as logo tiles plus "Something
else" (free text, so we learn what to build next).

**Yes, they connect right here.** Picking a provider opens the right flow in
place, by `connect` method:

| Method | What the shop sees | Examples |
|---|---|---|
| `oauth` | "Sign in with QuickBooks" popup → back with a green check. We never see a password. | QuickBooks Online, Xero, Gusto, Google Business Profile, RingCentral |
| `approve` | Step-by-step card: "In CCC ONE, open Secure Share → find C Suite → Approve." Status shows **Waiting for approval** until data arrives. We email them when it does. | CCC ONE, Mitchell, Qapter, ADP Marketplace, PartsTrader |
| `file` | Drag-and-drop, or "Install the desktop helper" for systems that only run on a shop PC | QuickBooks Desktop, CIECA BMS/EMS estimate files, scan reports |
| `ours` | Toggle on. Nothing to connect. | C Suite front desk, texting, LMS |
| `manual` | "We'll set this up with you" → books an onboarding call or invites their bookkeeper | Bookkeeper/CPA handles the books, whiteboard production |

**Clickable preview:** `docs/demo-build/preview/onboarding-wizard.html` is a
single-file prototype of O1–O6 with Ridgeline's data. Open it in a browser.
Treat it as the reference for flow and copy; build the real screens in the app.

**Connection health (connections are long-lived, but they do break).** Every
connection shows one of: Connected (last sync time), Waiting for approval,
**Needs reconnecting**, File received, Not set up. Needs reconnecting happens
when a sign-in expires or is revoked, the person who connected it leaves, or a
desktop helper stops sending. When it happens: freeze the affected scores (no
demotion), show a red card with a one-click Reconnect and "Send to my
bookkeeper", alert the owner by email/text, and say what is frozen ("Financial
scores frozen at Nov 30"). The preview shows this on QuickBooks.

Rules:
- The three **required** categories (Estimating, Management, Finances) show a
  "needed for your full score" tag. Everything else says which areas it
  unlocks (derive from `feeds` → `METRICS[].sources` → areas).
- A live meter: "Your score will cover 74% of the scorecard" updates as they
  connect, using the same coverage math as `scoreShop()`.
- **Invite someone else to connect it**: the owner often doesn't hold the
  QuickBooks or CCC login. Each card has "Send to my bookkeeper / office
  manager", which emails a one-card link.
- Never ask for and store a vendor password. If a vendor only offers
  password access, it goes to `manual`.

## O2. "Where do you think you rank?"

While the data loads behind the scenes, the owner rates themselves. This is
the setup for the best moment in onboarding (O3).

- One screen per area (8), quick and tappable: the area name, a one-line
  "what this means", and the eight levels as a vertical picker with a plain
  description of what a shop at that level looks like.
- Under it, 1–3 **headline metric guesses** for that area, as sliders with the
  level bands drawn on them (e.g. "About what % of your final bill comes in as
  supplements after the blueprint?"). Use the metric with the highest weight
  in each area, plus touch time and calibration capture.
- Keyboard and thumb friendly; "Not sure" is always allowed.

## O3. "Here's what we found" (first pass)

Three sections:

1. **You vs the data.** Each area: their guess next to the measured level,
   with a short line where they differ by 2+ levels ("You guessed Premier on
   Estimating. Your data says Progressing: 32% of jobs get supplemented after
   production starts."). Where we can't measure yet, show their guess with a
   dotted outline and "We'll check this when X is connected."
2. **Your score (provisional or final)** with the leak list in dollars, same
   components as the owner scoreboard.
3. **Data health.** Every metric gets one of four states, grouped by area:
   - ✅ **Scored**
   - ⏳ **Waiting**: connection pending (e.g. CCC approval)
   - ⚠️ **Not enough data**: below `minSample`
   - 🛠 **Setup problem**: we can see the data but it's set up in a way that
     breaks the number. Each comes with the evidence and a fix path.

   Setup problems to detect and show (fake the evidence in the demo):

   | Problem | Evidence shown | Fix path |
   |---|---|---|
   | Cost of sales not split by profit center | "All COGS sits in one account" | Chart-of-accounts setup (self-serve guide or expert) |
   | Owner expenses mixed into the business | "Personal-looking vendors in expenses" | Bookkeeper cleanup |
   | Books on cash basis | "No A/R or A/P balances" | Switch to accrual (CPA) |
   | Repair start date missing | "62% of ROs have no repair start date" | Process fix + Mike lesson |
   | First promise date overwritten | "Promise date changed after it passed on 40% of ROs" | We snapshot from today on |
   | Techs not clocked to ROs | "No time-clock entries in 90 days" | Process fix, or accept flagged hours only |
   | Blueprint version not marked | "Can't tell which estimate was locked" | Lock-blueprint step in the estimator routine |
   | Direct and indirect payroll mixed | "One payroll expense account" | Payroll mapping (expert) |

   Every problem offers **Fix it myself** (opens a how-to) or **Get expert
   help**. Expert help becomes an action-plan item in O5. Most owners will
   recognise their books need help; make asking for it feel normal, not
   embarrassing ("Most shops need at least one of these").

## O4. "A day with C Suite" (day in the life)

A swipeable walkthrough, one card per role, using Ridgeline's real numbers:

| Time | Who | What they see |
|---|---|---|
| 6:45 AM | Owner | Morning email: GP$ month to date vs target, pulse, top leak, one decision |
| 7:30 AM | Manager | Production meeting screen: stalled cars by reason, touch time, cars at risk of missing the promise date |
| 9:00 AM | Estimator | Estimate checker flags 3 missed operations ($412) before the blueprint is locked |
| 11:00 AM | Parts | Open credits over 30 days, back orders that will stall a car |
| 2:00 PM | Front desk | Updates due today, unsold estimates to follow up |
| 4:30 PM | Techs | Hours produced today vs target, nothing else |
| Weekly | Everyone | Red metric → Mike lesson assigned to its owner, 30-day verify |

End with **Invite your team**: name + phone/email per role, pre-filled roles.

## O5. "Pick your first targets" (action plan)

- We **suggest three targets**, ranked by dollars per month with an effort
  tag (quick win / process change / needs help). For Ridgeline: estimate
  leakage capture 66% → 80%, post-production supplements 32% → 20%, parts
  GP 24% → 27% (flagged "needs QuickBooks reconnected"). Touch time, promise
  date and calibrations are the alternates. Use `nextTarget()` and the leak model.
- The owner can swap any suggestion for another red metric. Max three at a
  time; the rest go on a "next up" list.
- Each target gets: from → to value, a 90-day date, an owner (role/person),
  the Mike lesson, and the dollars it's worth per month.
- **Setup actions sit alongside targets** in the same plan, because fixing the
  data comes first for many shops. Types of action-plan item:
  - **Target**: move a metric (as above)
  - **Fix data**: e.g. "Split COGS by profit center"
  - **Get help**: e.g. "Hire a collision-savvy bookkeeper to clean up the
    books" (we can refer one), "Bring in a calibration partner",
    "Hire a part-time parts manager"
  - **Train**: a Mike lesson for a role
  - **Process**: e.g. "Start a 15-minute daily production meeting"
- Show the plan as 30/60/90-day columns.

## O6. "You're set"

Summary: score (provisional/final), three targets with dollars, setup items,
who's invited, what happens next (first morning email tomorrow, check-in in
30 days, kickoff call with Mike for C-Suite tier). One button: "Go to my
scoreboard".

---

## Data needed for the demo

Add to `lib/scoring/sample-shops.ts` (or a sibling file) for Ridgeline:
- `selfRating`: per area, the level the owner guessed (make Estimating and
  Operations 2+ levels too optimistic; Marketing about right).
- `dataHealth`: per metric, one of `scored | waiting | low_data | setup_problem`
  with an evidence string for setup problems (use the table in O3).
- `suggestedPlan`: the three targets and two setup items above.
