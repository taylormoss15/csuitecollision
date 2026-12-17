import { Card, Chip, H2, PageTitle } from "@/components/app/ui";
import { SampleTag } from "@/components/ui/SampleTag";
import { Gate, money } from "@/components/dashboard-app/parts";
import { requireMember } from "@/lib/dashboard/context";
import { shopData } from "@/lib/dashboard/service";
import { SAMPLE_FINDINGS } from "@/lib/connectors/sample-worklists";

export const metadata = { title: "Insights" };

/** Score trend, this week's findings and every leak ranked in dollars. */
export default async function Insights() {
  const { db, m } = await requireMember("insights");
  const { model } = await shopData(db, m.locationId, m.locationName);
  const w = model.weekly.map((x) => x.score);
  return (
    <div>
      <PageTitle title="Insights" lede="What changed, why, and who should act. New findings every Monday, plus the 2-minute morning email." />
      <Gate paid={m.paid} title="See why your numbers move" body="Weekly findings by person and vendor, your score trend, and every leak ranked in dollars.">
        <div className="space-y-6">
          <Card>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <H2>Score by week</H2>
              <span className="text-sm text-muted">Dashed line: Established (60)</span>
            </div>
            {w.length > 1 ? <Trend scores={w} /> : <p className="mt-2 text-muted">The trend starts after your second weekly score.</p>}
            {model.earned && (
              <p className="mt-2 text-sm">
                Earned level this week: <b className="font-medium">{model.earned.earned}</b>. Short dips don&apos;t cost a level; it takes 4 weeks well below
                the line.
              </p>
            )}
          </Card>

          <section>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <H2>This week&apos;s findings</H2>
              <SampleTag wrap label="Sample findings until the findings engine is live" />
            </div>
            <div className="mt-3 grid gap-4 md:grid-cols-2">
              {SAMPLE_FINDINGS.map((f) => (
                <Card key={f.title}>
                  <Chip tone={f.tone}>{f.area}</Chip>
                  <h3 className="mt-2 font-medium">{f.title}</h3>
                  <p className="mt-1 text-sm">{f.body}</p>
                </Card>
              ))}
            </div>
          </section>

          {m.caps.has("shop_dollars") && (
            <Card>
              <H2>Every leak, ranked</H2>
              <p className="text-sm text-muted">Estimates from your data. Each maps to a metric and an owner.</p>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[420px] text-left">
                  <thead className="text-sm text-muted">
                    <tr>
                      <th className="border-b border-line py-2 font-medium">Leak</th>
                      <th className="border-b border-line py-2 font-medium">Owner</th>
                      <th className="border-b border-line py-2 text-right font-medium">A month</th>
                    </tr>
                  </thead>
                  <tbody>
                    {model.leaks.map((l) => (
                      <tr key={l.id}>
                        <td className="border-b border-line py-2.5 pr-3">{l.name}</td>
                        <td className="border-b border-line py-2.5 pr-3">{l.ownerLabel}</td>
                        <td className="tabular border-b border-line py-2.5 text-right">{money(l.monthly)}</td>
                      </tr>
                    ))}
                    <tr>
                      <td className="py-2.5 font-medium">Total</td>
                      <td />
                      <td className="tabular py-2.5 text-right font-medium">{money(model.leakTotal)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </div>
      </Gate>
    </div>
  );
}

/** Weekly score line. Drawn in a fixed coordinate space and scaled to the card width. */
function Trend({ scores }: { scores: number[] }) {
  const W = 640, H = 200, pl = 30, pr = 10, pt = 10, pb = 24;
  const lo = Math.max(0, Math.floor((Math.min(...scores, 60) - 5) / 10) * 10);
  const hi = Math.min(100, Math.ceil((Math.max(...scores, 60) + 5) / 10) * 10);
  const x = (i: number) => pl + (i * (W - pl - pr)) / (scores.length - 1);
  const y = (v: number) => pt + ((hi - v) / (hi - lo)) * (H - pt - pb);
  const ticks = Array.from({ length: (hi - lo) / 10 + 1 }, (_, i) => lo + i * 10);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="mt-3 h-auto w-full" role="img" aria-label={`Weekly overall score over ${scores.length} weeks, from ${scores[0]} to ${scores.at(-1)}`}>
      {ticks.map((v) => (
        <g key={v}>
          <line x1={pl} x2={W - pr} y1={y(v)} y2={y(v)} stroke={v === 60 ? "#5c625b" : "#e4e7e1"} strokeDasharray={v === 60 ? "5 4" : undefined} />
          <text x={0} y={y(v) + 4} fontSize="12" fill="#5c625b">
            {v}
          </text>
        </g>
      ))}
      <polyline points={scores.map((v, i) => `${x(i)},${y(v)}`).join(" ")} fill="none" stroke="#306b20" strokeWidth="3" strokeLinejoin="round" />
      <circle cx={x(scores.length - 1)} cy={y(scores.at(-1)!)} r="5" fill="#306b20" />
      <text x={pl} y={H - 4} fontSize="12" fill="#5c625b">
        {scores.length - 1} weeks ago
      </text>
      <text x={W - pr} y={H - 4} fontSize="12" fill="#5c625b" textAnchor="end">
        This week {scores.at(-1)}
      </text>
    </svg>
  );
}
