import { Container } from "@/components/ui/Container";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { Reveal } from "@/components/ui/Reveal";

/** How each role in the shop uses the platform. */
const roles = [
  {
    role: "Owner",
    when: "Monthly · 30 min",
    does: "Runs the executive meeting, sets targets and decides what to work on. Reads the daily digest in two minutes.",
  },
  {
    role: "General manager",
    when: "Weekly · 10 min",
    does: "Runs the weekly check-in, assigns actions and reports roadblocks so the plan adjusts.",
  },
  {
    role: "Estimators and front office",
    when: "Daily",
    does: "Work the follow-up list of open estimates and get training when their numbers call for it.",
  },
  {
    role: "Production and techs",
    when: "Daily",
    does: "See cycle-time and efficiency targets, and today's priorities to hit them.",
  },
  {
    role: "Office manager",
    when: "Monthly",
    does: "Connects your systems or uploads reports, so the numbers stay current.",
  },
];

export function WhoUsesIt() {
  return (
    <section id="who" aria-labelledby="who-title" className="section-y border-t border-line">
      <Container>
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-8">
          <Reveal className="lg:col-span-7">
            <Eyebrow>WHO USES IT</Eyebrow>
            <h2 id="who-title" className="mt-5 text-headline font-medium text-balance">
              Built for owners.
              <br />
              <span className="text-muted">Used by the whole shop.</span>
            </h2>
          </Reveal>
          <Reveal delay={0.1} className="lg:col-span-4 lg:col-start-9 lg:self-end">
            <p className="text-lede text-muted text-pretty">
              For independent collision shops and small multi-shop groups whose owners want a better business, not
              just a busier one. Owners set direction. Everyone else gets a short list of what to do.
            </p>
          </Reveal>
        </div>

        <ul className="mt-14 border-t border-line-strong lg:mt-20">
          {roles.map((r) => (
            <li
              key={r.role}
              className="grid gap-2 border-b border-line-strong py-6 sm:grid-cols-[1fr_9rem_2fr] sm:items-baseline sm:gap-8"
            >
                <h3 className="text-xl font-medium tracking-[-0.025em]">{r.role}</h3>
                <p className="font-mono text-xs text-green-dark">{r.when}</p>
                <p className="max-w-xl text-[0.9375rem] leading-relaxed text-muted">{r.does}</p>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
