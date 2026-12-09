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
              Daily. Weekly. Monthly.
              <br />
              <span className="text-muted">Your executive team keeps you on track.</span>
            </h2>
          </Reveal>
          <Reveal delay={0.1} className="lg:col-span-4 lg:col-start-9 lg:self-end">
            <p className="text-lede text-muted text-pretty">
              Reports tell you what happened. We help you decide what to do, keep everyone on it, and show whether it
              worked.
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
            <Rhythm when="Daily" length="2–5 minutes" title="Executive digest" body="Where you stand against your targets, today's actions, alerts and wins. By email or in the app.">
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
              </div>
            </Rhythm>
          </Reveal>

          <Reveal delay={0.1}>
            <Rhythm when="Weekly" length="10 minutes" title="Management check-in" body="Your score, progress to the next level, actions done and overdue, and roadblocks. Your GM can run it for you.">
              <div className="rounded-[10px] bg-white p-4 shadow-[0_0_0_1px_var(--color-line)]">
                <div className="flex items-end justify-between gap-3">
                  <div>
                    <p className="text-[0.75rem] text-muted">Shop score</p>
                    <p className="mt-1 font-mono text-[1.75rem] leading-none font-medium tracking-[-0.04em] tabular">
                      74<span className="text-[0.9375rem] text-muted">/100</span>
                    </p>
                  </div>
                  <span className="rounded-[4px] bg-green-soft px-1.5 py-px font-mono text-[0.6875rem] text-green-dark">
                    +2 this week
                  </span>
                </div>
                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-mist" aria-hidden="true">
                  <div className="h-full w-[40%] rounded-full bg-green" />
                </div>
                <p className="mt-2 text-[0.75rem] text-muted">Advanced · 6 pts to Premier</p>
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
