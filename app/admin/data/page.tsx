import type { Metadata } from "next";
import Link from "next/link";
import { requireStaff } from "@/lib/admin/auth";
import { listExperts, listIssues, listLocations, listRanges, rawValues } from "@/lib/admin/service";
import { H2, PageTitle } from "@/components/app/ui";
import { buttonClass } from "@/components/ui/Button";
import { IssueCard } from "@/components/admin/IssueCard";
import { ExpertsEditor } from "@/components/admin/ExpertsEditor";
import { RangesEditor } from "@/components/admin/RangesEditor";
import { cn } from "@/lib/cn";
import { runChecksAction } from "../actions";

export const metadata: Metadata = { title: "Data problems" };

export default async function DataPage({ searchParams }: { searchParams: Promise<{ s?: string }> }) {
  const { s = "open" } = await searchParams;
  const { db } = await requireStaff();
  const [issues, experts, ranges, locs] = await Promise.all([listIssues(db, { open: s !== "all" }), listExperts(db), listRanges(db), listLocations(db)]);
  const values: Record<string, number[]> = {};
  for (const l of locs) {
    for (const [k, v] of Object.entries(await rawValues(db, l.id))) (values[k] ??= []).push(v);
  }
  return (
    <>
      <PageTitle
        title="Shop data problems"
        lede="Numbers outside the normal range, sudden jumps, stale connections and thin samples. Each one has a likely cause, a fix the shop can do and an expert setup we can offer. Hold a bad number out of the score until it's fixed."
      >
        <form action={runChecksAction} className="mt-4">
          <button className={buttonClass({ variant: "secondary", className: "h-11" })}>Run data checks now</button>
        </form>
      </PageTitle>
      <nav aria-label="Show" className="mb-4 flex flex-wrap gap-2">
        {[
          ["open", "Open"],
          ["all", "All, including fixed"],
        ].map(([id, label]) => (
          <Link
            key={id}
            href={id === "open" ? "/admin/data" : "/admin/data?s=all"}
            aria-current={s === id ? "page" : undefined}
            className={cn("flex min-h-10 items-center rounded-full border px-3.5 text-sm", s === id ? "border-ink bg-ink text-white" : "border-line-strong bg-white")}
          >
            {label}
          </Link>
        ))}
      </nav>
      <div className="mb-10 flex flex-col gap-3">
        {issues.map((i) => (
          <IssueCard key={i.id} issue={i} experts={experts} />
        ))}
        {!issues.length && <p className="rounded-card border border-dashed border-line-strong bg-white p-8 text-center text-muted">No data problems. Run the checks to look again.</p>}
      </div>
      <H2 className="sr-only">Settings</H2>
      <div className="flex flex-col gap-5">
        <ExpertsEditor experts={experts} />
        <RangesEditor ranges={ranges} values={values} />
      </div>
    </>
  );
}
