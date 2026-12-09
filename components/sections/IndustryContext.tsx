import { Container } from "@/components/ui/Container";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { Reveal } from "@/components/ui/Reveal";

const problems = [
  {
    title: "You're the CFO, COO and CMO.",
    body: "And the estimator's backup and the parts chaser. Strategy happens at 9 p.m., if it happens at all.",
  },
  {
    title: "Your reports tell you what happened.",
    body: "Not why it happened, what to do next, or whether last month's fix actually worked.",
  },
  {
    title: "Money leaks where you can't see it.",
    body: "A point of margin here, an extra day per car there, estimates nobody followed up. It adds up.",
  },
];

/** The problem: why owners need an executive team now. */
export function IndustryContext() {
  return (
    <section aria-labelledby="context-title" className="section-y">
      <Container>
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-8">
          <Reveal className="lg:col-span-8">
            <Eyebrow>THE PROBLEM</Eyebrow>
            <h2
              id="context-title"
              className="mt-5 text-[clamp(2.75rem,1.4rem+4.2vw,5.25rem)] leading-[1.02] font-medium tracking-[-0.045em]"
            >
              <span className="block text-muted">Fewer cars.</span>
              <span className="block text-muted">More complexity.</span>
              <span className="block">Every job matters.</span>
            </h2>
          </Reveal>
          <Reveal delay={0.1} className="lg:col-span-4 lg:col-start-9 lg:self-end">
            <div className="border-l-2 border-green pl-6">
              <p className="text-lede text-pretty">
                You can&apos;t control how many cars get totaled. You can control how many customers choose your shop,
                how efficiently you repair their vehicles and how much you make on every job.
              </p>
            </div>
          </Reveal>
        </div>

        <ul className="mt-16 grid border-t border-line md:grid-cols-3 lg:mt-24">
          {problems.map((p, i) => (
            <li key={p.title} className="border-b border-line py-8 md:border-b-0 md:pr-10">
              <Reveal delay={i * 0.06}>
                <p className="font-mono text-xs text-muted">0{i + 1}</p>
                <h3 className="mt-5 text-xl font-medium tracking-[-0.025em]">{p.title}</h3>
                <p className="mt-2 max-w-sm text-[0.9375rem] leading-relaxed text-muted">{p.body}</p>
              </Reveal>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
