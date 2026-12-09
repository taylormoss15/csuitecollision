import { Container } from "@/components/ui/Container";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { Reveal } from "@/components/ui/Reveal";

const steps = [
  {
    when: "Days 1–2",
    title: "Connect your numbers.",
    body: "Connect a supported system or upload your reports.",
  },
  {
    when: "Days 3–5",
    title: "Get ranked.",
    body: "We analyze your business and score every area against clear targets.",
  },
  {
    when: "Day 7",
    title: "Set your game plan.",
    body: "Your first targets and top priorities, agreed in your first executive meeting.",
  },
];

/** The five improvement levers from the strategic blueprint. */
const levers = [
  {
    title: "Training",
    body: "The right learning for estimators, techs, front office or managers, when a number says they need it.",
  },
  {
    title: "Automation",
    body: "Phone answering, estimate follow-up, reminders and customer updates that run without you.",
  },
  {
    title: "Process improvement",
    body: "Standard ways to schedule, plan repairs, order parts, check quality and run meetings.",
  },
  {
    title: "Resource allocation",
    body: "When to hire, shift people, restructure roles or add equipment and capacity.",
  },
  {
    title: "Business strategy",
    body: "Labor rates, pricing, DRP and customer mix, vendors and new revenue.",
  },
];

export function Onboarding() {
  return (
    <section id="how" aria-labelledby="onboarding-title" className="on-ink section-y bg-ink text-white">
      <Container>
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-8">
          <Reveal className="lg:col-span-6">
            <Eyebrow onInk>HOW IT WORKS</Eyebrow>
            <h2 id="onboarding-title" className="mt-5 text-display font-medium">
              Live in <span className="text-green">7</span> days.
            </h2>
          </Reveal>
          <Reveal delay={0.1} className="lg:col-span-4 lg:col-start-9 lg:self-end">
            <p className="text-lede text-muted-dark text-pretty">
              You&apos;ve got cars to fix. Getting started shouldn&apos;t become another full-time job.
            </p>
          </Reveal>
        </div>

        <ol className="mt-16 grid gap-px overflow-hidden rounded-card bg-ink-3 md:grid-cols-3 lg:mt-20">
          {steps.map((step, i) => (
            <li key={step.title} className="bg-ink">
              <Reveal delay={i * 0.1} className="flex h-full flex-col p-7 sm:p-8 md:min-h-60 lg:p-10">
                <div className="flex items-center gap-3">
                  <span className="font-mono text-sm text-green">0{i + 1}</span>
                  <span className="h-px flex-1 bg-ink-3" aria-hidden="true" />
                  <span className="font-mono text-xs text-muted-dark">{step.when}</span>
                </div>
                <h3 className="mt-10 text-2xl font-medium tracking-[-0.03em] md:mt-auto">{step.title}</h3>
                <p className="mt-3 text-[0.9375rem] leading-relaxed text-muted-dark">{step.body}</p>
              </Reveal>
            </li>
          ))}
        </ol>

        {/* Then the work begins */}
        <div className="mt-24 grid gap-10 lg:mt-32 lg:grid-cols-12 lg:gap-8">
          <Reveal className="lg:col-span-7">
            <Eyebrow onInk>THEN YOUR EXECUTIVE TEAM GOES TO WORK</Eyebrow>
            <h3 className="mt-5 text-headline font-medium text-balance">
              Real changes.
              <br />
              <span className="text-muted-dark">Not more reports.</span>
            </h3>
          </Reveal>
          <Reveal delay={0.1} className="lg:col-span-4 lg:col-start-9 lg:self-end">
            <p className="text-lede text-muted-dark text-pretty">
              Every gap gets a fix you can act on, using five practical ways to improve a shop. You choose what to work on each
              month, and we track whether it worked.
            </p>
          </Reveal>
        </div>

        <ol className="mt-12 grid border-t border-ink-3 sm:grid-cols-2 lg:mt-16 lg:grid-cols-5">
          {levers.map((l, i) => (
            <li key={l.title} className="border-b border-ink-3 py-7 sm:pr-6 lg:border-b-0 lg:pr-6">
              <Reveal delay={i * 0.06}>
                <span className="font-mono text-xs text-green">0{i + 1}</span>
                <h4 className="mt-5 text-lg font-medium tracking-[-0.02em]">{l.title}</h4>
                <p className="mt-2 text-[0.9375rem] leading-relaxed text-muted-dark">{l.body}</p>
              </Reveal>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  );
}
