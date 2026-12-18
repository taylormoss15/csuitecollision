"use client";
import { useState, useTransition } from "react";
import { removeExpertAction, saveExpertAction } from "@/app/admin/actions";
import { Card, H2, inputClass } from "@/components/app/ui";
import { buttonClass } from "@/components/ui/Button";
import { DEFAULT_EXPERT_TEMPLATE, FILL_INS, expertLabel, expertMessage, type ExpertDef } from "@/lib/admin/model";
import { cn } from "@/lib/cn";

type Editing = Omit<ExpertDef, "id"> & { id?: string };

const SAMPLE = {
  shop: "Sample Shop",
  problem: "Touch time reads 0.4 hrs a day. Normal is 1 to 6.",
  cause: "repair start date isn't being set, so cars look like they sit for weeks.",
  self: "",
};

const blank: Editing = { name: "", company: "", email: "", covers: "", callLength: "30-minute", price: "", template: DEFAULT_EXPERT_TEMPLATE, handles: [] };

/** Who we hand data problems to: name, company, price, call length, preset message. */
export function ExpertsEditor({ experts }: { experts: ExpertDef[] }) {
  const [e, setE] = useState<Editing | null>(null);
  const [handlesText, setHandlesText] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  const open = (x: Editing) => {
    setE({ ...x });
    setHandlesText(x.handles.join(", "));
    setMsg(null);
  };
  const set = (k: keyof Editing, v: string) => setE((cur) => (cur ? { ...cur, [k]: v } : cur));

  const save = () =>
    e &&
    start(async () => {
      const r = await saveExpertAction({ ...e, handles: handlesText.split(",").map((x) => x.trim()).filter(Boolean) });
      setMsg(r.error ? { ok: false, text: r.error } : { ok: true, text: `Saved ${expertLabel(e)}.` });
      if (!r.error) setE(null);
    });
  const remove = () =>
    e?.id &&
    start(async () => {
      await removeExpertAction(e.id!);
      setMsg({ ok: true, text: `Removed ${expertLabel(e)}.` });
      setE(null);
    });

  const field = (label: string, k: keyof Editing, placeholder = "") => (
    <label className="block">
      <span className="mb-1 block text-sm text-muted">{label}</span>
      <input className={inputClass} value={String(e?.[k] ?? "")} placeholder={placeholder} onChange={(ev) => set(k, ev.target.value)} />
    </label>
  );

  return (
    <Card className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <H2>Setup experts, pricing and message presets</H2>
        <button type="button" className={buttonClass({ className: "h-11" })} onClick={() => open(blank)}>
          + Add an expert
        </button>
      </div>
      <p className="text-[0.9375rem] text-muted">
        Who we hand each kind of problem to and what it costs the shop. Picking an expert on a problem fills in their preset message and price; staff can still change both before it goes out.
      </p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] border-separate border-spacing-0 text-[0.9375rem]">
          <thead>
            <tr className="text-left text-xs text-muted">
              <th scope="col" className="w-1/4 border-b border-line-strong py-2 pr-2 font-medium">Expert</th>
              <th scope="col" className="border-b border-line-strong py-2 pr-2 font-medium">Handles</th>
              <th scope="col" className="w-1/4 border-b border-line-strong py-2 pr-2 font-medium">Price to the shop</th>
              <th scope="col" className="w-20 border-b border-line-strong py-2 font-medium">
                <span className="sr-only">Edit</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {experts.map((x) => (
              <tr key={x.id}>
                <th scope="row" className="border-b border-line py-2 pr-2 text-left font-medium">
                  {expertLabel(x)}
                  <div className="text-sm font-normal text-muted">
                    {x.callLength} call{x.email ? ` · ${x.email}` : ""}
                  </div>
                </th>
                <td className="border-b border-line py-2 pr-2">{x.covers}</td>
                <td className="border-b border-line py-2 pr-2">{x.price || "Not set"}</td>
                <td className="border-b border-line py-2">
                  <button type="button" className={buttonClass({ variant: "secondary", className: "h-10" })} aria-label={`Edit ${expertLabel(x)}`} onClick={() => open(x)}>
                    Edit
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {e && (
        <div className="flex flex-col gap-3 rounded-control border-2 border-ink p-4">
          <h3 className="font-medium">{e.id ? "Edit expert" : "New expert"}</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            {field("Name", "name")}
            {field("Company (blank = our own team)", "company")}
            {field("Email (copied on offers)", "email", "name@company.com")}
            {field("Price to the shop", "price", "e.g. $450 one-time, or Included in C-Suite")}
            {field("Call length", "callLength", "e.g. 45-minute")}
            {field("What they handle", "covers")}
          </div>
          <label className="block">
            <span className="mb-1 block text-sm text-muted">Usual pick for (comma-separated): problem types like costs_not_split, areas like financial or estimating, or stale / thin</span>
            <input className={inputClass} value={handlesText} onChange={(ev) => setHandlesText(ev.target.value)} />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm text-muted">Preset message. Fill-ins: {FILL_INS.map((k) => `{${k}}`).join(" ")}</span>
            <textarea rows={9} className={`${inputClass} resize-y text-[0.9375rem]`} value={e.template} onChange={(ev) => set("template", ev.target.value)} />
          </label>
          <div className="whitespace-pre-line rounded-control bg-mist p-3 text-[0.9375rem]">
            <div className="mb-1 text-xs text-muted">Preview with a sample problem</div>
            {expertMessage({ id: "", ...e }, SAMPLE, "", e.price)}
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={buttonClass({ className: "h-11" })} onClick={save} disabled={pending}>
              Save expert
            </button>
            <button type="button" className={buttonClass({ variant: "secondary", className: "h-11" })} onClick={() => setE(null)} disabled={pending}>
              Cancel
            </button>
            {e.id && (
              <button type="button" className={buttonClass({ variant: "secondary", className: "h-11 text-alert" })} onClick={remove} disabled={pending}>
                Remove expert
              </button>
            )}
          </div>
        </div>
      )}
      {msg && (
        <p role="status" className={cn("text-sm", msg.ok ? "text-green-dark" : "text-alert")}>
          {msg.text}
        </p>
      )}
    </Card>
  );
}
