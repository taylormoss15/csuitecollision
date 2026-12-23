import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Card, H2 } from "@/components/app/ui";
import { DemoShell } from "@/components/demo/DemoShell";
import { MonthChart, type ChartUnit } from "@/components/demo/MonthChart";
import { ConnectNote, DataTable, DemoTitle, Panel, RowBars, Stat, longDay, money } from "@/components/demo/parts";
import { canSee, demoShop, eliteLine, yearView, type MonthPoint } from "@/lib/demo/summary";
import type { MeasuredId } from "@/lib/demo/measure";

export const metadata: Metadata = { title: "12 months, sample shop", robots: { index: false } };
export const dynamic = "force-dynamic"; // dates follow the calendar

type Key = "sales" | "cars" | "touch" | "days" | "close" | "supplements" | "partsMargin" | "promise";
const CHARTS: { key: Key; title: string; unit: ChartUnit; metric?: MeasuredId; needsMargin?: boolean; plain: string }[] = [
  { key: "sales", title: "Sales delivered", unit: "money", plain: "Total of cars delivered each month" },
  { key: "cars", title: "Cars delivered", unit: "count", plain: "Repair orders handed back each month" },
  { key: "touch", title: "Touch time", unit: "hrs", metric: "touch_time", plain: "Labor hours per day a car is in production. Higher is better" },
  { key: "days", title: "Days in the shop", unit: "days", metric: "key_to_key_days", plain: "Keys in to keys out, adjusted for job size. Lower is better" },
  { key: "partsMargin", title: "Parts margin", unit: "%", metric: "parts_gp_pct", needsMargin: true, plain: "What's left of each parts dollar after cost. Higher is better" },
  { key: "supplements", title: "Added after the blueprint", unit: "%", metric: "supplement_ratio_pct", plain: "Share of the final bill found late. Lower is better" },
  { key: "close", title: "Close rate", unit: "%", metric: "close_rate_pct", plain: "Customer-pay estimates that became jobs. Higher is better" },
  { key: "promise", title: "Delivered by first promise date", unit: "%", metric: "promise_hit_pct", plain: "Higher is better" },
];

/** A year of the sample shop by month, then who and what is behind the last 90 days. */
export default async function DemoYear({ params }: { params: Promise<{ shop: string }> }) {
  const s = demoShop((await params).shop);
  if (!s) notFound();
  const v = yearView(s);
  const see = canSee(s);
  const charts = CHARTS.filter((c) => !c.needsMargin || see.margin);
  const waiting = v.stages.filter((x) => x.waiting).reduce((t, x) => t + x.days, 0);
  const total = v.stages.reduce((t, x) => t + x.days, 0);
  const cell = (m: MonthPoint, k: Key, unit: ChartUnit) => (m[k] == null ? "–" : unit === "money" ? money(m[k]!) : unit === "%" ? `${m[k]}%` : String(m[k]));
  const top = v.estimators[0];
  const low = v.estimators[v.estimators.length - 1];
  return (
    <DemoShell shopId={s.id} view="year">
      <div className="space-y-6">
        <DemoTitle title={`${s.name.replace(" (sample)", "")}: the last 12 months`} lede={`Where the shop has been heading, month by month, through ${longDay(v.asOf)}.`} />

        <section aria-label="Year totals" className="grid gap-3 sm:grid-cols-3">
          <Stat label="Sales, last 12 full months" value={money(v.totals.sales)} />
          <Stat label="Cars delivered" value={v.totals.cars.toLocaleString("en-US")} />
          <Stat label="Average repair order" value={money(v.totals.avgRO)} />
        </section>

        <section aria-label="Monthly trends" className="grid gap-4 md:grid-cols-2">
          {charts.map((c) => (
            <Card key={c.key} className="min-w-0">
              <H2>{c.title}</H2>
              <p className="mb-3 text-sm text-muted">{c.plain}</p>
              <MonthChart
                title={c.title}
                unit={c.unit}
                kind={c.metric ? "line" : "bar"}
                elite={c.metric ? eliteLine(c.metric) : undefined}
                data={v.months.map((m) => ({ label: m.label, value: m[c.key], partial: m.partial }))}
              />
            </Card>
          ))}
        </section>
        <details className="rounded-card border border-line p-5">
          <summary className="cursor-pointer font-medium">See every month as a table</summary>
          <div className="mt-3">
            <DataTable
              caption="Every measure by month"
              cols={[{ label: "Month" }, ...charts.map((c) => ({ label: c.title, r: true }))]}
              rows={v.months.map((m) => [`${m.label}${m.partial ? " so far" : ""}`, ...charts.map((c) => cell(m, c.key, c.unit))])}
            />
          </div>
        </details>
        {!see.margin && <ConnectNote>Parts margin isn&apos;t shown yet. Connect parts ordering and QuickBooks to see it by month.</ConnectNote>}

        <div>
          <h2 className="text-title font-medium">What&apos;s behind the last 90 days</h2>
        </div>
        <section className="grid gap-4 md:grid-cols-2">
          <Panel
            title="Where a car spends its time"
            note={`Average ${Math.round(total * 10) / 10} days per car, and ${Math.round((waiting / total) * 100)}% of that is waiting (orange).`}
          >
            <RowBars rows={v.stages.map((x) => ({ name: x.name, value: x.days, text: `${x.days} days`, waiting: x.waiting }))} />
          </Panel>
          <div className="min-w-0 space-y-4">
            <Panel title="By estimator" note={`${top.name}'s jobs grow ${top.supplements}% after the blueprint; ${low.name}'s grow ${low.supplements}%.`}>
              <DataTable
                caption="Results by estimator"
                cols={[{ label: "Estimator" }, { label: "Cars", r: true }, { label: "Avg job", r: true }, { label: "Added late", r: true }, { label: "Close rate", r: true }]}
                rows={v.estimators.map((e) => [e.name, e.cars, money(e.avgRO), `${e.supplements}%`, `${e.close}%`])}
              />
            </Panel>
            <Panel title="What the shop sells">
              <DataTable
                caption="Sales by type"
                cols={[{ label: "Type" }, { label: "Sales", r: true }, { label: "Share", r: true }]}
                rows={v.mix.map((m) => [m.name, money(m.dollars), `${m.share}%`])}
              />
            </Panel>
          </div>
          <Panel title="By who pays" note="Days to pay counts bills from 3 to 6 months ago, so slow payers aren't hidden.">
            <DataTable
              caption="Results by payer"
              cols={[{ label: "Payer" }, { label: "Cars", r: true }, { label: "Sales", r: true }, { label: "Added late", r: true }, ...(see.receivables ? [{ label: "Days to pay", r: true }] : [])]}
              rows={v.payers.map((p) => [p.name, p.cars, money(p.sales), `${p.supplements}%`, ...(see.receivables ? [p.daysToPay] : [])])}
            />
          </Panel>
          <Panel title="Why parts go back" note="Every return costs time even when the credit shows up.">
            <DataTable
              caption="Parts returns by reason"
              cols={[{ label: "Reason" }, { label: "Returns", r: true }, { label: "Dollars", r: true }]}
              rows={v.returns.map((r) => [r.reason, r.count, money(r.dollars)])}
            />
          </Panel>
        </section>
      </div>
    </DemoShell>
  );
}
