import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DemoShell } from "@/components/demo/DemoShell";
import { ConnectNote, DataTable, DemoTitle, Panel, RowBars, Stat, longDay, money, shortDay } from "@/components/demo/parts";
import { canSee, demoShop, todayView } from "@/lib/demo/summary";

export const metadata: Metadata = { title: "Shop today, sample shop", robots: { index: false } };
export const dynamic = "force-dynamic"; // dates follow the calendar

/** What needs a person today: stuck cars, money owed, open credits, estimates to call back. */
export default async function DemoToday({ params }: { params: Promise<{ shop: string }> }) {
  const s = demoShop((await params).shop);
  if (!s) notFound();
  const v = todayView(s);
  const see = canSee(s);
  return (
    <DemoShell shopId={s.id} view="today">
      <div className="space-y-6">
        <DemoTitle title={`${s.name.replace(" (sample)", "")}: shop today`} lede={`Cars in the building, money still out, and who to call. As of ${longDay(v.asOf)}.`} />
        <section aria-label="Today's totals" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat label="Cars in the shop" value={String(v.carsIn)} note={`${money(v.carsInDollars)} of work`} />
          <Stat label="Not moving" value={String(v.stuckCount)} note={`${money(v.stuckDollars)} tied up`} />
          <Stat label="Past the first promise date" value={String(v.late)} note="Customers to call first" />
          {see.receivables ? (
            <Stat label="Owed to the shop" value={money(v.receivablesTotal)} note={`${v.receivables.reduce((t, r) => t + r.jobs, 0)} unpaid jobs`} />
          ) : (
            <Stat label="Estimates to call back" value={String(v.followUpTotal.count)} note={`${money(v.followUpTotal.dollars)} not sold yet`} />
          )}
        </section>

        <section className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
          <Panel title="Where the cars are" note="Orange stages are waiting, not work.">
            <RowBars rows={v.stages.map((x) => ({ name: x.name, value: x.cars, text: `${x.cars}`, waiting: x.waiting }))} />
          </Panel>
          <Panel title="Cars that stopped moving" note="Here over 10 days and parked in one stage. Biggest jobs first.">
            <DataTable
              caption="Cars that stopped moving"
              cols={[{ label: "RO" }, { label: "Vehicle" }, { label: "Stuck in" }, { label: "Days here", r: true }, { label: "Promised", r: true }, { label: "Job", r: true }, { label: "Who moves it" }]}
              rows={v.stuck.map((c) => [c.ro, c.vehicle, c.stage, c.daysHere, shortDay(c.promised), money(c.dollars), c.owner])}
            />
            {v.stuckCount > v.stuck.length && <p className="mt-2 text-sm text-muted">and {v.stuckCount - v.stuck.length} more</p>}
          </Panel>
        </section>

        <section className="grid gap-4 md:grid-cols-2">
          {see.receivables ? (
            <Panel
              title="Money owed, by age"
              note={
                v.creditBalances.jobs
                  ? `Kept separate: ${v.creditBalances.jobs} jobs were paid ${money(v.creditBalances.dollars)} more than billed. Check for supplements that were never invoiced.`
                  : undefined
              }
            >
              <RowBars rows={v.receivables.map((r) => ({ name: `${r.bucket} (${r.jobs} jobs)`, value: r.dollars, text: money(r.dollars) }))} />
              {v.oldest.length > 0 && (
                <div className="mt-5">
                  <h3 className="mb-1 font-medium">Oldest first</h3>
                  <DataTable
                    caption="Oldest unpaid jobs"
                    cols={[{ label: "RO" }, { label: "Payer" }, { label: "Days", r: true }, { label: "Owed", r: true }]}
                    rows={v.oldest.map((o) => [o.ro, o.payer, o.days, money(o.dollars)])}
                  />
                </div>
              )}
            </Panel>
          ) : (
            <ConnectNote>Connect QuickBooks to see who owes the shop money and for how long.</ConnectNote>
          )}
          <div className="min-w-0 space-y-4">
            {see.margin ? (
              <Panel title="Parts credits still owed" note={`${v.creditsTotal.count} returns worth ${money(v.creditsTotal.dollars)}. Oldest first.`}>
                <DataTable
                  caption="Open parts credits"
                  cols={[{ label: "RO" }, { label: "Why it went back" }, { label: "Days", r: true }, { label: "Credit", r: true }]}
                  rows={v.credits.map((c) => [c.ro, c.reason, c.days, money(c.dollars)])}
                />
              </Panel>
            ) : (
              <ConnectNote>Connect parts ordering to see credits vendors still owe.</ConnectNote>
            )}
            <Panel title="Estimates to call back" note={`${v.followUpTotal.count} written in the last two weeks and not sold: ${money(v.followUpTotal.dollars)}.`}>
              <DataTable
                caption="Unsold estimates"
                cols={[{ label: "Customer" }, { label: "Vehicle" }, { label: "Estimator" }, { label: "Days", r: true }, { label: "Estimate", r: true }]}
                rows={v.followUps.map((f) => [f.customer, f.vehicle, f.estimator, f.days, money(f.dollars)])}
              />
            </Panel>
          </div>
        </section>
      </div>
    </DemoShell>
  );
}
