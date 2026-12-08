import { Container } from "@/components/ui/Container";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { Reveal } from "@/components/ui/Reveal";

const steps = [
  { title: "Connect your numbers.", body: "Connect a supported system or upload your reports." },
  { title: "We fix your profiles.", body: "We get your online business information in order." },
  { title: "Get your first scorecard.", body: "See how you're doing and where to focus next." },
];

export function Onboarding() {
  return (
    <section aria-labelledby="onboarding-title" className="on-ink section-y bg-ink text-white">
      <Container>
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-8">
          <Reveal className="lg:col-span-6">
            <Eyebrow onInk>GETTING STARTED</Eyebrow>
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

        <ol className="relative mt-16 grid gap-px overflow-hidden rounded-card bg-ink-3 md:grid-cols-3 lg:mt-24">
          {steps.map((step, i) => (
            <li key={step.title} className="bg-ink">
              <Reveal delay={i * 0.1} className="flex h-full flex-col p-7 sm:p-8 md:min-h-64 lg:p-10">
                <div className="flex items-center gap-3">
                  <span className="font-mono text-sm text-green">0{i + 1}</span>
                  <span className="h-px flex-1 bg-ink-3" aria-hidden="true" />
                </div>
                <h3 className="mt-12 text-2xl font-medium tracking-[-0.03em] md:mt-auto">{step.title}</h3>
                <p className="mt-3 text-[0.9375rem] leading-relaxed text-muted-dark">{step.body}</p>
              </Reveal>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  );
}
