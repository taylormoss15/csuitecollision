"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { Check, Pause, Play } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { Reveal } from "@/components/ui/Reveal";
import { OperationsPanel, MarketingPanel, LeadsPanel } from "@/components/dashboard/ShowcasePanels";
import { cn } from "@/lib/cn";

type TabKey = "operations" | "marketing" | "leads";

const tabs: Array<{
  key: TabKey;
  label: string;
  soon?: boolean;
  summary: string;
  pains: string[];
  features: string[];
}> = [
  {
    key: "operations",
    label: "Operations",
    summary:
      "See where you make money and where it slips away, category by category and technician by technician. Every number has a target, and you can watch yourself close the gap month by month.",
    pains: [
      "Leaving money on every estimate?",
      "Margin leaking where you can't see it?",
      "Not knowing which techs produce?",
      "Cars sitting too long?",
    ],
    features: [
      "Parts gross profit",
      "Labor gross profit",
      "Paint and materials gross profit",
      "Sublet gross profit",
      "Technician efficiency",
      "Cycle time",
    ],
  },
  {
    key: "marketing",
    label: "Marketing",
    summary:
      "Customers check your hours, address and phone number before they call. Make sure every profile tells them the same, correct thing.",
    pains: ["Online profiles that don't match?", "Reviews that don't match your work?", "Fewer cars than last year?"],
    features: [
      "Google Business Profile",
      "Apple Maps",
      "Yelp",
      "Facebook",
      "Business information consistency",
      "Profiles requiring attention",
    ],
  },
  {
    key: "leads",
    label: "Lead capture",
    soon: true,
    summary:
      "Every estimate that hasn't turned into a repair order lands on a daily follow-up list, with the reason each job is won or lost. Easy to follow up, easy to see why.",
    pains: ["Losing leads you already paid for?", "Estimates that never come back?"],
    features: ["Daily follow-up list", "Open estimates not yet repair orders", "Why jobs are won or lost", "Estimate-to-RO conversion against target"],
  },
];

export function ProductShowcase() {
  const [active, setActive] = useState<TabKey>("operations");
  const tabRefs = useRef<Record<TabKey, HTMLButtonElement | null>>({ operations: null, marketing: null, leads: null });
  const baseId = useId();
  const current = tabs.find((t) => t.key === active)!;

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const i = tabs.findIndex((t) => t.key === active);
    let next = i;
    if (e.key === "ArrowRight") next = (i + 1) % tabs.length;
    else if (e.key === "ArrowLeft") next = (i - 1 + tabs.length) % tabs.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = tabs.length - 1;
    else return;
    e.preventDefault();
    setActive(tabs[next].key);
    tabRefs.current[tabs[next].key]?.focus();
  }

  return (
    <section aria-labelledby="showcase-title" className="section-y">
      <Container>
        <Reveal className="max-w-3xl">
          <Eyebrow>THE PLATFORM</Eyebrow>
          <h2 id="showcase-title" className="mt-5 text-headline font-medium text-balance">
            See the whole business. Fix what matters first.
          </h2>
        </Reveal>

        <div
          role="tablist"
          aria-label="Product areas"
          onKeyDown={onKeyDown}
          className="mt-12 flex gap-1 overflow-x-auto border-b border-line md:mt-16"
        >
          {tabs.map((tab) => {
            const selected = tab.key === active;
            return (
              <button
                key={tab.key}
                ref={(el) => {
                  tabRefs.current[tab.key] = el;
                }}
                role="tab"
                type="button"
                id={`${baseId}-tab-${tab.key}`}
                aria-selected={selected}
                aria-controls={`${baseId}-panel-${tab.key}`}
                tabIndex={selected ? 0 : -1}
                onClick={() => setActive(tab.key)}
                className={cn(
                  "relative flex h-12 shrink-0 items-center gap-2 px-3 text-[0.9375rem] font-medium transition-colors sm:px-4",
                  selected ? "text-ink" : "text-muted hover:text-ink",
                )}
              >
                {tab.label}
                {tab.soon && (
                  <span className="font-mono text-[0.6875rem] font-normal text-muted">
                    <span className="sm:hidden">Soon</span>
                    <span className="hidden sm:inline">Coming soon</span>
                  </span>
                )}
                {selected && (
                  <motion.span
                    layoutId="showcase-tab-indicator"
                    className="absolute inset-x-3 -bottom-px h-0.5 bg-ink sm:inset-x-4"
                    transition={{ type: "spring", stiffness: 500, damping: 40 }}
                  />
                )}
              </button>
            );
          })}
        </div>

        <div
          role="tabpanel"
          id={`${baseId}-panel-${active}`}
          aria-labelledby={`${baseId}-tab-${active}`}
          tabIndex={0}
          className="mt-10 grid gap-10 rounded-card md:mt-14 lg:grid-cols-12 lg:gap-12"
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={active}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.3, ease: [0.25, 1, 0.5, 1] }}
              className="lg:col-span-5"
            >
              <PainRotator key={current.key} pains={current.pains} />
              <p className="mt-6 max-w-md text-lede text-muted text-pretty">{current.summary}</p>
              <ul className="mt-8 grid gap-x-6 sm:grid-cols-2 lg:grid-cols-1">
                {current.features.map((f) => (
                  <li key={f} className="flex items-center gap-3 border-t border-line py-3 text-[0.9375rem]">
                    <Check className="size-4 shrink-0 text-green-dark" aria-hidden="true" strokeWidth={2.25} />
                    {f}
                  </li>
                ))}
              </ul>
            </motion.div>
          </AnimatePresence>

          <div className="lg:col-span-7">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={active}
                initial={{ opacity: 0, y: 12, scale: 0.99 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.995 }}
                transition={{ duration: 0.4, ease: [0.25, 1, 0.5, 1] }}
              >
                {active === "operations" && <OperationsPanel />}
                {active === "marketing" && <MarketingPanel />}
                {active === "leads" && <LeadsPanel />}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </Container>
    </section>
  );
}

/**
 * Rotates through the customer pain points for the active tab.
 * Pauses on hover/focus, offers an explicit pause control (WCAG 2.2.2),
 * and never auto-rotates for visitors who prefer reduced motion.
 * Screen readers get the full list instead of a changing string.
 */
function PainRotator({ pains }: { pains: string[] }) {
  const reduce = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hovering, setHovering] = useState(false);
  const multiple = pains.length > 1;
  const running = multiple && !paused && !hovering && !reduce;

  // Visitors who prefer reduced motion start paused (set after mount to keep hydration stable).
  useEffect(() => {
    if (reduce) setPaused(true);
  }, [reduce]);

  const advance = useCallback(() => setIndex((i) => (i + 1) % pains.length), [pains.length]);

  useEffect(() => {
    if (!running) return;
    const t = window.setInterval(advance, 3600);
    return () => window.clearInterval(t);
  }, [running, advance]);

  return (
    <div onMouseEnter={() => setHovering(true)} onMouseLeave={() => setHovering(false)}>
      <ul className="sr-only">
        {pains.map((p) => (
          <li key={p}>{p}</li>
        ))}
      </ul>
      <div aria-hidden="true" className="relative h-[4.5rem] overflow-hidden sm:h-20">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.p
            key={pains[index]}
            initial={{ opacity: 0, y: reduce ? 0 : 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: reduce ? 0 : -20 }}
            transition={{ duration: 0.45, ease: [0.25, 1, 0.5, 1] }}
            className="absolute inset-x-0 top-0 text-[1.75rem] leading-[1.15] font-medium tracking-[-0.03em] text-balance sm:text-[2rem]"
          >
            {pains[index]}
          </motion.p>
        </AnimatePresence>
      </div>
      {multiple && (
        <div className="mt-2 flex items-center gap-3">
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            onFocus={() => setHovering(true)}
            onBlur={() => setHovering(false)}
            className="inline-flex size-7 items-center justify-center rounded-[6px] text-muted shadow-[inset_0_0_0_1px_var(--color-line-strong)] transition-colors hover:text-ink"
          >
            {paused ? (
              <Play className="size-3" aria-hidden="true" fill="currentColor" />
            ) : (
              <Pause className="size-3" aria-hidden="true" fill="currentColor" />
            )}
            <span className="sr-only">{paused ? "Play rotating questions" : "Pause rotating questions"}</span>
          </button>
          <div className="flex gap-1.5" aria-hidden="true">
            {pains.map((p, i) => (
              <button
                key={p}
                type="button"
                tabIndex={-1}
                onClick={() => setIndex(i)}
                className="group flex h-4 items-center"
              >
                <span
                  className={cn(
                    "block h-[3px] rounded-full transition-all duration-300",
                    i === index ? "w-6 bg-ink" : "w-3 bg-line-strong group-hover:bg-muted",
                  )}
                />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
