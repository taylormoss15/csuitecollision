import { Card, Chip, H2, MistCard, PageTitle } from "@/components/app/ui";
import { money } from "@/components/dashboard-app/parts";
import { requireMember } from "@/lib/dashboard/context";
import { locationsRollup } from "@/lib/dashboard/service";
import { levelOf } from "@/lib/scoring/engine";
import { switchLocation } from "../actions";

export const metadata = { title: "All locations" };

/** MSO roll-up: every location ranked, group score weighted by repair orders, the shared leak. */
export default async function Locations() {
  const { db, m } = await requireMember("all_locations");
  const rows = (await locationsRollup(db, m.orgId)).filter((r) => m.locations.some((l) => l.id === r.id));
  const scored = rows.filter((r) => r.overall != null);
  const weight = scored.reduce((s, r) => s + (r.monthlyROs || 1), 0);
  const group = weight ? Math.round((scored.reduce((s, r) => s + r.overall! * (r.monthlyROs || 1), 0) / weight) * 10) / 10 : null;
  const total = rows.reduce((s, r) => s + r.leakTotal, 0);
  const leakCounts = new Map<string, number>();
  for (const r of rows) if (r.topLeak) leakCounts.set(r.topLeak, (leakCounts.get(r.topLeak) ?? 0) + 1);
  const shared = [...leakCounts.entries()].sort((a, b) => b[1] - a[1])[0];
  const dollars = m.caps.has("shop_dollars");
  return (
    <div className="space-y-6">
      <PageTitle title="All locations" lede={`${rows.length} locations ranked by score. Open one to see its dashboard.`} />
      <section className="grid gap-6 rounded-card bg-ink p-5 text-white on-ink md:grid-cols-2 md:p-7">
        <div>
          <div className="text-sm text-muted-dark">Group score (weighted by repair orders)</div>
          <div className="flex items-end gap-3">
            <span className="tabular text-[4.5rem] font-medium leading-none tracking-[-0.05em]">{group ?? "–"}</span>
            {group != null && <span className="mb-2 rounded-full bg-green px-3 py-1 text-sm font-medium text-ink">{levelOf(group).name}</span>}
          </div>
        </div>
        {dollars && (
          <div>
            <div className="text-sm text-muted-dark">Group leak (estimate)</div>
            <div className="tabular text-[2.5rem] font-medium tracking-[-0.03em]">
              {money(Math.round(total / 100) * 100)}
              <span className="text-lg text-muted-dark"> a month</span>
            </div>
            {shared && shared[1] > 1 && (
              <p className="mt-2 text-sm">
                <b className="text-green">Shared leak:</b> {shared[0].toLowerCase()} is the top leak at {shared[1]} of {rows.length} locations.
              </p>
            )}
          </div>
        )}
      </section>
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left">
            <thead className="text-sm text-muted">
              <tr>
                <th className="border-b border-line py-2 font-medium">Location</th>
                <th className="border-b border-line py-2 text-right font-medium">Score</th>
                <th className="border-b border-line py-2 pl-4 font-medium">Level</th>
                <th className="border-b border-line py-2 text-right font-medium">30 days</th>
                <th className="border-b border-line py-2 pl-4 font-medium">Top leak</th>
                {dollars && <th className="border-b border-line py-2 text-right font-medium">Leak a month</th>}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="align-top">
                  <td className="border-b border-line py-3 pr-3">
                    <form action={switchLocation}>
                      <input type="hidden" name="location" value={r.id} />
                      <button className="min-h-11 text-left font-medium underline underline-offset-2">{r.name}</button>
                    </form>
                    {r.provisional && <Chip tone="wait">Provisional</Chip>}
                    {r.gates.length > 0 && <Chip tone="bad">Capped by a safety gate</Chip>}
                  </td>
                  <td className="tabular border-b border-line py-3 text-right">{r.overall ?? "–"}</td>
                  <td className="border-b border-line py-3 pl-4">{r.level ?? "Not scored"}</td>
                  <td className="tabular border-b border-line py-3 text-right">
                    {r.pulse == null ? <span className="text-muted">New</span> : <span className={r.pulse >= 0 ? "text-green-dark" : "text-alert"}>{r.pulse >= 0 ? "▲" : "▼"} {Math.abs(r.pulse)}</span>}
                  </td>
                  <td className="border-b border-line py-3 pl-4">{r.topLeak ?? "–"}</td>
                  {dollars && <td className="tabular border-b border-line py-3 text-right">{money(Math.round(r.leakTotal / 100) * 100)}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <MistCard>
        <H2>Adding locations</H2>
        <p className="mt-1 text-sm">Add locations from a spreadsheet in setup, and invite each shop&apos;s manager. Group targets and engagement reports come next.</p>
      </MistCard>
    </div>
  );
}
