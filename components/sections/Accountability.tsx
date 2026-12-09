import { Bell, Check, CircleAlert, Trophy } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { Reveal } from "@/components/ui/Reveal";
import { SampleTag } from "@/components/ui/SampleTag";
import { cn } from "@/lib/cn";

// Every figure in this section is illustrative sample data.

const loop = ["Measure", "Set targets", "Act", "Stay accountable", "Prove it worked"];

export function Accountability() {
  return (
    <section aria-labelledby="rhythm-title" className="section-y border-t border-line">
      <Container>
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-8">
          <Reveal className="lg:col-span-7">
            <Eyebrow>STAY ACCOUNTABLE</Eyebrow>
            <h2 id="rhythm-title" className="mt-5 text-headline font-medium text-balance">
              Not a report.
              <br />
              <span className="text-muted">A conversation that keeps you on track.</span>
            </h2>
          </Reveal>
          <Reveal delay={0.1} className="lg:col-span-4 lg:col-start-9 lg:self-end">
            <p className="text-lede text-muted text-pretty">
              Every day, week and month, you tell it what&apos;s really happening: wins, roadblocks, a tech out sick. It
              adjusts the plan with you, so your targets stay real and you keep moving toward them.
            </p>
          </Reveal>
        </div>

        {/* The improvement loop */}
        <Reveal className="mt-12 lg:mt-16">
          <ol className="grid grid-cols-2 gap-px overflow-hidden rounded-card bg-line sm:grid-cols-5">
            {loop.map((step, i) => (
              <li
                key={step}
                className={cn(
                  "flex items-center gap-3 bg-white px-4 py-4 sm:flex-col sm:items-start sm:gap-2 sm:px-5",
                  i === loop.length - 1 && "col-span-2 sm:col-span-1",
                )}
              >
                <span className="font-mono text-xs text-green-dark">0{i + 1}</span>
                <span className="text-[0.9375rem] font-medium tracking-[-0.01em]">{step}</span>
              </li>
            ))}
          </ol>
        </Reveal>

        <div className="mt-4 grid gap-4 lg:grid-cols-3">
          <Reveal delay={0.05}>
            <Rhythm when="Daily" length="2–5 minutes" title="Executive digest" body="Where you stand against your targets, today's actions, alerts and wins. Reply in a tap. By email or in the app.">
              <div className="rounded-[10px] bg-white p-4 shadow-[0_0_0_1px_var(--color-line)]">
                <p className="flex items-center gap-2 text-[0.75rem] text-muted">
                  <Bell className="size-3.5" aria-hidden="true" />
                  Tuesday digest · 6:30 am
                </p>
                <p className="mt-2 text-[0.875rem] font-medium">2 of 3 targets on track</p>
                <ul className="mt-3 space-y-2 text-[0.75rem]">
                  <li className="flex gap-2">
                    <CircleAlert className="mt-px size-3.5 shrink-0 text-alert" aria-hidden="true" />
                    <span>Cycle time behind: 3 cars waiting on parts</span>
                  </li>
                  <li className="flex gap-2">
                    <Check className="mt-px size-3.5 shrink-0 text-green-dark" aria-hidden="true" strokeWidth={2.5} />
                    <span>Today: estimator calls back 4 open estimates</span>
                  </li>
                  <li className="flex gap-2">
                    <Trophy className="mt-px size-3.5 shrink-0 text-green-dark" aria-hidden="true" />
                    <span>Win: parts margin hit 32.1% yesterday</span>
                  </li>
                </ul>
                <div className="mt-3 flex flex-wrap gap-2 border-t border-line pt-3 text-[0.6875rem]">
                  <span className="rounded-[6px] bg-ink px-2 py-1 text-white">Done</span>
                  <span className="rounded-[6px] px-2 py-1 shadow-[inset_0_0_0_1px_var(--color-line-strong)]">
                    Something&apos;s in the way
                  </span>
                </div>
              </div>
            </Rhythm>
          </Reveal>

          <Reveal delay={0.1}>
            <Rhythm when="Weekly" length="10 minutes" title="Management check-in" body="Be honest about progress and roadblocks. The plan adjusts to keep you moving. Your GM can run it for you.">
              <div className="rounded-[10px] bg-white p-4 shadow-[0_0_0_1px_var(--color-line)]">
                <p className="flex items-center justify-between text-[0.75rem] text-muted">
                  Week 49 check-in
                  <span className="font-mono text-ink">
                    74<span className="text-muted">/100 · +2</span>
                  </span>
                </p>
                <div className="mt-3 space-y-2 text-[0.75rem] leading-snug">
                  <p className="ml-6 rounded-[8px] rounded-br-[2px] bg-ink px-3 py-2 text-white">
                    Two techs out this week. Cycle time will slip.
                  </p>
                  <p className="mr-6 rounded-[8px] rounded-bl-[2px] bg-mist px-3 py-2">
                    Got it. Cycle-time target moved one week, to mid-April. Moving 2 drop-offs to Monday and keeping your
                    parts margin plan as is.
                  </p>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 text-[0.75rem]">
                  <span className="rounded-[6px] bg-mist px-2.5 py-1.5">
                    <span className="font-mono font-medium">5</span> actions done
                  </span>
                  <span className="rounded-[6px] bg-[#FBEDE7] px-2.5 py-1.5 text-alert">
                    <span className="font-mono font-medium">1</span> overdue
                  </span>
                </div>
              </div>
            </Rhythm>
          </Reveal>

          <Reveal delay={0.15}>
            <Rhythm
              when="Monthly"
              length="30 minutes"
              title="Executive board meeting"
              body="A guided strategy review, not another PDF. Leave with owners, targets and deadlines set."
              dark
            >
              <div className="rounded-[10px] bg-ink-2 p-4 shadow-[0_0_0_1px_var(--color-ink-3)]">
                <p className="text-[0.75rem] text-muted-dark">Agenda</p>
                <ol className="mt-2 space-y-1.5 text-[0.75rem]">
                  {[
                    "Executive summary",
                    "Commitments",
                    "Results: parts margin +1.1 pts, about $11,000/yr",
                    "Risks and opportunities",
                    "Decisions",
                    "Accountability",
                  ].map((item, i) => (
                    <li key={item} className={cn("flex gap-2.5", i === 2 ? "text-white" : "text-muted-dark")}>
                      <span className={cn("font-mono", i === 2 ? "text-green" : "text-muted-dark")}>0{i + 1}</span>
                      {item}
                    </li>
                  ))}
                </ol>
              </div>
            </Rhythm>
          </Reveal>
        </div>

        <div className="mt-6 flex justify-center">
          <SampleTag />
        </div>
      </Container>
    </section>
  );
}

function Rhythm({
  when,
  length,
  title,
  body,
  dark,
  children,
}: {
  when: string;
  length: string;
  title: string;
  body: string;
  dark?: boolean;
  children: React.ReactNode;
}) {
  return (
    <article
      className={cn(
        "flex h-full flex-col rounded-card p-6 sm:p-7",
        dark ? "on-ink bg-ink text-white" : "bg-mist",
      )}
    >
      <p className={cn("flex items-center justify-between font-mono text-xs", dark ? "text-muted-dark" : "text-muted")}>
        <span className={dark ? "text-green" : "text-green-dark"}>{when.toUpperCase()}</span>
        <span>{length}</span>
      </p>
      <h3 className="mt-6 text-xl font-medium tracking-[-0.025em]">{title}</h3>
      <p className={cn("mt-2 text-[0.9375rem] leading-relaxed", dark ? "text-muted-dark" : "text-muted")}>{body}</p>
      <div className="mt-auto pt-6">{children}</div>
    </article>
  );
}
