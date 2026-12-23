import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DemoShell } from "@/components/demo/DemoShell";
import { ScorecardView } from "@/components/scorecard/ScorecardView";
import { demoShop, demoValues, demoWeekly } from "@/lib/demo/summary";
import { asOfDate, dateOf } from "@/lib/demo/shop-history";
import { buildScorecard } from "@/lib/scorecard";
import { ALWAYS_ON } from "@/lib/onboarding/coverage";

export const metadata: Metadata = { title: "Sample scorecards", robots: { index: false } };
export const dynamic = "force-dynamic"; // dates follow the calendar

/**
 * The four fictional sample shops, each built to show one story
 * (lib/scoring/sample-shops.ts). Scores are measured from the made-up job
 * history in lib/demo, so this page, "12 months" and "Shop today" agree.
 */
export default async function DemoShop({ params }: { params: Promise<{ shop: string }> }) {
  const s = demoShop((await params).shop);
  if (!s) notFound();
  const today = asOfDate();
  const values = demoValues(s);
  const m = buildScorecard({
    name: s.name,
    city: s.city,
    sample: true,
    values,
    profile: s.profile,
    weekly: demoWeekly(s, values),
    today,
    events: (s.events ?? []).map((e) => ({ on: dateOf(today, -7 * (s.weekly.length - 1 - e.week)), kind: e.kind, note: e.note })),
    feeds: new Set([...s.connected, ...ALWAYS_ON]),
  });
  return (
    <DemoShell shopId={s.id} view="">
      <ScorecardView m={m} paid />
    </DemoShell>
  );
}
