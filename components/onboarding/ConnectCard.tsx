"use client";
import { useActionState, useRef, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { completeConnection, devSimulate, pickProviderAt, sendConnectRequestAction, type FormState } from "@/app/onboarding/actions";
import { findCategory, findProvider } from "@/lib/onboarding/providers";
import { Button } from "@/components/ui/Button";
import { Card, Chip, H2, Field, inputClass } from "@/components/app/ui";
import { cn } from "@/lib/cn";

export interface ConnView {
  category: string;
  provider: string;
  status: "connected" | "waiting" | "needs_reconnect" | "uploaded" | "manual" | "off";
  lastSyncAt: string | null;
  syncing: boolean;
}

const ago = (iso: string) => {
  const m = Math.round((Date.now() - Date.parse(iso)) / 60000);
  return m < 1 ? "just now" : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} hrs ago` : `${Math.round(m / 1440)} days ago`;
};

export function ConnectCard({
  categoryId,
  conns,
  startHere,
  devTools,
  locationId,
  canDelegate,
}: {
  categoryId: string;
  conns: ConnView[];
  startHere?: boolean;
  devTools: boolean;
  locationId: string;
  canDelegate: boolean;
}) {
  const cat = findCategory(categoryId)!;
  const router = useRouter();
  const pathname = usePathname();
  const [pending, start] = useTransition();
  const [dialog, setDialog] = useState<null | { kind: "approve" | "file" | "send"; provider?: string }>(null);
  const dlg = useRef<HTMLDialogElement>(null);
  const open = (d: NonNullable<typeof dialog>) => {
    setDialog(d);
    requestAnimationFrame(() => dlg.current?.showModal());
  };
  const close = () => dlg.current?.close();

  const pick = (pid: string) =>
    start(async () => {
      const r = await pickProviderAt(locationId, categoryId, pid);
      if ("error" in r) return;
      if (r.next === "oauth") router.push(`${r.url}&location=${locationId}&back=${encodeURIComponent(pathname)}`);
      else if (r.next === "dialog") open({ kind: r.method, provider: pid });
      else router.refresh();
    });

  const on = (pid: string) => conns.some((c) => c.provider === pid);

  return (
    <Card className={cn(pending && "opacity-70")}>
      <div className="flex flex-wrap items-center gap-2">
        <H2>{cat.name}</H2>
        {startHere ? (
          <Chip tone="warn">Start here: takes longest</Chip>
        ) : cat.required ? (
          <Chip tone="neutral">Needed for your full score</Chip>
        ) : null}
      </div>
      <p className="mt-1 text-muted">
        {cat.question}
        {cat.multi && !/all that apply/i.test(cat.question) ? " Pick all that apply." : ""}
      </p>
      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label={cat.question}>
        {cat.providers.map((p) => (
          <button
            key={p.id}
            type="button"
            aria-pressed={on(p.id)}
            disabled={pending}
            onClick={() => pick(p.id)}
            className={cn(
              "rounded-control border px-3 py-2 text-left text-sm transition-colors",
              on(p.id) ? "border-ink bg-ink text-white" : "border-line-strong bg-white hover:border-ink",
            )}
          >
            {on(p.id) && cat.multi ? "✓ " : ""}
            {p.name}
          </button>
        ))}
      </div>

      <div className="mt-3 space-y-2">
        {conns.length === 0 && (
          <div className="rounded-control bg-mist p-3 text-sm">
            <Chip tone="wait">Not set up</Chip>
            {canDelegate && (
              <button type="button" className="ml-3 underline underline-offset-2" onClick={() => open({ kind: "send" })}>
                Send to someone else to connect
              </button>
            )}
          </div>
        )}
        {conns.map((c) => (
          <StatusRow
            key={c.provider}
            c={c}
            devTools={devTools}
            onReconnect={() => pick(c.provider)}
            onSend={canDelegate ? () => open({ kind: "send" }) : undefined}
            onSimulate={(k) =>
              start(async () => {
                await devSimulate(k, c.category, c.provider);
                router.refresh();
              })
            }
          />
        ))}
      </div>

      <dialog ref={dlg} className="m-auto w-[min(92vw,520px)] rounded-card p-0 backdrop:bg-ink/40" onClose={() => setDialog(null)}>
        {dialog?.kind === "approve" && dialog.provider && (
          <ApproveDialog providerId={dialog.provider} categoryId={categoryId} locationId={locationId} onClose={close} />
        )}
        {dialog?.kind === "file" && dialog.provider && (
          <FileDialog providerId={dialog.provider} categoryId={categoryId} locationId={locationId} onClose={close} />
        )}
        {dialog?.kind === "send" && <SendDialog categoryId={categoryId} onClose={close} />}
      </dialog>
    </Card>
  );
}

function StatusRow({
  c,
  devTools,
  onReconnect,
  onSend,
  onSimulate,
}: {
  c: ConnView;
  devTools: boolean;
  onReconnect: () => void;
  onSend?: () => void;
  onSimulate: (k: "approved" | "expired") => void;
}) {
  const p = findProvider(c.provider)!;
  const ours = p.connect === "ours";
  const label =
    c.status === "connected" ? (ours ? "On" : "Connected") :
    c.status === "waiting" ? "Waiting for approval" :
    c.status === "needs_reconnect" ? "Needs reconnecting" :
    c.status === "uploaded" ? "File received" :
    c.status === "manual" ? "We'll set this up with you" : "Off";
  const tone = c.status === "connected" || c.status === "uploaded" ? "ok" : c.status === "needs_reconnect" ? "bad" : c.status === "manual" ? "warn" : "wait";
  const note =
    ours ? "Nothing to connect." :
    c.status === "connected" || c.status === "uploaded" ? (c.syncing ? "First sync running now." : c.lastSyncAt ? `Last synced ${ago(c.lastSyncAt)}.` : "") :
    c.status === "waiting" ? "We'll email you as soon as data arrives." :
    c.status === "needs_reconnect" ? "The sign-in expired or was revoked. Scores that use it are frozen (your level won't drop because of this)." :
    c.status === "manual" ? "We've asked our team to book your onboarding call." : "";
  return (
    <div className={cn("rounded-control p-3 text-sm", c.status === "needs_reconnect" ? "border border-alert/40 bg-[#fbe9e3]" : "bg-mist")}>
      <Chip tone={tone}>
        {label} · {p.name}
      </Chip>
      {note && <div className="mt-1.5">{note}</div>}
      <div className="mt-2 flex flex-wrap gap-2">
        {c.status === "needs_reconnect" && (
          <>
            <Button onClick={onReconnect}>Reconnect {p.name}</Button>
            {onSend && (
              <Button variant="ghost" onClick={onSend}>
                Send to my bookkeeper
              </Button>
            )}
          </>
        )}
        {devTools && c.status === "waiting" && (
          <Button variant="secondary" onClick={() => onSimulate("approved")}>
            Dev: approval comes through
          </Button>
        )}
        {devTools && c.status === "connected" && p.connect === "oauth" && (
          <Button variant="ghost" onClick={() => onSimulate("expired")}>
            Dev: sign-in expires
          </Button>
        )}
      </div>
    </div>
  );
}

function DialogFrame({ title, children, footer }: { title: string; children: React.ReactNode; footer: React.ReactNode }) {
  return (
    <div>
      <div className="border-b border-line px-5 py-4 text-lg font-medium">{title}</div>
      <div className="space-y-3 px-5 py-4">{children}</div>
      <div className="flex justify-end gap-2 border-t border-line px-5 py-3">{footer}</div>
    </div>
  );
}

function ApproveDialog({ providerId, categoryId, locationId, onClose }: { providerId: string; categoryId: string; locationId: string; onClose: () => void }) {
  const p = findProvider(providerId)!;
  const router = useRouter();
  return (
    <form
      action={async (f) => {
        await completeConnection(f);
        onClose();
        router.refresh();
      }}
    >
      <input type="hidden" name="category" value={categoryId} />
      <input type="hidden" name="provider" value={providerId} />
      <input type="hidden" name="locationId" value={locationId} />
      <input type="hidden" name="how" value="approve" />
      <DialogFrame
        title={`Approve C Suite in ${p.name}`}
        footer={
          <>
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit">I&apos;ve sent the approval</Button>
          </>
        }
      >
        <p>
          {p.name} connects from inside its own software.{p.note ? ` ${p.note}.` : ""}
        </p>
        <ol className="list-decimal space-y-1 pl-5">
          <li>Open {p.name} and sign in as an admin.</li>
          <li>Find the app or partner list and search &ldquo;C Suite Collision&rdquo;.</li>
          <li>Click Approve. Data starts flowing within a day.</li>
        </ol>
        <p className="text-sm text-muted">We show &ldquo;Waiting for approval&rdquo; until data arrives, and email you when it does.</p>
      </DialogFrame>
    </form>
  );
}

function FileDialog({ providerId, categoryId, locationId, onClose }: { providerId: string; categoryId: string; locationId: string; onClose: () => void }) {
  const p = findProvider(providerId)!;
  const router = useRouter();
  return (
    <form
      action={async (f) => {
        await completeConnection(f);
        onClose();
        router.refresh();
      }}
    >
      <input type="hidden" name="category" value={categoryId} />
      <input type="hidden" name="provider" value={providerId} />
      <input type="hidden" name="locationId" value={locationId} />
      <input type="hidden" name="how" value="file" />
      <DialogFrame
        title={p.name}
        footer={
          <>
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit">Upload</Button>
          </>
        }
      >
        <Field label="Export file" hint={p.note ?? "Or install the desktop helper to send it every night."}>
          <input type="file" name="file" className="block text-sm" />
        </Field>
        <p className="text-sm text-muted">For now we record the file and use sample data. File parsing and storage come with the real connector.</p>
      </DialogFrame>
    </form>
  );
}

function SendDialog({ categoryId, onClose }: { categoryId: string; onClose: () => void }) {
  const [state, action, pending] = useActionState<FormState, FormData>(sendConnectRequestAction, undefined);
  return (
    <form action={action}>
      <input type="hidden" name="category" value={categoryId} />
      <DialogFrame
        title="Send this to someone else"
        footer={
          <>
            <Button variant="secondary" onClick={onClose}>
              Close
            </Button>
            {!state?.ok && (
              <Button type="submit" disabled={pending}>
                Send link
              </Button>
            )}
          </>
        }
      >
        <Field label="Their email" error={state?.errors?.email} hint="They get a link to connect just this system. They won't see your scores.">
          <input name="email" type="email" className={inputClass} placeholder="bookkeeper@example.com" required />
        </Field>
        {state?.message && <p className="text-green-dark">{state.message}</p>}
      </DialogFrame>
    </form>
  );
}
