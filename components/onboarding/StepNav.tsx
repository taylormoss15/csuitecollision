import Link from "next/link";
import { buttonClass } from "@/components/ui/Button";
import { continueFrom } from "@/app/onboarding/actions";
import { prevStep, type StepId } from "@/lib/onboarding/steps";

/** Back / Continue row at the bottom of a step. Every step can be skipped and revisited. */
export function StepNav({ step, label = "Continue", sticky = false, children }: { step: StepId; label?: string; sticky?: boolean; children?: React.ReactNode }) {
  const go = continueFrom.bind(null, step);
  const row = (
    <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-3">
      {step !== "business" && (
        <Link href={`/onboarding/${prevStep(step)}`} className={buttonClass({ variant: sticky ? "inverse" : "secondary" })}>
          Back
        </Link>
      )}
      <div className="min-w-0 flex-1">{children}</div>
      <form action={go}>
        <button type="submit" className={buttonClass({ variant: sticky ? "green" : "primary" })}>
          {label}
        </button>
      </form>
    </div>
  );
  if (sticky) return <div className="fixed inset-x-0 bottom-0 z-30 border-t border-ink-3 bg-ink text-white on-ink">{row}</div>;
  return <div className="mt-10 border-t border-line">{row}</div>;
}
