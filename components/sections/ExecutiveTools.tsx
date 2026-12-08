import { Container } from "@/components/ui/Container";
import { Reveal } from "@/components/ui/Reveal";

const tools = [
  {
    area: "Operations",
    role: "CFO + COO",
    line: "Know your numbers. Fix the gaps.",
    detail: "Gross profit by category, technician efficiency and cycle time, measured against shops like yours.",
  },
  {
    area: "Marketing",
    role: "CMO",
    line: "Get found. Look consistent everywhere.",
    detail: "Your hours, address and phone number, correct on every profile customers actually use.",
  },
  {
    area: "Lead capture",
    role: "Sales desk",
    line: "Turn more inquiries into jobs.",
    detail: "Track every inquiry and follow up on time, so fewer of the leads you paid for slip away.",
    soon: true,
  },
];

export function ExecutiveTools() {
  return (
    <section id="platform" aria-labelledby="tools-title" className="section-y bg-mist">
      <Container>
        <Reveal>
          <h2 id="tools-title" className="max-w-4xl text-headline font-medium text-balance">
            The tools of a CFO, COO and CMO.{" "}
            <span className="text-muted">Without the cost of hiring one.</span>
          </h2>
        </Reveal>

        <ol className="mt-16 grid border-t border-line-strong md:mt-24 md:grid-cols-3">
          {tools.map((tool, i) => (
            <li
              key={tool.area}
              className="border-b border-line-strong py-8 md:border-b-0 md:py-0 md:pt-8 md:not-last:border-r md:not-first:pl-8 md:not-last:pr-8"
            >
              <Reveal delay={i * 0.08}>
                <div className="flex h-6 items-center justify-between gap-4">
                  <p className="font-mono text-xs text-muted">
                    0{i + 1} <span className="mx-1.5 text-line-strong">/</span> {tool.role}
                  </p>
                </div>
                <h3 className="mt-10 flex flex-wrap items-center gap-x-3 gap-y-1 text-2xl font-medium tracking-[-0.03em] md:mt-16">
                  {tool.area}
                  {tool.soon && (
                    <span className="rounded-[6px] bg-white px-2 py-0.5 font-mono text-[0.6875rem] font-normal tracking-normal text-muted shadow-[inset_0_0_0_1px_var(--color-line-strong)]">
                      Coming soon
                    </span>
                  )}
                </h3>
                <p className="mt-2 text-lg tracking-[-0.015em]">{tool.line}</p>
                <p className="mt-4 max-w-xs text-[0.9375rem] leading-relaxed text-muted">{tool.detail}</p>
              </Reveal>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  );
}
