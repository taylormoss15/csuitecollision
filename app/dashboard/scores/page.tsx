import Link from "next/link";
import { PageTitle } from "@/components/app/ui";
import { SampleNotice } from "@/components/onboarding/SampleNotice";
import { requireMember } from "@/lib/dashboard/context";
import { shopData } from "@/lib/dashboard/service";
import { AREAS } from "@/lib/scoring/config";

export const metadata = { title: "Scores" };

const ROLE: Record<string, string> = { owner: "Owner", manager: "Manager", estimator: "Estimators", parts: "Parts", frontdesk: "Front desk", tech: "Techs", marketing: "Marketing" };

/** Eight areas, each metric with its level and thresholds, and the one move that lifts the area. */
export default async function Scores() {
  const { db, m } = await requireMember();
  const { model } = await shopData(db, m.locationId, m.locationName);
  const hideFinancial = !m.caps.has("financials") && !m.caps.has("shop_dollars");
  return (
    <div>
      <PageTitle
        title="Scores by area"
        lede={`Eight areas make up ${m.locationName}'s overall score of ${model.result.overall ?? "–"}. Open an area to see each metric, where it lands and the move that lifts it to the next level.`}
      />
      <SampleNotice className="-mt-3 mb-4" />
      <div className="space-y-3">
        {model.areas.map(({ area, next, metrics }) => {
          const weight = AREAS.find((a) => a.id === area.id)?.weight ?? 0;
          const masked = hideFinancial && area.id === "financial";
          return (
            <details key={area.id} className="group rounded-card border border-line">
              <summary className="grid min-h-11 cursor-pointer list-none grid-cols-[minmax(0,1fr)_4rem] items-center gap-3 p-4 [&::-webkit-details-marker]:hidden">
                <div>
                  <div className="flex flex-wrap justify-between gap-2">
                    <b className="font-medium">{area.name}</b>
                    <span className="text-sm text-muted">{weight}% of score</span>
                  </div>
                  <div className="relative mt-2 h-2.5 rounded-full bg-mist">
                    <div className="h-full rounded-full bg-green" style={{ width: `${area.score ?? 0}%` }} />
                    <i className="absolute -top-1 h-[18px] w-0.5 bg-muted" style={{ left: "60%" }} title="Established" />
                  </div>
                  <span className="mt-1 block text-sm text-muted">{area.level?.name ?? "Not scored yet"}</span>
                </div>
                <span className="tabular text-right text-[1.625rem] font-medium tracking-[-0.03em]">{area.score == null ? "–" : Math.round(area.score)}</span>
              </summary>
              <div className="border-t border-line px-4 pb-4">
                {area.score == null && (
                  <p className="mt-3 rounded-control bg-mist p-3 text-sm">
                    Not scored yet: connect the missing data to score this area.{" "}
                    {m.caps.has("connections") && (
                      <Link href="/onboarding/connect" className="underline underline-offset-2">
                        Connect
                      </Link>
                    )}
                  </p>
                )}
                {next && <p className="mt-3 rounded-control bg-green-soft p-3 text-sm"><b className="font-medium">Fastest way up:</b> {next}</p>}
                {masked ? (
                  <p className="mt-3 text-sm text-muted">Financial detail is visible to the owner and anyone they share it with.</p>
                ) : (
                  <ul className="divide-y divide-line">
                    {metrics.map((x) => (
                      <li key={x.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-1 py-3">
                        <div>
                          <b className="font-medium">{x.name}</b>
                          <div className="text-sm text-muted">
                            {ROLE[x.owner] ?? x.owner}
                            {x.level && ` · ${x.level}`}
                          </div>
                        </div>
                        <div className="tabular text-right font-medium">{x.value ?? <span className="text-sm font-normal text-muted">{x.missing}</span>}</div>
                        <p className="col-span-2 text-[0.8125rem] text-muted">{x.thresholds}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </details>
          );
        })}
      </div>
      <p className="mt-4 text-sm text-muted">Levels use fixed thresholds, not a curve. Some thresholds are still being tuned with Mike.</p>
    </div>
  );
}
