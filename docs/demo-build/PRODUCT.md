# The product in one page (for the demo build)

## The problem

Most collision shops leak money in the same ten places. The root cause is
usually a weak front end: estimates written from the outside of the car.

1. Weak blueprinting and teardown → supplements mid-repair, stalled bays
2. Cycle time and too many cars in progress
3. Estimates that leave required operations unbilled
4. Parts: wrong orders, late back orders, uncollected credits, given-away margin
5. Too few techs; pay plans that work against the shop
6. Rework and comebacks
7. Billing and collections leakage
8. Customer updates ("where's my car?" calls) dragging down CSI/DRP scores
9. Missed scans and ADAS calibrations (liability + lost margin)
10. Running the shop on gut feel: nobody watching GP$, net, touch time

## The pitch

> "Your shop is leaking $X a month. We show you exactly where, in dollars,
> and train your people to fix it."

The owner gets:
1. **The scoreboard:** GP dollars and net profit vs what top shops produce,
   plus an overall level (Emerging → Elite) across eight areas.
2. **The leak list:** top 5 leaks ranked by dollars per month. (Free tier:
   blurred, with only #5 shown.)
3. **The playbook:** each leak comes with a Mike lesson assigned to the person
   who owns it.

The best demo moment: run 90 days of a shop's estimates through the checker
live and show the missed dollars.

## How people use it every day

| Role | Daily use | Their numbers |
|---|---|---|
| Owner | 2-minute morning email | GP$ month to date vs target, top leak, pulse |
| Manager | Runs the morning production meeting from the stalled-cars list | Touch time, WIP ratio, key-to-key, promise-date hit rate |
| Estimator | Every estimate goes through the checker before it's locked | Supplement ratio, capture rate, calibrations, scans |
| Parts | Open-credits and parts-stall list | Parts accuracy, credits outstanding, parts GP |
| Front desk | "Updates due today" list | Update compliance, calls answered, lead response |
| Techs | Hours produced vs target, nothing else | Hours per day |

## The intelligence layer: the LMS loop

A metric turns red → the system assigns the matching Mike lesson to the person
who owns that metric → it watches that metric for 30 days → green closes the
item; still red escalates to the owner.

**Measure → diagnose → train → verify.** A consultant does that once a quarter
in person. This does it every day.

The shop's existing LMS (largely unused today) and Mike's Claude tools plug in
here: lessons are keyed by `metric.lesson` in `lib/scoring/config.ts`.

## Pricing (decided by Taylor, Dec 17)

Scorecard free for good · C-Suite $999/mo (includes quarterly group call with
Mike) · Pilot shops: 2–3 months of C-Suite free (staff set it per shop,
default 3), then $399/mo · MSO ≈ $399/location/mo (not revisited). Prices live
in `lib/billing/plans.ts`.

## Strategic angle

The same engine run across many locations is worth far more to an MSO, or to a
paint company that wants to prove value to its shops, than to one shop.
Millions of dollars a month can ride on it for a large MSO. That is why the
demo includes the MSO roll-up screen.
