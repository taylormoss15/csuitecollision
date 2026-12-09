import { X } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { Reveal } from "@/components/ui/Reveal";
import { LeadButton } from "@/components/lead/LeadButton";

/** TODO(content): confirm these disqualifiers with Taylor and Mike. */
const notFor = [
  {
    title: "You'd trade repair safety for margin.",
    body: "Safety and quality minimums cap every ranking. No amount of profit makes up for them.",
  },
  {
    title: "You won't share your real numbers.",
    body: "Rankings and targets are only as good as the data behind them.",
  },
  {
    title: "You want a dashboard, not a plan.",
    body: "If ten minutes a week for the check-in is too much, the numbers won't move.",
  },
  {
    title: "You're replacing your shop management system.",
    body: "We work alongside the system you already use. We don't replace it.",
  },
];

export function NotFor() {
  return (
    <section aria-labelledby="notfor-title" className="section-y">
      <Container>
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-8">
          <Reveal className="lg:col-span-7">
            <Eyebrow>WHO IT&apos;S NOT FOR</Eyebrow>
            <h2 id="notfor-title" className="mt-5 text-headline font-medium text-balance">
              We&apos;re not for every shop.
              <br />
              <span className="text-muted">That&apos;s on purpose.</span>
            </h2>
          </Reveal>
          <Reveal delay={0.1} className="lg:col-span-4 lg:col-start-9 lg:self-end">
            <p className="text-lede text-muted text-pretty">
              Most owners who read this far are a great fit. A few aren&apos;t, and we&apos;d rather say so now.
            </p>
          </Reveal>
        </div>

        <ul className="mt-14 grid gap-px overflow-hidden rounded-card bg-line sm:grid-cols-2 lg:mt-20">
          {notFor.map((n, i) => (
            <li key={n.title} className="bg-white p-7 sm:p-8">
              <Reveal delay={i * 0.05}>
                <span className="flex size-8 items-center justify-center rounded-[8px] bg-mist" aria-hidden="true">
                  <X className="size-4 text-alert" strokeWidth={2.25} />
                </span>
                <h3 className="mt-6 text-xl font-medium tracking-[-0.025em]">{n.title}</h3>
                <p className="mt-2 max-w-md text-[0.9375rem] leading-relaxed text-muted">{n.body}</p>
              </Reveal>
            </li>
          ))}
        </ul>

        <div className="mt-10 flex flex-col items-center gap-3 text-center sm:flex-row sm:justify-center sm:gap-5">
          <p className="text-[0.9375rem]">Still with us?</p>
          <LeadButton source="not-for" size="lg" arrow className="w-full sm:w-auto">
            See how your shop ranks
          </LeadButton>
        </div>
      </Container>
    </section>
  );
}
