import Link from "next/link";
import type { ReactNode } from "react";
import { Card, Chip, H2, MistCard } from "@/components/app/ui";
import { Check } from "lucide-react";
import { buttonClass } from "@/components/ui/Button";
import { SampleTag } from "@/components/ui/SampleTag";
import { LEVELS } from "@/lib/scoring/config";
import type { Tile, TargetView } from "@/lib/dashboard/service";
import type { WorkList } from "@/lib/connectors/sample-worklists";
import { toggleStep } from "@/app/dashboard/actions";
import { cn } from "@/lib/cn";

export const money = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;
export const fmtDay = (iso: string) => new Date(iso.slice(0, 10) + "T12:00:00Z").toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

/** Paid-only content: blurred behind an upgrade card on the free scorecard. */
export function Gate({ paid, title, body, children, canUpgrade = true }: { paid: boolean; title: string; body: string; children: ReactNode; canUpgrade?: boolean }) {
  if (paid) return <>{children}</>;
  return (
    <div className="relative min-h-80">
      <div aria-hidden="true" inert className="pointer-events-none max-h-[900px] select-none overflow-hidden blur-[7px]">
        {children}
      </div>
      <div className="absolute inset-0 flex items-start justify-center px-4 pt-10">
        <Card className="max-w-md text-center shadow-[0_10px_40px_rgba(0,0,0,0.18)]">
          <H2>{title}</H2>
          <p className="mt-2 text-muted">{body}</p>
          <p className="mt-2 text-sm text-muted">C-Suite $499 a month per shop. MSO $399 per location. First month free.</p>
          {canUpgrade && (
            <Link href="/onboarding/trial" className={buttonClass({ variant: "green", className: "mt-4" })}>
              Start free month
            </Link>
          )}
        </Card>
      </div>
    </div>
  );
}

/** The eight-level ladder with a marker at the score. */
export function Ladder({ score }: { score: number }) {
  const asc = [...LEVELS].reverse();
  const i = asc.findIndex((l, k) => score >= l.min && (k === asc.length - 1 || score < asc[k + 1].min));
  const top = asc[i + 1]?.min ?? 100;
  const pos = ((i + (score - asc[i].min) / (top - asc[i].min)) / asc.length) * 100;
  return (
    <div>
      <div className="relative mt-4 grid grid-cols-8 gap-[3px]" role="img" aria-label={`${asc[i].name}, level ${i + 1} of 8`}>
        {asc.map((l, k) => (
          <span key={l.name} className={cn("h-2.5 rounded-[3px]", k <= i ? "bg-green" : "bg-ink-3")} />
        ))}
        <i className="absolute -top-1.5 h-[22px] w-[3px] rounded bg-white" style={{ left: `calc(${pos}% - 1px)` }} />
      </div>
      <div className="mt-1.5 flex justify-between text-[0.8125rem] text-muted-dark">
        <span>Emerging</span>
        <span>Elite</span>
      </div>
    </div>
  );
}

const TONE_TEXT = { ok: "On track", warn: "Watch", bad: "Act today", wait: "No data" } as const;

export function Tiles({ tiles }: { tiles: Tile[] }) {
  if (!tiles.length) return null;
  return (
    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {tiles.map((t) => (
        <Card key={t.metricId}>
          <div className="flex items-start justify-between gap-2">
            <span className="text-sm text-muted">{t.name}</span>
            <Chip tone={t.tone} className="shrink-0 whitespace-nowrap">{TONE_TEXT[t.tone]}</Chip>
          </div>
          <div className="tabular mt-1 text-[1.75rem] font-medium tracking-[-0.03em]">{t.value ?? "–"}</div>
          <div className="text-sm text-muted">
            {t.missing ? "Connect the data source to measure this" : `${t.level} · Established at ${t.established} · Elite ${t.elite}`}
          </div>
        </Card>
      ))}
    </section>
  );
}

export function WorkListCard({ list, sample = true, children }: { list: WorkList; sample?: boolean; children?: ReactNode }) {
  return (
    <Card>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <H2>
          {list.title} ({list.rows.length})
        </H2>
        {sample && <SampleTag wrap label="Sample list until the connector is live" />}
      </div>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[520px] text-left text-[0.9375rem]">
          <thead className="text-sm text-muted">
            <tr>
              {list.cols.map((c) => (
                <th key={c} className="border-b border-line py-2 pr-3 font-medium">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {list.rows.map((r, i) => (
              <tr key={i}>
                {r.map((c, j) => (
                  <td key={j} className={cn("border-b border-line py-2.5 pr-3 align-top", j === 0 && "font-medium")}>
                    {c}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {list.more && <p className="mt-2 text-sm text-muted">{list.more}</p>}
      {children}
    </Card>
  );
}

/** A target with its steps; steps are tickable by anyone with plan_edit or the step's owner. */
export function TargetCard({ t, canEdit, showDollars }: { t: TargetView; canEdit: boolean; showDollars: boolean }) {
  return (
    <Card>
      <div className="flex items-center justify-between gap-2 text-sm text-muted">
        <span>Due {fmtDay(t.dueOn)}</span>
        <span>{t.owner}</span>
      </div>
      <h3 className="mt-2 font-medium">
        {t.name}: {t.fromText} → {t.toText}
      </h3>
      {showDollars && t.monthly > 0 && <p className="text-sm text-muted">Worth about {money(t.monthly)} a month</p>}
      <div className="mt-3 flex justify-between text-sm">
        <span>Now {t.nowText ?? "–"}</span>
        <span className="text-muted">{t.pct}% of the way</span>
      </div>
      <div className="mt-1 h-2 overflow-hidden rounded-full bg-mist">
        <div className="h-full rounded-full bg-green" style={{ width: `${t.pct}%` }} />
      </div>
      <ul className="mt-3 divide-y divide-line border-t border-line">
        {t.steps.map((s) => (
          <li key={s.id} className="flex items-start gap-3 py-2">
            {canEdit ? (
              <form action={toggleStep}>
                <input type="hidden" name="item" value={s.id} />
                <input type="hidden" name="done" value={s.done ? "0" : "1"} />
                <button
                  aria-label={`${s.done ? "Mark not done" : "Mark done"}: ${s.text}`}
                  className={cn(
                    "mt-0.5 grid size-6 place-items-center rounded-[6px] border",
                    s.done ? "border-green-dark bg-green text-ink" : "border-line-strong bg-white",
                  )}
                >
                  {s.done && <Check aria-hidden="true" className="size-4" />}
                </button>
              </form>
            ) : (
              <span aria-hidden="true" className={cn("mt-1 size-4 rounded-[4px] border", s.done ? "border-green-dark bg-green" : "border-line-strong")} />
            )}
            <span className={cn("text-sm", s.done && "text-muted line-through")}>
              {s.text}
              {s.dueDay && <span className="text-muted"> · day {s.dueDay}</span>}
            </span>
          </li>
        ))}
      </ul>
      {t.lesson && <p className="mt-2 text-sm text-muted">Lesson: {t.lesson}</p>}
    </Card>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <MistCard>
      <H2>{title}</H2>
      {children && <div className="mt-1 text-muted">{children}</div>}
    </MistCard>
  );
}
