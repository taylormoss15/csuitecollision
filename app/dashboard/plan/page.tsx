import { Card, H2, MistCard, PageTitle } from "@/components/app/ui";
import { buttonClass } from "@/components/ui/Button";
import { Empty, Gate, TargetCard, money } from "@/components/dashboard-app/parts";
import { requireMember } from "@/lib/dashboard/context";
import { helpFor, shopData, targetsOf } from "@/lib/dashboard/service";
import { MAX_TARGETS } from "@/lib/onboarding/plan-catalog";
import { addTargetAction, requestHelpAction, toggleStep } from "../actions";
import { cn } from "@/lib/cn";

export const metadata = { title: "Action plan" };

/** Up to three targets with owners, steps, lessons and dollars; outside help; what's next; what's been won back. */
export default async function Plan() {
  const { db, m } = await requireMember("plan_edit");
  const shop = await shopData(db, m.locationId, m.locationName);
  const [active, won, help, fixes] = await Promise.all([
    targetsOf(db, m.locationId, shop.values),
    targetsOf(db, m.locationId, shop.values, "hit"),
    helpFor(db, m.locationId, shop.values, shop.conns),
    db.query<{ id: string; kind: string; text: string; status: string }>(
      "select id, kind, text, status from plan_item where location_id = $1 and kind in ('fix_data','get_help') order by status desc, created_at",
      [m.locationId],
    ),
  ]);
  const taken = new Set(active.map((t) => t.metricId));
  const upNext = shop.suggestions.filter((s) => !taken.has(s.metricId)).slice(0, 4);
  const room = active.length < MAX_TARGETS;
  const potential = shop.suggestions.slice(0, MAX_TARGETS).reduce((s, x) => s + x.monthly, 0);
  const dollars = m.caps.has("shop_dollars");
  return (
    <div>
      <PageTitle title="Action plan" lede="Up to three targets at a time, each with an owner, a lesson, a due date and a dollar value. We check the numbers every day." />
      <Gate
        paid={m.paid}
        title="Your action plan is ready"
        body={`We found targets worth about ${money(Math.round(potential / 100) * 100)} a month for ${m.locationName}, with owners and lessons for each.`}
      >
        <div className="space-y-8">
          {active.length ? (
            <section className="grid gap-4 lg:grid-cols-3">
              {active.map((t) => (
                <TargetCard key={t.id} t={t} canEdit showDollars={dollars} />
              ))}
            </section>
          ) : (
            <Empty title="No active targets">Add one from “Up next” below.</Empty>
          )}

          {help.length > 0 && (
            <section>
              <H2>Outside help we recommend</H2>
              <p className="mt-1 text-muted">Some fixes need a specialist. Here is who, what it typically costs and what it unlocks. You decide.</p>
              <div className="mt-3 grid gap-4 lg:grid-cols-3">
                {help.map((h) => (
                  <MistCard key={h.id}>
                    <h3 className="font-medium">{h.title}</h3>
                    <p className="mt-1 text-sm">{h.why}</p>
                    <dl className="mt-2 space-y-1 text-sm">
                      <div><dt className="inline font-medium">Who: </dt><dd className="inline">{h.who}</dd></div>
                      <div><dt className="inline font-medium">Typical cost: </dt><dd className="inline">{h.cost}</dd></div>
                      <div><dt className="inline font-medium">Unlocks: </dt><dd className="inline">{h.unlocks}</dd></div>
                    </dl>
                    <form action={requestHelpAction} className="mt-3">
                      <input type="hidden" name="help" value={h.id} />
                      <button disabled={h.requested} className={buttonClass({ variant: "secondary" })}>
                        {h.requested ? "Introduction requested" : "Get an introduction"}
                      </button>
                    </form>
                  </MistCard>
                ))}
              </div>
            </section>
          )}

          <section className="grid gap-4 lg:grid-cols-2">
            <Card>
              <H2>Up next</H2>
              <p className="text-sm text-muted">{room ? "Ranked by dollars. Add one when you have room." : `You have ${MAX_TARGETS} active targets. Add more as these close.`}</p>
              <ul className="mt-2 divide-y divide-line">
                {upNext.map((s) => (
                  <li key={s.metricId} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <span>
                      <b className="font-medium">{s.name}</b>
                      <span className="block text-sm text-muted">
                        {s.metricName}: {s.fromText} → {s.toText} · {s.ownerLabel}
                      </span>
                    </span>
                    <span className="flex items-center gap-3">
                      {dollars && <span className="tabular">{money(s.monthly)}/mo</span>}
                      <form action={addTargetAction}>
                        <input type="hidden" name="metric" value={s.metricId} />
                        <button disabled={!room} className={buttonClass({ variant: "secondary" })}>
                          Add
                        </button>
                      </form>
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
            <Card>
              <H2>Won back</H2>
              <p className="text-sm text-muted">Targets hit and held for 30 days.</p>
              {won.length ? (
                <>
                  {dollars && (
                    <div className="tabular my-2 text-[1.75rem] font-medium">
                      {money(won.reduce((s, t) => s + t.monthly, 0))}
                      <span className="text-base text-muted"> a month</span>
                    </div>
                  )}
                  <ul className="divide-y divide-line">
                    {won.map((t) => (
                      <li key={t.id} className="py-2">
                        <b className="font-medium">{t.name}</b>
                        <span className="block text-sm text-muted">
                          {t.fromText} → {t.toText} · {t.owner}
                        </span>
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <p className="mt-2 text-muted">Nothing closed yet. A target closes after 30 days at its goal.</p>
              )}
              <p className="mt-3 text-sm text-muted">
                How it works: a number turns red, the right lesson goes to the person who owns it, we watch the number for 30 days, and green closes it.
                Still red after 30 days goes to the owner.
              </p>
            </Card>
          </section>

          {fixes.length > 0 && (
            <section>
              <H2>Data fixes</H2>
              <p className="mt-1 text-muted">Set up once so the numbers above can be trusted.</p>
              <ul className="mt-2 divide-y divide-line rounded-card border border-line px-4">
                {fixes.map((f) => (
                  <li key={f.id} className="flex items-center gap-3 py-3">
                    <form action={toggleStep}>
                      <input type="hidden" name="item" value={f.id} />
                      <input type="hidden" name="done" value={f.status === "done" ? "0" : "1"} />
                      <button
                        aria-label={`${f.status === "done" ? "Mark not done" : "Mark done"}: ${f.text}`}
                        className={cn("size-6 rounded-[6px] border", f.status === "done" ? "border-green-dark bg-green" : "border-line-strong")}
                      />
                    </form>
                    <span className={cn(f.status === "done" && "text-muted line-through")}>{f.text}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </Gate>
    </div>
  );
}
