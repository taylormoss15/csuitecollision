"use client";
import { useMemo, useState, useTransition } from "react";
import { discardScoringDraftAction, publishScoringAction, saveScoringDraftAction } from "@/app/admin/actions";
import { Card, H2, inputClass } from "@/components/app/ui";
import { buttonClass } from "@/components/ui/Button";
import { AREAS, LEVELS, METRICS } from "@/lib/scoring/config";
import { valueForScore } from "@/lib/scoring/engine";
import { fmtValue } from "@/lib/onboarding/headline";
import { configFromDraft, diffScoring, levelIndex, scoreWithDraft, scoringProblem, type ScoringDraft } from "@/lib/admin/model";
import type { ScoringVersion } from "@/lib/admin/service";
import { cn } from "@/lib/cn";

export interface PreviewShop {
  id: string;
  name: string;
  values: Record<string, number>;
}

function Stepper({ label, value, onDec, onInc, suffix = "" }: { label: string; value: number; onDec: () => void; onInc: () => void; suffix?: string }) {
  const b = "size-10 rounded-control border border-line-strong bg-white text-lg hover:border-ink";
  return (
    <div className="flex items-center gap-2">
      <button type="button" aria-label={`Lower ${label}`} className={b} onClick={onDec}>
        −
      </button>
      <span className="min-w-12 text-center font-mono">
        {value}
        {suffix}
      </span>
      <button type="button" aria-label={`Raise ${label}`} className={b} onClick={onInc}>
        +
      </button>
    </div>
  );
}

const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));

export function ScoringEditor({
  live,
  saved,
  savedNote,
  shops,
  versions,
  nextVersion,
}: {
  live: ScoringDraft;
  saved: ScoringDraft | null;
  savedNote: string;
  shops: PreviewShop[];
  versions: ScoringVersion[];
  nextVersion: number;
}) {
  const [draft, setDraft] = useState<ScoringDraft>(() => clone(saved ?? live));
  const [raw, setRaw] = useState<Record<string, string[]>>({});
  const [metricId, setMetricId] = useState(METRICS[0].id);
  const [note, setNote] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [dirty, setDirty] = useState(false);
  const [pending, start] = useTransition();

  const edit = (fn: (d: ScoringDraft) => void) => {
    const d = clone(draft);
    fn(d);
    setDraft(d);
    setDirty(true);
    setMsg(null);
  };

  const changes = useMemo(() => diffScoring(live, draft), [live, draft]);
  const problem = scoringProblem(draft);
  const wsum = AREAS.reduce((s, a) => s + (draft.areaWeights[a.id] ?? 0), 0);

  const impact = useMemo(
    () =>
      shops.map((s) => {
        const a = scoreWithDraft(s.values, live);
        const b = scoreWithDraft(s.values, draft);
        return { s, a, b, move: levelIndex(a.level?.name) - levelIndex(b.level?.name) };
      }),
    [shops, live, draft],
  );
  const up = impact.filter((x) => x.a.level && x.b.level && x.move > 0).length;
  const down = impact.filter((x) => x.a.level && x.b.level && x.move < 0).length;

  const m = METRICS.find((x) => x.id === metricId)!;
  const md = draft.metrics[metricId];
  const lm = live.metrics[metricId];
  const anchorRaw = raw[metricId] ?? md.anchors.map(String);
  const draftMetric = configFromDraft(draft).metrics.find((x) => x.id === metricId)!;
  const areaSum = METRICS.filter((x) => x.area === m.area).reduce((s, x) => s + draft.metrics[x.id].weight, 0);

  const run = (fn: () => Promise<{ error: string }>, okText: string, after?: () => void) =>
    start(async () => {
      const r = await fn();
      setMsg(r.error ? { ok: false, text: r.error } : { ok: true, text: okText });
      if (!r.error) {
        setDirty(false);
        after?.();
      }
    });

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <div className="flex min-w-0 flex-col gap-5">
        <Card>
          <H2>Area weights</H2>
          <p className={cn("mb-3 mt-1 text-sm", wsum === 100 ? "text-muted" : "text-alert")}>
            {wsum === 100 ? "Weights add up to 100." : `Weights add up to ${wsum}. They must add up to 100 before you can publish.`}
          </p>
          <table className="w-full border-separate border-spacing-0 text-[0.9375rem]">
            <thead>
              <tr className="text-left text-xs text-muted">
                <th scope="col" className="w-3/5 border-b border-line-strong py-2 pr-2 font-medium">Area</th>
                <th scope="col" className="border-b border-line-strong py-2 font-medium">Share of overall score</th>
              </tr>
            </thead>
            <tbody>
              {AREAS.map((a) => (
                <tr key={a.id}>
                  <th scope="row" className="border-b border-line py-2 pr-2 text-left font-normal">
                    {a.name}
                    {draft.areaWeights[a.id] !== live.areaWeights[a.id] && <span className="ml-2 text-sm text-alert">was {live.areaWeights[a.id]}</span>}
                  </th>
                  <td className="border-b border-line py-2">
                    <Stepper
                      label={a.name}
                      value={draft.areaWeights[a.id]}
                      onDec={() => edit((d) => (d.areaWeights[a.id] = Math.max(0, d.areaWeights[a.id] - 1)))}
                      onInc={() => edit((d) => (d.areaWeights[a.id] = d.areaWeights[a.id] + 1))}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>

        <Card className="flex flex-col gap-3">
          <H2>Metric anchors</H2>
          <label className="block">
            <span className="mb-1 block text-sm text-muted">Metric</span>
            <select className={inputClass} value={metricId} onChange={(e) => setMetricId(e.target.value)}>
              {AREAS.map((a) => (
                <optgroup key={a.id} label={a.name}>
                  {METRICS.filter((x) => x.area === a.id).map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>
          <p className="text-sm text-muted">
            {m.formula} · anchors {m.provenance === "industry" ? "from industry benchmarks" : "proposed, need Mike's sign-off"} · min sample {m.minSample}
          </p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[0, 60, 90, 100].map((pts, i) => {
              const ok = Number.isFinite(parseFloat(anchorRaw[i]));
              const changed = md.anchors[i] !== lm.anchors[i];
              return (
                <label key={pts} className="block">
                  <span className="mb-1 block text-sm text-muted">
                    Scores {pts} ({m.unit})
                  </span>
                  <input
                    inputMode="decimal"
                    className={cn(inputClass, "font-mono", (!ok || changed) && "border-alert")}
                    value={anchorRaw[i]}
                    onChange={(e) => {
                      const next = [...anchorRaw];
                      next[i] = e.target.value;
                      setRaw({ ...raw, [metricId]: next });
                      const n = parseFloat(e.target.value);
                      if (Number.isFinite(n)) edit((d) => (d.metrics[metricId].anchors[i] = n));
                    }}
                  />
                </label>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-[0.9375rem]">Weight inside its area</span>
            <Stepper
              label="metric weight"
              value={md.weight}
              onDec={() => edit((d) => (d.metrics[metricId].weight = Math.max(0, d.metrics[metricId].weight - 5)))}
              onInc={() => edit((d) => (d.metrics[metricId].weight = d.metrics[metricId].weight + 5))}
            />
            <span className="text-sm text-muted">
              Metrics in this area add up to {areaSum}
              {areaSum === 100 ? "." : " (scores are rescaled, but 100 is tidier)."}
            </span>
          </div>
          <div>
            <p className="mb-1.5 text-sm text-muted">Raw value a shop needs for each level (from the draft anchors)</p>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              {[...LEVELS].reverse().map((l) => (
                <div key={l.name} className="rounded-control bg-mist px-2.5 py-1.5">
                  <div className="text-xs text-muted">{l.name}</div>
                  <div className="font-mono text-sm">{fmtValue(draftMetric, Math.round(valueForScore(l.min, draftMetric.anchors) * 10) / 10)}</div>
                </div>
              ))}
            </div>
          </div>
        </Card>

        <Card className="flex flex-col gap-3">
          <H2>Safety gates</H2>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-[0.9375rem]">Repair quality and safety under this caps a shop at Advanced</span>
            <Stepper
              label="quality gate"
              value={draft.gates.qualityFloor}
              onDec={() => edit((d) => (d.gates.qualityFloor = Math.max(0, d.gates.qualityFloor - 5)))}
              onInc={() => edit((d) => (d.gates.qualityFloor = Math.min(100, d.gates.qualityFloor + 5)))}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-[0.9375rem]">Pre/post scan rate under this bars Elite</span>
            <Stepper
              label="scan gate"
              value={draft.gates.scanRateFloor}
              suffix="%"
              onDec={() => edit((d) => (d.gates.scanRateFloor = Math.max(50, d.gates.scanRateFloor - 1)))}
              onInc={() => edit((d) => (d.gates.scanRateFloor = Math.min(100, d.gates.scanRateFloor + 1)))}
            />
          </div>
        </Card>
      </div>

      <div className="flex min-w-0 flex-col gap-5">
        <Card className="flex flex-col gap-3">
          <H2>Preview: how shops move</H2>
          <p className="font-medium">
            {changes.length
              ? `${up} shop${up === 1 ? "" : "s"} move up a level, ${down} move down, ${impact.length - up - down} stay put.`
              : "No draft changes yet. Change a weight, anchor or gate to see who moves."}
          </p>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[340px] border-separate border-spacing-0 text-sm">
              <thead>
                <tr className="text-left text-xs text-muted">
                  <th scope="col" className="border-b border-line-strong py-2 pr-2 font-medium">Shop</th>
                  <th scope="col" className="border-b border-line-strong py-2 pr-2 font-medium">Live</th>
                  <th scope="col" className="border-b border-line-strong py-2 pr-2 font-medium">Draft</th>
                  <th scope="col" className="border-b border-line-strong py-2 font-medium">Move</th>
                </tr>
              </thead>
              <tbody>
                {impact.map(({ s, a, b, move }) => {
                  const pts = a.overall != null && b.overall != null ? Math.round((b.overall - a.overall) * 10) / 10 : 0;
                  return (
                    <tr key={s.id}>
                      <th scope="row" className="border-b border-line py-2 pr-2 text-left font-normal">{s.name}</th>
                      <td className="border-b border-line py-2 pr-2">
                        {a.overall?.toFixed(1) ?? "–"} {a.level?.name ?? ""}
                      </td>
                      <td className="border-b border-line py-2 pr-2">
                        {b.overall?.toFixed(1) ?? "–"} {b.level?.name ?? ""}
                      </td>
                      <td className={cn("border-b border-line py-2 font-medium", move > 0 ? "text-green-dark" : move < 0 ? "text-alert" : "text-muted")}>
                        {move > 0 ? `Up ${move}` : move < 0 ? `Down ${-move}` : pts ? `${pts > 0 ? "+" : ""}${pts} pts` : "–"}
                      </td>
                    </tr>
                  );
                })}
                {!impact.length && (
                  <tr>
                    <td colSpan={4} className="py-3 text-muted">
                      No shops with data yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <h3 className="mt-1 font-medium">Shops per level (live → draft)</h3>
          <ul className="grid grid-cols-2 gap-1.5 text-sm">
            {LEVELS.map((l) => {
              const a = impact.filter((x) => x.a.level?.name === l.name).length;
              const b = impact.filter((x) => x.b.level?.name === l.name).length;
              return (
                <li key={l.name} className="flex justify-between rounded-control bg-mist px-2.5 py-1.5">
                  <span>{l.name}</span>
                  <span className={cn("font-mono", a !== b && "font-medium text-alert")}>{a === b ? b : `${a} → ${b}`}</span>
                </li>
              );
            })}
          </ul>
        </Card>

        <Card className="flex flex-col gap-3">
          <H2>Save and publish</H2>
          {savedNote && <p className="text-sm text-muted">{savedNote}</p>}
          {changes.length ? (
            <ul className="list-disc pl-5 text-[0.9375rem]">
              {changes.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">No changes from the live version.</p>
          )}
          {problem && changes.length > 0 && <p className="text-sm text-alert">{problem}</p>}
          <label className="block">
            <span className="mb-1 block text-sm text-muted">Why this change (saved with the version)</span>
            <input className={inputClass} value={note} onChange={(e) => setNote(e.target.value)} />
          </label>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className={buttonClass({ className: "h-11" })}
              disabled={pending || !changes.length || !!problem}
              onClick={() => run(() => publishScoringAction(draft, note), `Scoring v${nextVersion} is live. Every shop was re-scored under it; past scores keep their old version too.`, () => setNote(""))}
            >
              Publish as v{nextVersion}
            </button>
            <button
              type="button"
              className={buttonClass({ variant: "secondary", className: "h-11" })}
              disabled={pending || !dirty}
              onClick={() => run(() => saveScoringDraftAction(draft), "Draft saved. Anyone on staff can pick it up from here.")}
            >
              Save draft
            </button>
            <button
              type="button"
              className={buttonClass({ variant: "secondary", className: "h-11" })}
              disabled={pending}
              onClick={() =>
                run(discardScoringDraftAction, "Draft discarded.", () => {
                  setDraft(clone(live));
                  setRaw({});
                })
              }
            >
              Discard draft
            </button>
          </div>
          {msg && (
            <p role="status" className={cn("text-sm", msg.ok ? "text-green-dark" : "text-alert")}>
              {msg.text}
            </p>
          )}
          <h3 className="mt-2 font-medium">Version history</h3>
          <ul className="flex flex-col gap-2 text-sm">
            {versions.map((v) => (
              <li key={v.version} className="border-t border-line pt-2">
                <strong className="font-medium">v{v.version}</strong> · {v.at} · {v.by}
                {v.note && <div className="text-muted">{v.note}</div>}
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
