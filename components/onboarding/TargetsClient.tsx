"use client";
import { useOptimistic, useState, useTransition } from "react";
import { setFixAction, togglePick } from "@/app/onboarding/actions";
import type { Suggestion } from "@/lib/onboarding/targets";
import { Button } from "@/components/ui/Button";
import { Card, H2 } from "@/components/app/ui";
import { cn } from "@/lib/cn";

const money = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;

export function TargetPicker({
  suggestions,
  picked,
  max,
  issues,
}: {
  suggestions: Suggestion[];
  picked: string[];
  max: number;
  issues: { id: string; self: string; help: string; resolution: "self" | "help" | null }[];
}) {
  const [more, setMore] = useState(false);
  const [, start] = useTransition();
  const [sel, setSel] = useOptimistic(picked, (cur: string[], id: string) =>
    cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id].slice(-max),
  );
  const toggle = (id: string) =>
    start(async () => {
      setSel(id);
      await togglePick(id);
    });
  const top = suggestions.slice(0, max);
  const rest = suggestions.slice(max);
  const chosen = suggestions.filter((s) => sel.includes(s.metricId));
  const sum = chosen.reduce((s, t) => s + t.monthly, 0);

  const card = (t: Suggestion) => {
    const on = sel.includes(t.metricId);
    return (
      <button
        key={t.metricId}
        type="button"
        aria-pressed={on}
        onClick={() => toggle(t.metricId)}
        className={cn(
          "grid w-full grid-cols-[auto_1fr_auto] items-start gap-x-3 gap-y-1 rounded-card border p-4 text-left transition-colors",
          on ? "border-ink shadow-[inset_0_0_0_1px_var(--color-ink)]" : "border-line hover:border-line-strong",
        )}
      >
        <span aria-hidden="true" className={cn("mt-0.5 grid size-5 place-items-center rounded border text-xs", on ? "border-ink bg-ink text-white" : "border-line-strong")}>
          {on ? "✓" : ""}
        </span>
        <b>{t.name}</b>
        <span className="tabular font-medium">{money(t.monthly)}/mo</span>
        <span className="col-start-2 col-end-4 text-sm text-muted">
          {t.metricName}: {t.fromText} → {t.toText} ({t.toLevel}) in 90 days · {t.ownerLabel} · {t.effort}
        </span>
      </button>
    );
  };

  const plan = {
    30: [
      ...issues.filter((i) => i.resolution).map((i) => (i.resolution === "help" ? `Get help: ${i.help}` : `Fix: ${i.self}`)),
      ...chosen.map((t) => `Train: "${t.lesson}" for ${t.ownerLabel.toLowerCase()}`),
    ],
    60: chosen.map((t) => `Check-in: ${t.metricName} halfway to ${t.toText}`),
    90: chosen.map((t) => `Target: ${t.metricName} at ${t.toText}`),
  };

  return (
    <>
      <H2>Our top {max} recommendations</H2>
      <p className="mt-1 text-sm text-muted" aria-live="polite">
        Picked {sel.length} of {max} · worth about {money(sum)}/mo
      </p>
      <div className="mt-3 space-y-3">{top.map(card)}</div>
      {rest.length > 0 && (
        <>
          <Button variant="secondary" className="mt-3" aria-expanded={more} onClick={() => setMore((m) => !m)}>
            {more ? "Hide" : "View more"} targets ({rest.length})
          </Button>
          {more && <div className="mt-3 space-y-3">{rest.map(card)}</div>}
        </>
      )}
      <H2 className="mt-10">Your 90-day plan</H2>
      <div className="mt-3 grid gap-3 md:grid-cols-3">
        {([30, 60, 90] as const).map((d) => (
          <Card key={d}>
            <h3 className="font-medium">By day {d}</h3>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
              {plan[d].length ? plan[d].map((x) => <li key={x}>{x}</li>) : <li className="text-muted">Nothing yet</li>}
            </ul>
          </Card>
        ))}
      </div>
    </>
  );
}

export function FixPicker({ issueId, current, self, help }: { issueId: string; current: "self" | "help" | null; self: string; help: string }) {
  const [, start] = useTransition();
  const [val, setVal] = useOptimistic(current, (_: "self" | "help" | null, v: "self" | "help") => v);
  const choose = (v: "self" | "help") =>
    start(async () => {
      setVal(v);
      await setFixAction(issueId, v);
    });
  return (
    <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="How to fix it">
      <Button variant={val === "self" ? "primary" : "secondary"} aria-pressed={val === "self"} onClick={() => choose("self")} className="h-auto min-h-10 whitespace-normal py-2 text-left">
        Myself: {self}
      </Button>
      <Button variant={val === "help" ? "primary" : "secondary"} aria-pressed={val === "help"} onClick={() => choose("help")} className="h-auto min-h-10 whitespace-normal py-2 text-left">
        Get help: {help}
      </Button>
    </div>
  );
}
