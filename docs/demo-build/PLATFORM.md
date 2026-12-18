# Platform pieces beyond onboarding

## Shop TV scoreboard (`/tv/[token]`)

Built Dec 2026: `app/tv/[token]` (the TV), `app/dashboard/tv` (owner/manager
page with the link: copy, make a new link, turn off), `lib/tv/service.ts`
(display link and board) and `lib/tv/production.ts` (month-to-date production,
pace and cars that close the gap, shared with the owner home). Production comes
from `repair_order` and `production_target` once the CCC connector fills them;
until then `lib/connectors/sample-production.ts`, labelled on screen.

A full-screen page for the TV on the shop floor: "look at that, we're all
working toward it together." Reference: `preview/shop-tv.html`.

- Overall score, level badge and a ladder showing progress to the next level
  ("6.8 points to Established").
- Pulse ("▲ 1.2 pts this week").
- The three team targets with progress bars and owners.
- Date and time in the header.
- **Monthly production vs target:** dollars delivered vs the month's target,
  a bar with a marker for where the shop should be today (work days elapsed),
  cars delivered vs car target, a pace projection ("on pace for $537,800,
  $50,200 short"), and **cars that close the gap**: open repair orders ranked
  to cover the shortfall, each with value, stage, blocker and due date
  (blockers in amber). Source: CCC repair orders and production status.
- Today's numbers: cars delivered, hours produced, touch time, calls answered.
- Money won back this month from the targets.
- A wins wall fed by the activity log (checker catches, best days, reviews,
  credits collected). Celebrate people by first name; never show a
  person's miss on the TV.
- No sign-in on the TV: a read-only, revocable display link per shop.
  Big type, readable from 30 feet, dark background, auto-refresh every 15 minutes.

## Activity log (everything we send and every interaction)

Log every email, text and in-app interaction, per shop and per person, in one
append-only table. It drives the wins wall, escalation ("lesson assigned 14
days ago, not opened"), engagement reporting for MSOs, and support.

| Field | Example |
|---|---|
| `at` | 2026-12-15T13:45:00Z |
| `shop_id`, `user_id` | ridgeline, sam |
| `channel` | email · sms · web · tv · system |
| `kind` | invite_sent, magic_link_sent, login, morning_email_sent, email_opened, link_clicked, lesson_assigned, lesson_completed, target_set, target_hit, level_changed, pulse_warning, connection_broken, reconnect_prompt_sent, trial_started, bill_reminder_sent, charge_succeeded, cancel |
| `ref` | email id, lesson id, metric id, connector id |
| `meta` | JSON (subject line, template version, delivery status) |

Store provider message ids (e.g. from the email service) so delivery, open and
bounce events update the same row. Show the owner a readable timeline per
person; never show message bodies to other staff.

## Our own tools that plug in

- **Estimate Audit tool:** this is the `rulesEngine` integration. It produces
  leakage capture, missed $/RO and calibration capture, and powers the
  estimator's "estimate checker" view. Build it in, not as a separate app.
- **Production board (optional):** a board of cars by stage with stall
  reasons. Not required (shops have CCC's), but owning it gives us clean
  repair-start and stall-reason data, which fixes our hardest data problem
  (touch time). Offer it, don't force it.
- **CCC data:** through CCC Secure Share we can pull estimates, supplements,
  repair orders, production dates, parts lines and more. CCC is the first
  integration to build and the one that unlocks the most metrics.

## Billing (trial)

Pilot shops: 2–3 free months (per shop, set by staff on the shop's admin page;
default 3), then $399/mo for C-Suite. Other shops: 30-day free month, then the
standard price ($999/mo C-Suite). Card required, on the plan they pick. Reminder email 3
business days before the first charge, one-click cancel in the app, and log
every billing event. Check state automatic-renewal rules (disclosure at
sign-up, reminder, easy cancel) with counsel before launch.
