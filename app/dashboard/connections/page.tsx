import Link from "next/link";
import { Card, Chip, H2, PageTitle } from "@/components/app/ui";
import { buttonClass } from "@/components/ui/Button";
import { requireMember } from "@/lib/dashboard/context";
import { listConnections } from "@/lib/onboarding/service";
import { findCategory, findProvider } from "@/lib/onboarding/providers";
import { fmtDay } from "@/components/dashboard-app/parts";

export const metadata = { title: "Connections" };

const STATUS = {
  connected: { text: "Connected", tone: "ok" },
  uploaded: { text: "Uploaded", tone: "ok" },
  waiting: { text: "Waiting on approval", tone: "wait" },
  needs_reconnect: { text: "Needs reconnecting", tone: "warn" },
  manual: { text: "Logged by hand", tone: "neutral" },
  off: { text: "Off", tone: "wait" },
} as const;

/** Data sources for this location, with status and last sync. Changes happen in the connect screens. */
export default async function Connections() {
  const { db, m } = await requireMember("connections");
  const conns = await listConnections(db, m.locationId);
  return (
    <div className="space-y-6">
      <PageTitle title="Connections" lede="The more you connect, the more of the score we can measure. Paid plans sync every 15 minutes; the free scorecard syncs hourly." />
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <H2>Data sources at {m.locationName}</H2>
          <Link href="/onboarding/connect" className={buttonClass({ variant: "primary" })}>
            Add or fix a connection
          </Link>
        </div>
        <ul className="mt-2 divide-y divide-line">
          {conns.map((c) => {
            const s = STATUS[c.status];
            return (
              <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <span>
                  <b className="font-medium">{findProvider(c.provider)?.name ?? c.provider}</b>
                  <span className="block text-sm text-muted">
                    {findCategory(c.category)?.name ?? c.category}
                    {c.last_sync_at && ` · last synced ${fmtDay(c.last_sync_at)}`}
                  </span>
                </span>
                <Chip tone={s.tone}>{s.text}</Chip>
              </li>
            );
          })}
          {!conns.length && <li className="py-3 text-muted">Nothing connected yet.</li>}
        </ul>
      </Card>
      <section className="grid gap-4 md:grid-cols-2">
        <Card>
          <H2>Morning email</H2>
          <p className="mt-1 text-sm">Sent at 7:00 AM to the owner and manager: production to date, the top leak and the 30-day pulse.</p>
        </Card>
        <Card>
          <H2>Shop TV</H2>
          <p className="mt-1 text-sm">A read-only scoreboard link for the shop-floor TV: score, targets, production pace and wins.</p>
          {m.caps.has("plan_edit") && (
            <Link href="/dashboard/tv" className="mt-2 inline-block text-sm underline underline-offset-2">
              Get the TV link
            </Link>
          )}
        </Card>
      </section>
    </div>
  );
}
