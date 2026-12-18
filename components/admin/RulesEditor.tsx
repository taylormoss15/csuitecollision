"use client";
import { useMemo, useState, useTransition } from "react";
import { discardRulesDraftAction, publishRulesAction, saveRulesDraftAction } from "@/app/admin/actions";
import { Card, H2, inputClass } from "@/components/app/ui";
import { buttonClass } from "@/components/ui/Button";
import { AREAS, METRICS, type Role } from "@/lib/scoring/config";
import { hasLeakModel, type ShopProfile } from "@/lib/scoring/leaks";
import { suggestTargets } from "@/lib/onboarding/targets";
import type { Effort } from "@/lib/onboarding/plan-catalog";
import {
  EFFORTS,
  OWNER_LABELS,
  TRAINING_SOURCES,
  catalogFromRules,
  configFromDraft,
  diffRules,
  rulesProblem,
  type RuleDef,
  type RuleSettings,
  type RulesData,
  type ScoringDraft,
} from "@/lib/admin/model";
import type { ScoringVersion } from "@/lib/admin/service";
import { cn } from "@/lib/cn";

export interface RulesPreviewShop {
  id: string;
  name: string;
  values: Record<string, number>;
  profile: ShopProfile | null;
  hidden: string[];
}

const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
const money = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;

function plansFor(r: RulesData, shops: RulesPreviewShop[], scoring: ScoringDraft) {
  const catalog = catalogFromRules(r);
  const metrics = configFromDraft(scoring).metrics;
  return new Map(
    shops.map((s) => [
      s.id,
      suggestTargets(s.values, s.profile, { catalog, jump: r.settings.jump, minUsd: r.settings.minUsd, hidden: new Set(s.hidden), metrics }).slice(0, r.settings.max),
    ]),
  );
}

export function RulesEditor({
  live,
  saved,
  savedNote,
  scoring,
  shops,
  versions,
  nextVersion,
}: {
  live: RulesData;
  saved: RulesData | null;
  savedNote: string;
  scoring: ScoringDraft;
  shops: RulesPreviewShop[];
  versions: ScoringVersion[];
  nextVersion: number;
}) {
  const [draft, setDraft] = useState<RulesData>(() => clone(saved ?? live));
  const [editing, setEditing] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [dirty, setDirty] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  const edit = (fn: (d: RulesData) => void) => {
    const d = clone(draft);
    fn(d);
    setDraft(d);
    setDirty(true);
    setMsg(null);
  };
  const editRule = (metricId: string, fn: (r: RuleDef) => void) =>
    edit((d) => {
      const r = d.rules.find((x) => x.metricId === metricId);
      if (r) fn(r);
    });

  const livePlans = useMemo(() => plansFor(live, shops, scoring), [live, shops, scoring]);
  const draftPlans = useMemo(() => plansFor(draft, shops, scoring), [draft, shops, scoring]);
  const changes = useMemo(() => diffRules(live, draft), [live, draft]);
  const problem = rulesProblem(draft);
  const shopsChanged = shops.filter((s) => livePlans.get(s.id)!.map((p) => p.metricId).join() !== draftPlans.get(s.id)!.map((p) => p.metricId).join()).length;
  const liveById = new Map(live.rules.map((r) => [r.metricId, JSON.stringify(r)]));

  const settings: { key: keyof RuleSettings; label: string; step: number; min: number; max: number; fmt: (n: number) => string }[] = [
    { key: "jump", label: "Levels up each target aims", step: 1, min: 1, max: 4, fmt: String },
    { key: "max", label: "Most action items a shop sees at once", step: 1, min: 1, max: 6, fmt: String },
    { key: "minUsd", label: "Hide actions worth less than ($/mo)", step: 250, min: 0, max: 100000, fmt: money },
    { key: "bigPct", label: "Flag an action worth more than this % of monthly sales", step: 1, min: 1, max: 50, fmt: (n) => `${n}%` },
  ];

  const addRule = () => {
    const used = new Set(draft.rules.map((r) => r.metricId));
    const m = METRICS.find((x) => !used.has(x.id));
    if (!m) return;
    edit((d) =>
      d.rules.push({
        metricId: m.id,
        name: "New action",
        owner: m.owner,
        effort: "Process change",
        on: true,
        trainingSource: "C Suite LMS",
        lesson: m.lesson,
        trainingLink: "",
        steps: [],
      }),
    );
    setEditing(m.id);
  };

  const run = (fn: () => Promise<{ error: string }>, okText: string, after?: () => void) =>
    start(async () => {
      const r = await fn();
      setMsg(r.error ? { ok: false, text: r.error } : { ok: true, text: okText });
      if (!r.error) {
        setDirty(false);
        after?.();
      }
    });

  const er = draft.rules.find((r) => r.metricId === editing);
  const usedByOthers = new Set(draft.rules.filter((r) => r.metricId !== editing).map((r) => r.metricId));
  const btn2 = buttonClass({ variant: "secondary", className: "h-10" });
  const stepBtn = "size-10 rounded-control border border-line-strong bg-white text-lg hover:border-ink";

  return (
    <div className="flex flex-col gap-5">
      <Card className="grid gap-4 sm:grid-cols-2">
        {settings.map((s) => (
          <div key={s.key} className="flex flex-col gap-1.5">
            <span className="text-[0.9375rem]">{s.label}</span>
            <div className="flex items-center gap-2">
              <button type="button" aria-label={`Lower: ${s.label}`} className={stepBtn} onClick={() => edit((d) => (d.settings[s.key] = Math.max(s.min, d.settings[s.key] - s.step)))}>
                −
              </button>
              <span className="min-w-16 text-center font-mono">{s.fmt(draft.settings[s.key])}</span>
              <button type="button" aria-label={`Raise: ${s.label}`} className={stepBtn} onClick={() => edit((d) => (d.settings[s.key] = Math.min(s.max, d.settings[s.key] + s.step)))}>
                +
              </button>
              {draft.settings[s.key] !== live.settings[s.key] && <span className="text-sm text-alert">was {s.fmt(live.settings[s.key])}</span>}
            </div>
          </div>
        ))}
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <H2>Rules</H2>
        <button type="button" className={buttonClass({ className: "h-11" })} onClick={addRule}>
          + Add a rule
        </button>
      </div>
      <div className="overflow-x-auto rounded-card border border-line bg-white">
        <table className="w-full min-w-[820px] border-separate border-spacing-0 text-[0.9375rem]">
          <thead>
            <tr className="text-left text-xs text-muted">
              <th scope="col" className="w-[7%] border-b border-line-strong px-3 py-2.5 font-medium">On</th>
              <th scope="col" className="w-[31%] border-b border-line-strong px-3 py-2.5 font-medium">Action (what the shop reads)</th>
              <th scope="col" className="w-[13%] border-b border-line-strong px-3 py-2.5 font-medium">Owner</th>
              <th scope="col" className="w-[21%] border-b border-line-strong px-3 py-2.5 font-medium">Training</th>
              <th scope="col" className="w-[10%] border-b border-line-strong px-3 py-2.5 font-medium">Shops (live → draft)</th>
              <th scope="col" className="w-[10%] border-b border-line-strong px-3 py-2.5 font-medium">$/mo, draft</th>
              <th scope="col" className="w-[8%] border-b border-line-strong px-3 py-2.5 font-medium">
                <span className="sr-only">Edit</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {draft.rules.map((r) => {
              const m = METRICS.find((x) => x.id === r.metricId);
              let a = 0,
                b = 0,
                usd = 0;
              for (const s of shops) {
                if (livePlans.get(s.id)!.some((p) => p.metricId === r.metricId)) a++;
                const p = draftPlans.get(s.id)!.find((x) => x.metricId === r.metricId);
                if (p) {
                  b++;
                  usd += p.monthly;
                }
              }
              const tag = !liveById.has(r.metricId) ? "New" : liveById.get(r.metricId) !== JSON.stringify(r) ? "Edited" : "";
              const nSteps = r.steps.filter((x) => x.trim()).length;
              return (
                <tr key={r.metricId} className={cn(editing === r.metricId && "bg-green-soft")}>
                  <td className="border-b border-line px-3 py-2.5">
                    <input type="checkbox" className="size-5" aria-label={`Rule on: ${r.name}`} checked={r.on} onChange={() => editRule(r.metricId, (x) => (x.on = !x.on))} />
                  </td>
                  <th scope="row" className="border-b border-line px-3 py-2.5 text-left font-normal">
                    <strong className="font-medium">{r.name || "(no name yet)"}</strong>
                    {tag && <span className="ml-2 text-xs text-alert">{tag}</span>}
                    <div className="text-sm text-muted">
                      {m?.name} · {r.effort} · {nSteps} step{nSteps === 1 ? "" : "s"}
                    </div>
                  </th>
                  <td className="border-b border-line px-3 py-2.5">{OWNER_LABELS[r.owner]}</td>
                  <td className="border-b border-line px-3 py-2.5 text-sm">
                    {r.trainingSource}: {r.lesson || "(none)"}
                  </td>
                  <td className={cn("border-b border-line px-3 py-2.5 font-mono", a !== b && "text-alert")}>{a === b ? b : `${a} → ${b}`}</td>
                  <td className="border-b border-line px-3 py-2.5 font-mono">{hasLeakModel(r.metricId) ? money(usd) : "no $ model"}</td>
                  <td className="border-b border-line px-3 py-2.5">
                    <button type="button" className={btn2} aria-label={`Edit ${r.name}`} onClick={() => setEditing(editing === r.metricId ? null : r.metricId)}>
                      {editing === r.metricId ? "Close" : "Edit"}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {er && (
        <section aria-label="Edit rule" className="flex flex-col gap-4 rounded-card border-2 border-ink bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <H2>{liveById.has(er.metricId) ? "Edit rule" : "New rule"}</H2>
            <label className="flex items-center gap-2 text-[0.9375rem]">
              <input type="checkbox" className="size-5" checked={er.on} onChange={() => editRule(er.metricId, (x) => (x.on = !x.on))} /> Rule is on
            </label>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-sm text-muted">Action name (what the shop reads)</span>
              <input className={inputClass} value={er.name} onChange={(e) => editRule(er.metricId, (x) => (x.name = e.target.value))} />
            </label>
            <label className="block">
              <span className="mb-1 block text-sm text-muted">Metric that triggers it</span>
              <select
                className={inputClass}
                value={er.metricId}
                onChange={(e) => {
                  const next = e.target.value;
                  const nm = METRICS.find((x) => x.id === next)!;
                  editRule(er.metricId, (x) => {
                    if (!x.lesson || x.lesson === METRICS.find((y) => y.id === x.metricId)?.lesson) x.lesson = nm.lesson;
                    x.metricId = next;
                  });
                  setEditing(next);
                }}
              >
                {AREAS.map((a) => (
                  <optgroup key={a.id} label={a.name}>
                    {METRICS.filter((x) => x.area === a.id && !usedByOthers.has(x.id)).map((x) => (
                      <option key={x.id} value={x.id}>
                        {x.name}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-sm text-muted">Who owns it at the shop</span>
              <select className={inputClass} value={er.owner} onChange={(e) => editRule(er.metricId, (x) => (x.owner = e.target.value as Role))}>
                {Object.entries(OWNER_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-sm text-muted">Effort tag</span>
              <select className={inputClass} value={er.effort} onChange={(e) => editRule(er.metricId, (x) => (x.effort = e.target.value as Effort))}>
                {EFFORTS.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
          </div>
          <p className="text-sm text-muted">
            Shows up when this metric is below Elite for the shop; the goal is set {draft.settings.jump} levels up.{" "}
            {hasLeakModel(er.metricId) ? "Ranked by dollars using the money model." : "No money model for this metric yet, so it is worth $0 and ranks after the dollar items."}
          </p>

          <h3 className="font-medium">Training assigned (LMS)</h3>
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="block">
              <span className="mb-1 block text-sm text-muted">Where the training lives</span>
              <select className={inputClass} value={er.trainingSource} onChange={(e) => editRule(er.metricId, (x) => (x.trainingSource = e.target.value))}>
                {TRAINING_SOURCES.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-sm text-muted">Lesson or course</span>
              <input className={inputClass} value={er.lesson} onChange={(e) => editRule(er.metricId, (x) => (x.lesson = e.target.value))} />
            </label>
            <label className="block">
              <span className="mb-1 block text-sm text-muted">Link (optional)</span>
              <input className={inputClass} value={er.trainingLink} placeholder="https://" onChange={(e) => editRule(er.metricId, (x) => (x.trainingLink = e.target.value))} />
            </label>
          </div>

          <label className="block">
            <span className="mb-1 block font-medium">Steps to resolve</span>
            <span className="mb-1.5 block text-sm text-muted">One step per line. The shop sees these as a checklist on the target.</span>
            <textarea rows={5} className={`${inputClass} resize-y`} value={er.steps.join("\n")} onChange={(e) => editRule(er.metricId, (x) => (x.steps = e.target.value.split("\n")))} />
          </label>

          <div className="flex flex-col gap-1.5 rounded-control bg-mist p-3.5">
            <span className="text-xs text-muted">Preview: what the shop sees</span>
            <div className="flex flex-wrap justify-between gap-2">
              <strong className="font-medium">{er.name || "(no name yet)"}</strong>
              <span className="text-sm text-muted">
                {OWNER_LABELS[er.owner]} · {er.effort}
              </span>
            </div>
            <ol className="list-decimal pl-5 text-[0.9375rem]">
              {er.steps.filter((x) => x.trim()).length ? er.steps.filter((x) => x.trim()).map((x, i) => <li key={i}>{x}</li>) : <li className="text-muted">(add steps above)</li>}
            </ol>
            <p className="text-[0.9375rem]">
              Training: {er.trainingSource}: {er.lesson || "(no lesson yet)"}
              {er.trainingLink && ` (${er.trainingLink})`}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={buttonClass({ className: "h-11" })} onClick={() => setEditing(null)}>
              Done
            </button>
            <button
              type="button"
              className={buttonClass({ variant: "secondary", className: "h-11 text-alert" })}
              onClick={() => {
                edit((d) => (d.rules = d.rules.filter((x) => x.metricId !== er.metricId)));
                setEditing(null);
              }}
            >
              Delete rule
            </button>
          </div>
          <p className="text-sm text-muted">Edits go into the draft. Nothing changes for shops until you press Publish.</p>
        </section>
      )}

      <Card className="flex flex-col gap-3">
        <H2>What the draft changes</H2>
        {savedNote && <p className="text-sm text-muted">{savedNote}</p>}
        {changes.length ? (
          <ul className="list-disc pl-5 text-[0.9375rem]">
            {changes.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted">No changes from the live rules.</p>
        )}
        <p className="font-medium">
          {shopsChanged ? `${shopsChanged} of ${shops.length} shops would see a different action plan.` : "No shop's action plan changes with the draft."}
        </p>
        {problem && <p className="text-sm text-alert">{problem}</p>}
        <label className="block">
          <span className="mb-1 block text-sm text-muted">Why this change (saved with the version)</span>
          <input className={inputClass} value={note} onChange={(e) => setNote(e.target.value)} />
        </label>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={buttonClass({ className: "h-11" })}
            disabled={pending || !changes.length || !!problem}
            onClick={() => run(() => publishRulesAction(draft, note), `Rules v${nextVersion} are live. New suggestions and new targets use them now.`, () => setNote(""))}
          >
            Publish rules as v{nextVersion}
          </button>
          <button type="button" className={buttonClass({ variant: "secondary", className: "h-11" })} disabled={pending || !dirty} onClick={() => run(() => saveRulesDraftAction(draft), "Draft saved.")}>
            Save draft
          </button>
          <button
            type="button"
            className={buttonClass({ variant: "secondary", className: "h-11" })}
            disabled={pending}
            onClick={() =>
              run(discardRulesDraftAction, "Draft discarded.", () => {
                setDraft(clone(live));
                setEditing(null);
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
        {versions.length > 0 && (
          <>
            <h3 className="mt-2 font-medium">Version history</h3>
            <ul className="flex flex-col gap-2 text-sm">
              {versions.map((v) => (
                <li key={v.version} className="border-t border-line pt-2">
                  <strong className="font-medium">v{v.version}</strong> · {v.at} · {v.by}
                  {v.note && <div className="text-muted">{v.note}</div>}
                </li>
              ))}
            </ul>
          </>
        )}
      </Card>
    </div>
  );
}
