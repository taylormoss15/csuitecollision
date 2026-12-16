"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { startTrialAction } from "@/app/onboarding/actions";
import { fmtMoney, type Plan, type PlanId } from "@/lib/billing/plans";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";

export function PlanPicker({
  plans,
  defaultPlan,
  locations,
  reminderOn,
  firstChargeOn,
  stripe,
}: {
  plans: Plan[];
  defaultPlan: PlanId;
  locations: number;
  reminderOn: string;
  firstChargeOn: string;
  stripe: boolean;
}) {
  const [plan, setPlan] = useState<PlanId>(defaultPlan);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();
  const p = plans.find((x) => x.id === plan)!;
  const amount = p.priceCents * (p.perLocation ? locations : 1);

  return (
    <>
      <div className="grid gap-3 md:grid-cols-3" role="radiogroup" aria-label="Plan">
        {plans.map((x) => (
          <button
            key={x.id}
            type="button"
            role="radio"
            aria-checked={plan === x.id}
            onClick={() => setPlan(x.id)}
            className={cn(
              "relative flex flex-col gap-2 rounded-card border p-5 text-left transition-colors",
              plan === x.id ? "border-ink shadow-[inset_0_0_0_1px_var(--color-ink)]" : "border-line hover:border-line-strong",
            )}
          >
            {x.recommended && <span className="absolute right-4 top-4 rounded-full bg-green px-2 py-0.5 text-xs font-medium text-ink">Recommended</span>}
            <b className="text-lg">{x.name}</b>
            <span className="tabular text-2xl font-medium">
              {fmtMoney(x.priceCents)}
              <span className="text-sm font-normal text-muted">{x.per}</span>
            </span>
            <ul className="list-disc space-y-1 pl-5 text-sm">
              {x.lines.map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
          </button>
        ))}
      </div>

      {p.priceCents > 0 ? (
        <>
          <ol className="mt-6 grid gap-3 md:grid-cols-3">
            <li className="rounded-card bg-mist p-4">
              <b>Today</b>
              <div className="text-sm">Free month starts. Full plan unlocked. $0 charged.</div>
            </li>
            <li className="rounded-card bg-mist p-4">
              <b>{reminderOn}</b>
              <div className="text-sm">Reminder email: your first bill is in 3 business days.</div>
            </li>
            <li className="rounded-card bg-mist p-4">
              <b>{firstChargeOn}</b>
              <div className="text-sm">
                First charge: {fmtMoney(amount)}/mo{p.perLocation ? ` (${locations} location${locations === 1 ? "" : "s"})` : ""}. Cancel before then and pay
                nothing.
              </div>
            </li>
          </ol>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <Button
              variant="green"
              size="lg"
              disabled={pending}
              onClick={() =>
                start(async () => {
                  setError(null);
                  const r = await startTrialAction(plan);
                  if (r?.error) setError(r.error);
                  else router.refresh();
                })
              }
            >
              {stripe ? "Add a card and start free month" : "Use a test card and start free month"}
            </Button>
            <span className="text-sm text-muted">
              {stripe ? "You'll add your card on Stripe's secure page. We never see the number." : "Test mode: no card is collected and nothing is charged."}
            </span>
          </div>
          {error && <p className="mt-3 text-alert">{error}</p>}
        </>
      ) : (
        <p className="mt-6 text-muted">The free scorecard needs no card. Use the button below to continue on it.</p>
      )}
    </>
  );
}
