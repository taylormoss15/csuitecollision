import { Container } from "@/components/ui/Container";
import { Reveal } from "@/components/ui/Reveal";
import { cn } from "@/lib/cn";

/**
 * The seven executive functions. TODO(product): confirm which are available
 * at launch; anything not yet available stays marked "Coming soon".
 */
const team = [
  { role: "CFO", area: "Finance", line: "Margins, cash flow and forecasting." },
  { role: "COO", area: "Operations", line: "Production, capacity and efficiency." },
  { role: "CMO", area: "Marketing", line: "Get found. Look consistent everywhere." },
  { role: "CRO", area: "Lead capture", line: "A daily follow-up list for estimates that haven't become jobs.", soon: true },
  { role: "HR", area: "People", line: "Staffing, training and accountability.", soon: true },
  { role: "CTO", area: "Technology", line: "Automation that takes work off your plate.", soon: true },
  { role: "CEO", area: "Strategy", line: "Risk, growth and a business that runs without you.", soon: true },
];

export function ExecutiveTools() {
  return (
    <section id="platform" aria-labelledby="tools-title" className="section-y bg-mist">
      <Container>
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-8">
          <Reveal className="lg:col-span-7">
            <h2 id="tools-title" className="text-headline font-medium text-balance">
              Your executive team.{" "}
              <span className="text-muted">Without the executive payroll.</span>
            </h2>
          </Reveal>
          <Reveal delay={0.1} className="lg:col-span-4 lg:col-start-9 lg:self-end">
            <p className="text-lede text-muted text-pretty">
              Seven functions working together behind the scenes. You see one view, one prioritized action list and
              one plan.
            </p>
          </Reveal>
        </div>

        <ul className="mt-14 grid border-t border-line-strong sm:grid-cols-2 lg:mt-20 lg:grid-cols-4">
          {team.map((t, i) => (
            <li key={t.role} className="border-b border-line-strong py-6 sm:pr-6 lg:py-8">
              <Reveal delay={(i % 4) * 0.05}>
                <div className="flex h-6 items-center justify-between gap-3">
                  <span className="font-mono text-xs text-muted">{t.role}</span>
                  {t.soon && (
                    <span className="rounded-[6px] bg-white px-2 py-0.5 font-mono text-[0.6875rem] text-muted shadow-[inset_0_0_0_1px_var(--color-line-strong)]">
                      Coming soon
                    </span>
                  )}
                </div>
                <h3 className={cn("mt-6 text-xl font-medium tracking-[-0.025em]", t.soon && "text-muted")}>
                  {t.area}
                </h3>
                <p className="mt-1.5 max-w-xs text-[0.9375rem] leading-relaxed text-muted">{t.line}</p>
              </Reveal>
            </li>
          ))}
          <li className="hidden border-b border-line-strong py-6 lg:block lg:py-8">
            <p className="flex h-6 items-center font-mono text-xs text-muted">ONE VIEW</p>
            <p className="mt-6 text-xl font-medium tracking-[-0.025em]">All seven, together.</p>
            <p className="mt-1.5 max-w-xs text-[0.9375rem] leading-relaxed text-muted">
              Add capabilities without adding complexity.
            </p>
          </li>
        </ul>
      </Container>
    </section>
  );
}
