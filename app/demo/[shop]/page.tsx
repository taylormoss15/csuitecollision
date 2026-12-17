import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AppHeader } from "@/components/app/ui";
import { ScorecardView } from "@/components/scorecard/ScorecardView";
import { SAMPLE_SHOPS } from "@/lib/scoring/sample-shops";
import { buildScorecard } from "@/lib/scorecard";
import { ALWAYS_ON } from "@/lib/onboarding/coverage";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "Sample scorecards", robots: { index: false } };

/** The four fictional sample shops, each built to show one story (lib/scoring/sample-shops.ts). */
export default async function DemoShop({ params }: { params: Promise<{ shop: string }> }) {
  const { shop } = await params;
  const s = SAMPLE_SHOPS.find((x) => x.id === shop);
  if (!s) notFound();
  const today = new Date().toISOString().slice(0, 10);
  const weekOn = (week: number) => {
    const d = new Date(`${today}T12:00:00Z`);
    d.setUTCDate(d.getUTCDate() - 7 * (s.weekly.length - 1 - week));
    return d.toISOString().slice(0, 10);
  };
  const m = buildScorecard({
    name: s.name,
    city: s.city,
    sample: true,
    values: s.values,
    profile: s.profile,
    weekly: s.weekly,
    today,
    events: (s.events ?? []).map((e) => ({ on: weekOn(e.week), kind: e.kind, note: e.note })),
    feeds: new Set([...s.connected, ...ALWAYS_ON]),
  });
  return (
    <div className="min-h-dvh bg-white">
      <AppHeader />
      <nav aria-label="Sample shops" className="border-b border-line">
        <div className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 py-2 text-sm">
          {SAMPLE_SHOPS.map((x) => (
            <Link
              key={x.id}
              href={`/demo/${x.id}`}
              aria-current={x.id === s.id ? "page" : undefined}
              className={cn("whitespace-nowrap rounded-control px-3 py-1.5", x.id === s.id ? "bg-ink text-white" : "text-muted hover:bg-mist")}
            >
              {x.name.replace(" (sample)", "")}
            </Link>
          ))}
        </div>
      </nav>
      <main className="mx-auto max-w-6xl px-4 pb-20 pt-8">
        <ScorecardView m={m} paid />
      </main>
    </div>
  );
}

export function generateStaticParams() {
  return SAMPLE_SHOPS.map((s) => ({ shop: s.id }));
}
