"use client";

import { useId, useState, type ReactNode } from "react";
import { Plus } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { Placeholder } from "@/components/ui/Placeholder";
import { cn } from "@/lib/cn";

/**
 * TODO(content): every <Placeholder> below needs an approved answer.
 * Do not publish integrations, certifications, contract terms or benchmark
 * methodology until they are confirmed.
 */
const faqs: Array<{ q: string; a: ReactNode }> = [
  {
    q: "Is my shop's financial data secure?",
    a: (
      <Placeholder label="Answer pending">
        Approved description of how shop data is stored, protected and who can access it. List only security practices
        and certifications that have been confirmed.
      </Placeholder>
    ),
  },
  {
    q: "Which estimating and management systems do you support?",
    a: (
      <>
        <p>
          You can connect a supported system or upload your reports. The list of supported systems is being confirmed.
        </p>
        <Placeholder label="Answer pending" className="mt-4">
          Confirmed list of supported estimating and shop management systems.
        </Placeholder>
      </>
    ),
  },
  {
    q: "Does it work with QuickBooks?",
    a: <Placeholder label="Answer pending">Confirmed accounting integrations, if any.</Placeholder>,
  },
  {
    q: "Do I have to sign a long-term contract?",
    a: <Placeholder label="Answer pending">Confirmed contract length, billing terms and cancellation policy.</Placeholder>,
  },
  {
    q: "What happens when new tools are released?",
    a: (
      <>
        <p>C-Suite and MSO subscribers get every new tool as it&apos;s released, included in their plan.</p>
        <Placeholder label="To confirm" className="mt-4">
          Whether Scorecard subscribers can add new tools, and how.
        </Placeholder>
      </>
    ),
  },
  {
    q: "What do I get when I rank my shop?",
    a: (
      <>
        <p>Your free ranking shows how your shop stacks up and where you could improve.</p>
        <Placeholder label="Answer pending" className="mt-4">
          Confirmed list of metrics included, what the shop needs to provide and how long it takes.
        </Placeholder>
      </>
    ),
  },
  {
    q: "How are peer benchmarks calculated?",
    a: (
      <Placeholder label="Answer pending">
        Approved explanation of how peer groups are defined, which data is included and how the top 20% is
        determined.
      </Placeholder>
    ),
  },
];

export function FAQ() {
  const [open, setOpen] = useState<number | null>(0);
  const id = useId();

  return (
    <section aria-labelledby="faq-title" className="section-y border-t border-line">
      <Container>
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-4">
            <Eyebrow>FAQ</Eyebrow>
            <h2 id="faq-title" className="mt-5 text-headline font-medium">
              Questions, answered.
            </h2>
          </div>
          <ul className="border-t border-line lg:col-span-7 lg:col-start-6">
            {faqs.map((item, i) => {
              const isOpen = open === i;
              return (
                <li key={item.q} className="border-b border-line">
                  <h3>
                    <button
                      type="button"
                      id={`${id}-q-${i}`}
                      aria-expanded={isOpen}
                      aria-controls={`${id}-a-${i}`}
                      onClick={() => setOpen(isOpen ? null : i)}
                      className="group flex w-full items-center justify-between gap-6 py-6 text-left text-lg font-medium tracking-[-0.02em] sm:text-xl"
                    >
                      {item.q}
                      <span
                        className={cn(
                          "flex size-8 shrink-0 items-center justify-center rounded-control transition-[background-color,transform] duration-300 ease-out-quart group-hover:bg-mist",
                          isOpen && "rotate-45",
                        )}
                      >
                        <Plus className="size-4" aria-hidden="true" />
                      </span>
                    </button>
                  </h3>
                  <div
                    id={`${id}-a-${i}`}
                    role="region"
                    aria-labelledby={`${id}-q-${i}`}
                    inert={!isOpen}
                    className={cn(
                      "grid transition-[grid-template-rows,opacity] duration-300 ease-out-quart",
                      isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
                    )}
                  >
                    <div className="overflow-hidden">
                      <div className="max-w-xl pb-7 text-[0.9375rem] leading-relaxed text-muted">{item.a}</div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </Container>
    </section>
  );
}
