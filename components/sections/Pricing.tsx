import { ArrowRight, Check } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { Reveal } from "@/components/ui/Reveal";
import { LeadButton } from "@/components/lead/LeadButton";
import { cn } from "@/lib/cn";

const plans = [
  {
    name: "Scorecard",
    price: "Free",
    unit: "for good",
    description: "Know where you stand, every month.",
    features: ["Your score and level in all 8 areas", "Top-line peer benchmarks", "Your #1 leak in dollars"],
    cta: "Get my free scorecard",
  },
  {
    name: "C-Suite",
    price: "$999",
    unit: "per month",
    description: "Every insight, and Mike in your corner.",
    features: [
      "Everything in Scorecard",
      "Every leak, who owns it and the plan to fix it",
      "All available tools",
      "Full peer benchmarks",
      "Every new tool included",
      "Quarterly group strategy call with Mike",
    ],
    cta: "Choose C-Suite",
    featured: true,
  },
  {
    name: "MSO",
    price: "~$399",
    unit: "per location, per month",
    description: "One view across every location.",
    features: ["Everything in C-Suite", "Multi-location roll-up dashboard", "Top 5 actions for each shop", "Monthly strategy call"],
    link: { label: "See the multi-location dashboard", href: "#mso" },
    cta: "Talk to us about MSO",
    note: "Approximate pricing, shown per location.",
  },
];

export function Pricing() {
  return (
    <section id="pricing" aria-labelledby="pricing-title" className="section-y border-t border-line bg-mist">
      <Container>
        <Reveal className="mx-auto max-w-2xl text-center">
          <Eyebrow>PRICING</Eyebrow>
          <h2 id="pricing-title" className="mt-5 text-headline font-medium text-balance">
            One subscription.
            <br />A better-run business.
          </h2>
          <p className="mx-auto mt-6 max-w-lg text-lede text-muted text-pretty">
            Choose the level of insight your shop needs. Get the tools to make better decisions without adding executive
            salaries.
          </p>
        </Reveal>

        <ul className="mt-16 grid gap-4 lg:mt-20 lg:grid-cols-3 lg:items-stretch">
          {plans.map((plan, i) => (
            <li key={plan.name} className="flex">
              <Reveal delay={i * 0.06} className="flex w-full">
                <article
                  aria-labelledby={`plan-${plan.name}`}
                  className={cn(
                    "flex w-full flex-col rounded-card p-7 sm:p-8",
                    plan.featured
                      ? "on-ink bg-ink text-white"
                      : "bg-white shadow-[0_0_0_1px_var(--color-line)]",
                  )}
                >
                  <div className="flex items-center justify-between gap-3">
                    <h3 id={`plan-${plan.name}`} className="text-lg font-medium tracking-[-0.02em]">
                      {plan.name}
                    </h3>
                    {plan.featured && (
                      <p className="flex items-center gap-1.5 font-mono text-[0.6875rem] tracking-[0.04em] text-green">
                        <span className="size-1.5 rounded-[2px] bg-green" aria-hidden="true" />
                        Most popular
                      </p>
                    )}
                  </div>
                  <p className={cn("mt-2 text-[0.9375rem]", plan.featured ? "text-muted-dark" : "text-muted")}>
                    {plan.description}
                  </p>
                  <p className="mt-8 flex items-baseline gap-2">
                    <span className="font-mono text-5xl font-medium tracking-[-0.05em] tabular">{plan.price}</span>
                    <span className={cn("text-sm", plan.featured ? "text-muted-dark" : "text-muted")}>{plan.unit}</span>
                  </p>
                  <LeadButton
                    source={`pricing-${plan.name.toLowerCase()}`}
                    variant={plan.featured ? "green" : "secondary"}
                    size="lg"
                    className="mt-8 w-full"
                  >
                    {plan.cta}
                  </LeadButton>
                  <ul
                    className={cn(
                      "mt-8 space-y-3 border-t pt-8 text-[0.9375rem]",
                      plan.featured ? "border-ink-3" : "border-line",
                    )}
                  >
                    {plan.features.map((f) => (
                      <li key={f} className="flex gap-3">
                        <Check
                          aria-hidden="true"
                          strokeWidth={2.25}
                          className={cn("mt-0.5 size-4 shrink-0", plan.featured ? "text-green" : "text-green-dark")}
                        />
                        {f}
                      </li>
                    ))}
                  </ul>
                  {(plan.link || plan.note) && (
                    <div className="mt-auto pt-8">
                      {plan.link && (
                        <a
                          href={plan.link.href}
                          className="group inline-flex items-center gap-1.5 text-[0.9375rem] font-medium underline-offset-4 hover:underline"
                        >
                          {plan.link.label}
                          <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                        </a>
                      )}
                      {plan.note && <p className="mt-3 text-xs leading-relaxed text-muted">{plan.note}</p>}
                    </div>
                  )}
                </article>
              </Reveal>
            </li>
          ))}
        </ul>

        <Reveal>
          <div className="mx-auto mt-10 flex max-w-3xl flex-col items-center justify-center gap-3 rounded-card bg-white px-6 py-5 text-center shadow-[0_0_0_1px_var(--color-line)] sm:flex-row sm:gap-4 sm:text-left">
            <span className="font-mono text-[0.6875rem] tracking-[0.12em] text-green-dark">PILOT SHOPS</span>
            <span className="hidden h-4 w-px bg-line sm:block" aria-hidden="true" />
            <p className="text-[0.9375rem]">Pilot shops get C-Suite free for 2–3 months, then $399 a month.</p>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
