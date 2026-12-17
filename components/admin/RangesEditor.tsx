"use client";
import { useState, useTransition } from "react";
import { removeRangeAction, saveRangeAction } from "@/app/admin/actions";
import { Card, H2, inputClass } from "@/components/app/ui";
import { buttonClass } from "@/components/ui/Button";
import { AREAS, METRICS } from "@/lib/scoring/config";
import type { RangeDef } from "@/lib/admin/service";
import { cn } from "@/lib/cn";

const num = (s: string) => (s.trim() === "" ? null : Number(s));
const ok = (s: string) => s.trim() === "" || Number.isFinite(Number(s));

/**
 * Normal range per metric. `values` is every shop's latest value per metric,
 * so each row can say how many shops it would flag today.
 */
export function RangesEditor({ ranges, values }: { ranges: RangeDef[]; values: Record<string, number[]> }) {
  const [rows, setRows] = useState(() => ranges.map((r) => ({ metricId: r.metricId, lo: r.lo == null ? "" : String(r.lo), hi: r.hi == null ? "" : String(r.hi) })));
  const [addId, setAddId] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const saved = new Map(ranges.map((r) => [r.metricId, r]));
  const used = new Set(rows.map((r) => r.metricId));
  const options = METRICS.filter((m) => !used.has(m.id));
  const pick = options.some((m) => m.id === addId) ? addId : (options[0]?.id ?? "");

  const save = (i: number) =>
    start(async () => {
      const r = rows[i];
      const res = await saveRangeAction({ metricId: r.metricId, lo: num(r.lo), hi: num(r.hi) });
      setMsg(res.error ? { ok: false, text: res.error } : { ok: true, text: `Saved the range for ${METRICS.find((m) => m.id === r.metricId)?.name}. Run data checks to flag shops against it.` });
    });
  const remove = (i: number) =>
    start(async () => {
      const r = rows[i];
      if (saved.has(r.metricId)) await removeRangeAction(r.metricId);
      setRows(rows.filter((_, j) => j !== i));
      setMsg({ ok: true, text: `Removed the range for ${METRICS.find((m) => m.id === r.metricId)?.name}.` });
    });
  const add = () => {
    const m = METRICS.find((x) => x.id === pick);
    if (!m) return;
    const lo = Math.min(m.anchors[0], m.anchors[3]);
    const hi = Math.max(m.anchors[0], m.anchors[3]);
    const pad = (hi - lo) * 0.5;
    const row = { metricId: m.id, lo: String(Math.max(0, Math.round((lo - pad) * 10) / 10)), hi: String(Math.round((hi + pad) * 10) / 10) };
    setRows([...rows, row]);
    start(async () => {
      const res = await saveRangeAction({ metricId: row.metricId, lo: num(row.lo), hi: num(row.hi) });
      setMsg(res.error ? { ok: false, text: res.error } : { ok: true, text: `Added a range for ${m.name}. Starting numbers come from its anchors; adjust them.` });
    });
  };

  return (
    <Card className="flex flex-col gap-3">
      <H2>Normal ranges we check against</H2>
      <p className="text-[0.9375rem] text-muted">
        A value outside its range is flagged instead of trusted. Change a number to see how many shops it would flag today, then save. Also flagged automatically: a metric that moves more than half its anchor span between windows, a connection that hasn&apos;t synced in 3 days, and fewer ROs or calls than the metric&apos;s minimum sample.
      </p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] border-separate border-spacing-0 text-[0.9375rem]">
          <thead>
            <tr className="text-left text-xs text-muted">
              <th scope="col" className="w-[36%] border-b border-line-strong py-2 pr-2 font-medium">Metric</th>
              <th scope="col" className="w-[16%] border-b border-line-strong py-2 pr-2 font-medium">Low</th>
              <th scope="col" className="w-[16%] border-b border-line-strong py-2 pr-2 font-medium">High</th>
              <th scope="col" className="w-[12%] border-b border-line-strong py-2 pr-2 font-medium">Shops flagged</th>
              <th scope="col" className="border-b border-line-strong py-2 font-medium">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => {
              const m = METRICS.find((x) => x.id === r.metricId);
              const lo = num(r.lo), hi = num(r.hi);
              const flagged = (values[r.metricId] ?? []).filter((v) => (lo != null && v < lo) || (hi != null && v > hi)).length;
              const s = saved.get(r.metricId);
              const changed = !s || String(s.lo ?? "") !== r.lo || String(s.hi ?? "") !== r.hi;
              const set = (k: "lo" | "hi", v: string) => setRows(rows.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
              return (
                <tr key={r.metricId}>
                  <th scope="row" className="border-b border-line py-2 pr-2 text-left font-normal">
                    {m?.name ?? r.metricId}
                    <div className="text-xs text-muted">in {m?.unit === "%" ? "percent" : m?.unit}</div>
                  </th>
                  {(["lo", "hi"] as const).map((k) => (
                    <td key={k} className="border-b border-line py-2 pr-2">
                      <input
                        inputMode="decimal"
                        aria-label={`${k === "lo" ? "Low" : "High"} for ${m?.name}`}
                        className={cn(inputClass, "font-mono", !ok(r[k]) && "border-alert")}
                        value={r[k]}
                        onChange={(e) => set(k, e.target.value)}
                      />
                    </td>
                  ))}
                  <td className={cn("border-b border-line py-2 pr-2 font-mono", flagged ? "text-alert" : "text-muted")}>{flagged}</td>
                  <td className="border-b border-line py-2">
                    <div className="flex flex-wrap gap-1.5">
                      {changed && (
                        <button type="button" className={buttonClass({ className: "h-10" })} disabled={pending || !ok(r.lo) || !ok(r.hi)} onClick={() => save(i)}>
                          Save
                        </button>
                      )}
                      <button type="button" className={buttonClass({ variant: "secondary", className: "h-10" })} disabled={pending} onClick={() => remove(i)} aria-label={`Remove range for ${m?.name}`}>
                        Remove
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-end gap-2">
        <label className="block min-w-0 flex-1 basis-72">
          <span className="mb-1 block text-sm text-muted">Add a range for</span>
          <select className={inputClass} value={pick} onChange={(e) => setAddId(e.target.value)}>
            {AREAS.map((a) => (
              <optgroup key={a.id} label={a.name}>
                {options.filter((m) => m.area === a.id).map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        <button type="button" className={buttonClass({ className: "h-11" })} onClick={add} disabled={pending || !pick}>
          + Add range
        </button>
      </div>
      {msg && (
        <p role="status" className={cn("text-sm", msg.ok ? "text-green-dark" : "text-alert")}>
          {msg.text}
        </p>
      )}
    </Card>
  );
}
