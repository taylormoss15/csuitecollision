import type { Metadata } from "next";
import Link from "next/link";
import { requireStaff } from "@/lib/admin/auth";
import { listExperts, listIssues, reviewAllShops } from "@/lib/admin/service";
import { Card, Chip, PageTitle } from "@/components/app/ui";
import { buttonClass } from "@/components/ui/Button";
import { IssueCard } from "@/components/admin/IssueCard";
import { cn } from "@/lib/cn";
import { decideRecAction, runChecksAction } from "./actions";

export const metadata: Metadata = { title: { absolute: "Review queue · C Suite admin" } };

export default async function ReviewQueue({ searchParams }: { searchParams: Promise<{ f?: string }> }) {
  const { f = "all" } = await searchParams;
  const { db } = await requireStaff();
  const [shops, issues, experts] = await Promise.all([reviewAllShops(db), listIssues(db, { open: true }), listExperts(db)]);
  const recs = shops.flatMap((s) => s.plan.filter((p) => p.flags.length && !s.decisions.has(p.metricId)).map((p) => ({ shop: s, p })));
  const affected = new Set([...recs.map((r) => r.shop.loc.id), ...issues.map((i) => i.locationId)]);
  const filters = [
    { id: "all", label: `All (${recs.length + issues.length})` },
    { id: "rec", label: `Action items (${recs.length})` },
    { id: "data", label: `Data problems (${issues.length})` },
  ];

  return (
    <>
      <PageTitle
        title="Review queue"
        lede="Everything the system flagged for a human look: action items that may not make sense to the shop, and shop data that looks wrong."
      >
        <form action={runChecksAction} className="mt-4">
          <button className={buttonClass({ variant: "secondary", className: "h-11" })}>Run data checks now</button>
        </form>
      </PageTitle>

      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          ["Open flags", recs.length + issues.length],
          ["Action items to check", recs.length],
          ["Data problems", issues.length],
          ["Shops affected", affected.size],
        ].map(([label, n]) => (
          <Card key={label} className="p-4">
            <div className="text-sm text-muted">{label}</div>
            <div className="text-[1.875rem] font-medium tracking-[-0.02em]">{n}</div>
          </Card>
        ))}
      </div>

      <nav aria-label="Filter" className="mb-4 flex flex-wrap gap-2">
        {filters.map((x) => (
          <Link
            key={x.id}
            href={x.id === "all" ? "/admin" : `/admin?f=${x.id}`}
            aria-current={f === x.id ? "page" : undefined}
            className={cn(
              "flex min-h-10 items-center rounded-full border px-3.5 text-sm",
              f === x.id ? "border-ink bg-ink text-white" : "border-line-strong bg-white",
            )}
          >
            {x.label}
          </Link>
        ))}
      </nav>

      <div className="flex flex-col gap-3">
        {f !== "data" &&
          recs.map(({ shop, p }) => (
            <article key={`${shop.loc.id}-${p.metricId}`} className="flex flex-col gap-2.5 rounded-card border border-line bg-white p-4">
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <Chip tone="ok">Action item</Chip>
                <Link className="text-muted underline underline-offset-2" href={`/admin/shops/${shop.loc.id}`}>
                  {shop.loc.name}
                  {shop.loc.org_name !== shop.loc.name ? ` (${shop.loc.org_name})` : ""}
                </Link>
              </div>
              <h3 className="text-[1.0625rem] font-medium">
                {p.name}: {p.fromText} → {p.toText}
              </h3>
              <p className="text-[0.9375rem]">
                {p.ownerLabel} · worth ${p.monthly.toLocaleString("en-US")}/mo · aims for {p.toLevel}
              </p>
              <ul className="list-disc pl-5 text-[0.9375rem] text-alert">
                {p.flags.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
              <form action={decideRecAction} className="flex flex-wrap gap-2">
                <input type="hidden" name="location" value={shop.loc.id} />
                <input type="hidden" name="metric" value={p.metricId} />
                <button name="decision" value="ok" className={buttonClass({ className: "h-11" })}>
                  Looks right
                </button>
                <button name="decision" value="hide" className={buttonClass({ variant: "secondary", className: "h-11" })}>
                  Hide for this shop
                </button>
                <Link href={`/admin/shops/${shop.loc.id}`} className={buttonClass({ variant: "secondary", className: "h-11" })}>
                  Open shop
                </Link>
              </form>
            </article>
          ))}
        {f !== "rec" && issues.map((i) => <IssueCard key={i.id} issue={i} experts={experts} />)}
        {((f === "rec" && !recs.length) || (f === "data" && !issues.length) || (f === "all" && !recs.length && !issues.length)) && (
          <p className="rounded-card border border-dashed border-line-strong bg-white p-8 text-center text-muted">Nothing left to review here.</p>
        )}
      </div>
    </>
  );
}
