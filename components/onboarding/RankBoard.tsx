"use client";
import { useState, useTransition } from "react";
import { continueFrom, saveGuessAction } from "@/app/onboarding/actions";
import { guessedOverall } from "@/lib/onboarding/headline";
import { levelOf } from "@/lib/scoring/engine";
import { Card } from "@/components/app/ui";
import { buttonClass } from "@/components/ui/Button";
import Link from "next/link";
import { cn } from "@/lib/cn";

interface RankCard {
  areaId: string;
  areaName: string;
  metricId: string;
  question: string;
  ranges: { level: string; text: string }[];
}

export function RankBoard({ cards, initial }: { cards: RankCard[]; initial: Record<string, string | null> }) {
  const [guess, setGuess] = useState<Record<string, string | null>>(initial);
  const [, start] = useTransition();
  const set = (metricId: string, level: string | null) => {
    setGuess((g) => ({ ...g, [metricId]: level }));
    start(() => saveGuessAction(metricId, level));
  };
  const overall = guessedOverall(guess);
  const answered = cards.filter((c) => guess[c.metricId]).length;

  return (
    <>
      <div className="grid gap-4 md:grid-cols-2">
        {cards.map((c) => (
          <Card key={c.metricId}>
            <div className="text-sm text-muted">{c.areaName}</div>
            <h2 className="mt-1 font-medium" id={`q-${c.metricId}`}>
              {c.question}
            </h2>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4" role="group" aria-labelledby={`q-${c.metricId}`}>
              {c.ranges.map((r) => {
                const on = guess[c.metricId] === r.level;
                return (
                  <button
                    key={r.level}
                    type="button"
                    aria-pressed={on}
                    onClick={() => set(c.metricId, r.level)}
                    className={cn(
                      "flex min-h-14 flex-col items-start justify-center rounded-control border px-2.5 py-1.5 text-left transition-colors",
                      on ? "border-ink bg-ink text-white" : "border-line-strong hover:border-ink",
                    )}
                  >
                    <span className="tabular text-[0.9375rem] font-medium">{r.text}</span>
                    <span className={cn("text-xs", on ? "text-muted-dark" : "text-muted")}>{r.level}</span>
                  </button>
                );
              })}
              <button
                type="button"
                aria-pressed={!guess[c.metricId]}
                onClick={() => set(c.metricId, null)}
                className={cn(
                  "col-span-2 rounded-control border border-dashed px-2.5 py-2 text-sm sm:col-span-4",
                  !guess[c.metricId] ? "border-ink text-ink" : "border-line-strong text-muted hover:border-ink",
                )}
              >
                Not sure
              </button>
            </div>
          </Card>
        ))}
      </div>
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-ink-3 bg-ink text-white on-ink">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-3">
          <Link href="/onboarding/connect" className={buttonClass({ variant: "inverse" })}>
            Back
          </Link>
          <div className="min-w-0 flex-1" aria-live="polite">
            <div className="text-sm text-muted-dark">Your guess overall ({answered} of {cards.length} answered)</div>
            <strong>{overall != null ? `${levelOf(overall).name} · about ${Math.round(overall)}` : "Not sure yet"}</strong>
          </div>
          <form action={continueFrom.bind(null, "rank")}>
            <button type="submit" className={buttonClass({ variant: "green" })}>
              Continue
            </button>
          </form>
        </div>
      </div>
    </>
  );
}
