"use client";
import { useState, useTransition } from "react";
import { changeIssueAction, sendIssueAction } from "@/app/admin/actions";
import { Chip, inputClass } from "@/components/app/ui";
import { buttonClass } from "@/components/ui/Button";
import { expertLabel, expertMessage, fixStepsMessage, type ExpertDef } from "@/lib/admin/model";
import type { IssueView } from "@/lib/admin/service";

type Mode = null | "fix" | "expert";

/** One data problem: what we saw, likely cause, both fixes, actions, a message box and the log. */
export function IssueCard({ issue, experts, showShop = true }: { issue: IssueView; experts: ExpertDef[]; showShop?: boolean }) {
  const [mode, setMode] = useState<Mode>(null);
  const [expertId, setExpertId] = useState(issue.usualExpertId ?? experts[0]?.id ?? "");
  const expert = experts.find((e) => e.id === expertId) ?? experts[0];
  const [price, setPrice] = useState(expert?.price ?? "");
  const [shopNote, setShopNote] = useState("");
  const [staffNote, setStaffNote] = useState("");
  const [edited, setEdited] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  const open = issue.status === "open" || issue.status === "sent" || issue.status === "expert";
  const preset = mode === "expert" && expert ? expertMessage(expert, issue, shopNote, price) : fixStepsMessage(issue, shopNote);
  const message = edited ?? preset;

  const openBox = (m: Mode) => {
    setMode(m);
    setEdited(null);
    setError("");
    if (m === "expert" && expert) setPrice(expert.price);
  };
  const act = (a: Parameters<typeof changeIssueAction>[1]) =>
    start(async () => {
      const r = await changeIssueAction(issue.id, a);
      setError(r.error);
    });
  const send = () =>
    start(async () => {
      const r = await sendIssueAction({
        issueId: issue.id,
        message,
        staffNote,
        ...(mode === "expert" && expert ? { expertId: expert.id, price } : {}),
      });
      setError(r.error);
      if (!r.error) {
        setMode(null);
        setShopNote("");
        setStaffNote("");
        setEdited(null);
      }
    });

  const btn = (primary: boolean) => buttonClass({ variant: primary ? "primary" : "secondary", className: "h-11" });
  const id = (s: string) => `issue-${issue.id}-${s}`;

  return (
    <article className="flex flex-col gap-3 rounded-card border border-line bg-white p-4">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <Chip tone="bad">{issue.kindLabel}</Chip>
        {showShop && (
          <a className="text-muted underline underline-offset-2" href={`/admin/shops/${issue.locationId}`}>
            {issue.shop}
            {issue.orgName !== issue.shop ? ` (${issue.orgName})` : ""}
          </a>
        )}
        <span className={open ? "font-medium text-alert" : "font-medium text-green-dark"}>{issue.statusLabel}</span>
        {issue.heldOut && <Chip tone="warn">Held out of score</Chip>}
        <span className="text-muted">Opened {issue.openedAt}</span>
      </div>
      <h3 className="text-[1.0625rem] font-medium">{issue.problem}</h3>
      <p className="text-[0.9375rem]">
        <span className="text-muted">Likely cause: </span>
        {issue.cause.charAt(0).toUpperCase() + issue.cause.slice(1)}
      </p>
      <div className="grid gap-2 sm:grid-cols-2">
        <div className="rounded-control bg-mist p-3 text-[0.9375rem]">
          <div className="text-xs text-muted">Shop fixes it</div>
          {issue.self}
        </div>
        <div className="rounded-control bg-green-soft p-3 text-[0.9375rem]">
          <div className="text-xs text-green-dark">Expert setup we offer</div>
          {issue.help}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {issue.status === "open" && (
          <button type="button" className={btn(true)} onClick={() => openBox("fix")} disabled={pending}>
            Send fix steps
          </button>
        )}
        {(issue.status === "open" || issue.status === "sent") && experts.length > 0 && (
          <button type="button" className={btn(issue.status === "sent")} onClick={() => openBox("expert")} disabled={pending}>
            Offer expert setup
          </button>
        )}
        {(issue.status === "sent" || issue.status === "expert") && (
          <button type="button" className={btn(issue.status === "expert")} onClick={() => act("fixed")} disabled={pending}>
            Mark fixed
          </button>
        )}
        {open && issue.metricId && (
          <button type="button" className={btn(false)} onClick={() => act(issue.heldOut ? "unhold" : "hold")} disabled={pending}>
            {issue.heldOut ? "Put back in score" : "Hold out of score"}
          </button>
        )}
        {open && (
          <button type="button" className={btn(false)} onClick={() => act("dismissed")} disabled={pending}>
            Not a problem
          </button>
        )}
        {!open && (
          <button type="button" className={btn(false)} onClick={() => act("reopen")} disabled={pending}>
            Reopen
          </button>
        )}
      </div>

      {mode && (
        <div className="flex flex-col gap-3 rounded-control border border-line-strong bg-[#fafbf8] p-3.5">
          <div className="font-medium">{mode === "expert" ? `Offer expert setup to ${issue.shop}` : `Send fix steps to ${issue.shop}`}</div>
          {mode === "expert" && (
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-sm text-muted">Who does the setup</span>
                <select
                  className={inputClass}
                  value={expert?.id ?? ""}
                  onChange={(e) => {
                    setExpertId(e.target.value);
                    setPrice(experts.find((x) => x.id === e.target.value)?.price ?? "");
                    setEdited(null);
                  }}
                >
                  {experts.map((e) => (
                    <option key={e.id} value={e.id}>
                      {expertLabel(e)}
                      {e.id === issue.usualExpertId ? " (usual for this)" : ""}
                    </option>
                  ))}
                </select>
                {expert && (
                  <span className="mt-1 block text-sm text-muted">
                    {expert.covers} · {expert.callLength} call · list price {expert.price || "not set"}
                  </span>
                )}
              </label>
              <label className="block">
                <span className="mb-1 block text-sm text-muted">Price for this shop</span>
                <input className={inputClass} value={price} onChange={(e) => setPrice(e.target.value)} />
              </label>
            </div>
          )}
          <label className="block">
            <span className="mb-1 block text-sm text-muted">Note from us (goes at the top of the message)</span>
            <input className={inputClass} value={shopNote} onChange={(e) => setShopNote(e.target.value)} placeholder="e.g. Great talking with you Tuesday" />
          </label>
          <p className="text-sm text-muted">
            To: the shop&apos;s owner and managers{mode === "expert" && expert?.email ? ` · Copy: ${expertLabel(expert)}` : ""}
          </p>
          <label className="block" htmlFor={id("msg")}>
            <span className="mb-1 block text-sm text-muted">Message (preset, edit before sending)</span>
          </label>
          <textarea
            id={id("msg")}
            rows={9}
            className={`${inputClass} resize-y text-[0.9375rem] leading-relaxed`}
            value={message}
            onChange={(e) => setEdited(e.target.value)}
          />
          <label className="block">
            <span className="mb-1 block text-sm text-muted">Staff note (only admins see this)</span>
            <input className={inputClass} value={staffNote} onChange={(e) => setStaffNote(e.target.value)} placeholder="e.g. Called the owner first, prefers mornings" />
          </label>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={btn(true)} onClick={send} disabled={pending}>
              {pending ? "Sending…" : mode === "expert" && expert ? `Send offer from ${expert.company ? expert.name : "our team"}` : "Send fix steps"}
            </button>
            <button type="button" className={btn(false)} onClick={() => setMode(null)} disabled={pending}>
              Cancel
            </button>
            {edited !== null && (
              <button type="button" className={btn(false)} onClick={() => setEdited(null)}>
                Reset to preset
              </button>
            )}
          </div>
        </div>
      )}
      {error && (
        <p role="alert" className="text-sm text-alert">
          {error}
        </p>
      )}
      {issue.log.length > 0 && (
        <ul className="flex flex-col gap-1.5 text-sm">
          {issue.log.map((l, i) => (
            <li key={i} className="border-t border-line pt-1.5">
              <strong className="font-medium">{l.what}</strong> · {l.who} · {l.at}
              {l.note && <div className="text-muted">Note: {l.note}</div>}
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}
