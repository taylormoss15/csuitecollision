"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { startTrialAction } from "@/app/onboarding/actions";
import { fmtMoney, type Plan, type PlanId } from "@/lib/billing/plans";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";

/** One plan's terms for this shop, worked out on the server. */
export interface Offer {
  pilot: boolean;
  unitCents: number;
  monthlyCents: number;
  standardCents: number;
  trialLabel: string;
  reminderOn: string;
  firstChargeOn: string;
}

export function PlanPicker({
  plans,
  offers,
  defaultPlan,
  locations,
  stripe,
}: {
  plans: Plan[];
  offers: Record<string, Offer>;
  defaultPlan: PlanId;
  locations: number;
  stripe: boolean;
}) {
  const [plan, setPlan] = useState<PlanId>(defaultPlan);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();
  const p = plans.find((x) => x.id === plan)!;
  const o = offers[p.id];
  const amount = o.monthlyCents;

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
              {fmtMoney(offers[x.id].unitCents)}
              <span className="text-sm font-normal text-muted">{x.per}</span>
            </span>
            {offers[x.id].pilot && (
              <span className="text-sm text-muted">
                Pilot price. Standard <s>{fmtMoney(offers[x.id].standardCents)}{x.per}</s>. First {offers[x.id].trialLabel.replace(/ free/, "")} free.
              </span>
            )}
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
              <div className="text-sm">{o.trialLabel[0].toUpperCase() + o.trialLabel.slice(1)} start{/months/.test(o.trialLabel) ? "" : "s"}. Full plan unlocked. $0 charged.</div>
            </li>
            <li className="rounded-card bg-mist p-4">
              <b>{o.reminderOn}</b>
              <div className="text-sm">Reminder email: your first bill is in 3 business days.</div>
            </li>
            <li className="rounded-card bg-mist p-4">
              <b>{o.firstChargeOn}</b>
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
              {stripe ? `Add a card and start ${o.trialLabel}` : `Use a test card and start ${o.trialLabel}`}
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
