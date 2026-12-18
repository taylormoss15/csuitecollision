import type { Metadata } from "next";
import Link from "next/link";
import { requireStaff } from "@/lib/admin/auth";
import { reviewAllShops } from "@/lib/admin/service";
import { PageTitle } from "@/components/app/ui";

export const metadata: Metadata = { title: "Shops" };

export default async function ShopsPage() {
  const { db } = await requireStaff();
  const shops = await reviewAllShops(db);
  return (
    <>
      <PageTitle title="Shops" lede="Every shop's live score, how much of it is backed by data, and the action plan it sees. Open a shop to check its plan." />
      {shops.length === 0 ? (
        <p className="rounded-card border border-dashed border-line-strong bg-white p-8 text-center text-muted">No shops with data yet.</p>
      ) : (
        <div className="overflow-x-auto rounded-card border border-line bg-white">
          <table className="w-full min-w-[640px] border-separate border-spacing-0 text-[0.9375rem]">
            <thead>
              <tr className="text-left text-xs text-muted">
                <th scope="col" className="border-b border-line-strong px-3 py-2.5 font-medium">Shop</th>
                <th scope="col" className="border-b border-line-strong px-3 py-2.5 font-medium">Level</th>
                <th scope="col" className="border-b border-line-strong px-3 py-2.5 font-medium">Score</th>
                <th scope="col" className="border-b border-line-strong px-3 py-2.5 font-medium">Data coverage</th>
                <th scope="col" className="border-b border-line-strong px-3 py-2.5 font-medium">Open flags</th>
              </tr>
            </thead>
            <tbody>
              {shops.map((s) => {
                const flags = s.plan.filter((p) => p.flags.length && !s.decisions.has(p.metricId)).length + s.openIssues.length;
                return (
                  <tr key={s.loc.id}>
                    <th scope="row" className="border-b border-line px-3 py-2.5 text-left font-normal">
                      <Link href={`/admin/shops/${s.loc.id}`} className="font-medium text-green-dark underline underline-offset-2">
                        {s.loc.name}
                      </Link>
                      {s.loc.org_name !== s.loc.name && <div className="text-sm text-muted">{s.loc.org_name}</div>}
                    </th>
                    <td className="border-b border-line px-3 py-2.5">
                      {s.result.level?.name ?? "Not scored"}
                      {s.result.provisional ? " (provisional)" : ""}
                    </td>
                    <td className="border-b border-line px-3 py-2.5 font-mono">{s.result.overall?.toFixed(1) ?? "–"}</td>
                    <td className="border-b border-line px-3 py-2.5">{Math.round(s.result.coverage * 100)}% of weight</td>
                    <td className={`border-b border-line px-3 py-2.5 ${flags ? "text-alert" : "text-muted"}`}>{flags ? `${flags} to review` : "None"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
