import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/admin/auth";
import { METRICS } from "@/lib/scoring/config";
import { listExperts, listIssues, listLocations, reviewShop } from "@/lib/admin/service";
import { Card, Chip, H2, PageTitle } from "@/components/app/ui";
import { buttonClass } from "@/components/ui/Button";
import { IssueCard } from "@/components/admin/IssueCard";
import { decideRecAction } from "../../actions";

export const metadata: Metadata = { title: "Shop" };

export default async function ShopPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { db } = await requireStaff();
  const loc = (await listLocations(db)).find((l) => l.id === id);
  if (!loc) notFound();
  const [s, issues, experts] = await Promise.all([reviewShop(db, loc), listIssues(db, { locationId: id }), listExperts(db)]);
  const hidden = [...s.decisions].filter(([, d]) => d === "hide").map(([k]) => k);
  const r = s.result;
  return (
    <>
      <p className="mb-2 text-sm">
        <Link href="/admin/shops" className="text-muted underline underline-offset-2">
          All shops
        </Link>
      </p>
      <PageTitle title={loc.name} lede={loc.org_name !== loc.name ? loc.org_name : undefined}>
        <p className="mt-3 text-[1.0625rem]">
          <strong className="font-medium">{r.level?.name ?? "Not scored"}</strong> · {r.overall?.toFixed(1) ?? "–"} points · {Math.round(r.coverage * 100)}% data coverage
          {r.provisional ? ", provisional" : ""}
        </p>
        {r.gatesApplied.map((g) => (
          <p key={g} className="mt-1 text-alert">
            Safety gate: {g}
          </p>
        ))}
      </PageTitle>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Card>
          <H2 className="mb-3">Area scores</H2>
          <table className="w-full border-separate border-spacing-0 text-[0.9375rem]">
            <thead>
              <tr className="text-left text-xs text-muted">
                <th scope="col" className="border-b border-line-strong py-2 pr-2 font-medium">Area</th>
                <th scope="col" className="border-b border-line-strong py-2 pr-2 font-medium">Score</th>
                <th scope="col" className="border-b border-line-strong py-2 font-medium">Level</th>
              </tr>
            </thead>
            <tbody>
              {r.areas.map((a) => (
                <tr key={a.id}>
                  <th scope="row" className="border-b border-line py-2 pr-2 text-left font-normal">{a.name}</th>
                  <td className="border-b border-line py-2 pr-2 font-mono">{a.score?.toFixed(1) ?? "–"}</td>
                  <td className="border-b border-line py-2">{a.level?.name ?? "Not scored"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>

        <Card className="flex flex-col gap-3">
          <H2>Action plan the shop sees</H2>
          {s.plan.length === 0 && (
            <p className="text-muted">No action items: the shop is at the top on every rule's metric, or the data isn&apos;t connected yet.</p>
          )}
          {s.plan.map((p) => {
            const decision = s.decisions.get(p.metricId);
            return (
              <div key={p.metricId} className="rounded-control border border-line p-3">
                <div className="flex flex-wrap justify-between gap-2">
                  <strong className="font-medium">{p.name}</strong>
                  <span className="font-mono">${p.monthly.toLocaleString("en-US")}/mo</span>
                </div>
                <p className="text-sm text-muted">
                  {p.ownerLabel} · {p.metricName}: {p.fromText} → {p.toText} ({p.toLevel}) · {p.effort}
                </p>
                {p.steps.length > 0 && (
                  <ol className="mt-2 list-decimal pl-5 text-[0.9375rem]">
                    {p.steps.map((x) => (
                      <li key={x}>{x}</li>
                    ))}
                  </ol>
                )}
                <p className="mt-1.5 text-sm">
                  Training: {p.trainingSource}: {p.lesson}
                </p>
                {p.flags.map((f) => (
                  <p key={f} className="mt-1 text-sm text-alert">
                    {f}
                  </p>
                ))}
                <form action={decideRecAction} className="mt-2 flex flex-wrap items-center gap-2">
                  <input type="hidden" name="location" value={loc.id} />
                  <input type="hidden" name="metric" value={p.metricId} />
                  {decision === "ok" ? <Chip tone="ok">Checked: looks right</Chip> : (
                    <button name="decision" value="ok" className={buttonClass({ variant: "secondary", className: "h-10" })}>
                      Looks right
                    </button>
                  )}
                  <button name="decision" value="hide" className={buttonClass({ variant: "secondary", className: "h-10" })}>
                    Hide for this shop
                  </button>
                </form>
              </div>
            );
          })}
          {hidden.length > 0 && (
            <div className="border-t border-line pt-3 text-sm">
              <p className="mb-2 text-muted">Hidden for this shop:</p>
              {hidden.map((m) => (
                <form key={m} action={decideRecAction} className="mb-1 flex flex-wrap items-center gap-2">
                  <input type="hidden" name="location" value={loc.id} />
                  <input type="hidden" name="metric" value={m} />
                  <span>{METRICS.find((x) => x.id === m)?.name ?? m}</span>
                  <button name="decision" value="clear" className="min-h-10 underline underline-offset-2">
                    Show again
                  </button>
                </form>
              ))}
            </div>
          )}
        </Card>
      </div>

      <H2 className="mb-3 mt-8">Data health</H2>
      {issues.length === 0 ? (
        <p className="text-muted">All checks pass for this shop.</p>
      ) : (
        <div className="flex flex-col gap-3">
          {issues.map((i) => (
            <IssueCard key={i.id} issue={i} experts={experts} showShop={false} />
          ))}
        </div>
      )}
    </>
  );
}
