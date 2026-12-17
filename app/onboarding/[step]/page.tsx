import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { cn } from "@/lib/cn";
import { optionalCtx } from "@/lib/onboarding/session";
import { setStep } from "@/lib/onboarding/service";
import { isStep, STEPS, stepIndex, type StepId } from "@/lib/onboarding/steps";
import { BusinessStep } from "@/components/onboarding/BusinessStep";
import { ConnectStep } from "@/components/onboarding/ConnectStep";
import { RankStep } from "@/components/onboarding/RankStep";
import { TeamStep } from "@/components/onboarding/TeamStep";
import { FoundStep } from "@/components/onboarding/FoundStep";
import { TrialStep } from "@/components/onboarding/TrialStep";
import { TargetsStep } from "@/components/onboarding/TargetsStep";
import { DoneStep } from "@/components/onboarding/DoneStep";

export default async function StepPage({ params, searchParams }: { params: Promise<{ step: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const { step } = await params;
  const sp = await searchParams;
  if (!isStep(step)) notFound();
  const { db, ctx } = await optionalCtx();
  if (!ctx && step !== "business") redirect("/onboarding/business");
  if (ctx && ctx.orgKind === "partner" && step !== "business") redirect("/onboarding/business");
  if (ctx && ctx.step !== step && !ctx.completedAt) await setStep(db, ctx, step);

  const view = (() => {
    if (!ctx) return <BusinessStep ctx={null} db={db} />;
    switch (step as StepId) {
      case "business": return <BusinessStep ctx={ctx} db={db} />;
      case "connect": return <ConnectStep ctx={ctx} db={db} />;
      case "rank": return <RankStep ctx={ctx} db={db} />;
      case "team": return <TeamStep ctx={ctx} db={db} />;
      case "found": return <FoundStep ctx={ctx} db={db} />;
      case "trial": return <TrialStep ctx={ctx} db={db} checkout={sp.checkout} />;
      case "targets": return <TargetsStep ctx={ctx} db={db} />;
      case "done": return <DoneStep ctx={ctx} db={db} />;
    }
  })();

  return (
    <>
      {ctx && ctx.orgKind !== "partner" && <StepBar current={step} />}
      <main className="mx-auto max-w-6xl px-4 pb-40 pt-8">{view}</main>
    </>
  );
}

function StepBar({ current }: { current: StepId }) {
  const i = stepIndex(current);
  return (
    <nav aria-label="Setup steps" className="sticky top-0 z-20 border-b border-line bg-white/95 backdrop-blur">
      <ol className="mx-auto flex max-w-6xl items-center gap-1 overflow-x-auto px-4 py-2.5 text-sm">
        {STEPS.map((s, k) => (
          <li key={s.id} className="flex shrink-0 items-center gap-1">
            {k > 0 && <span aria-hidden="true" className="px-1 text-line-strong">›</span>}
            <Link
              href={`/onboarding/${s.id}`}
              aria-current={k === i ? "step" : undefined}
              className={cn(
                "rounded-control px-2 py-1 whitespace-nowrap",
                k === i ? "bg-ink text-white" : k < i ? "text-ink hover:bg-mist" : "text-muted hover:bg-mist",
              )}
            >
              {k < i && <span aria-hidden="true">✓ </span>}
              {s.label}
            </Link>
          </li>
        ))}
        <li className="ml-auto shrink-0 pl-4 text-muted">
          Step {i + 1} of {STEPS.length}
        </li>
      </ol>
    </nav>
  );
}
