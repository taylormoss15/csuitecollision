import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { timingSafeEqual } from "@/lib/crypto";
import { sendDueReminders } from "@/lib/billing";
import { getCtx, refreshProgress } from "@/lib/onboarding/service";

/**
 * Scheduled work. Call every 5 minutes with `Authorization: Bearer $CRON_SECRET`
 * (a Cloudflare Cron Trigger or any scheduler). It:
 *  - finishes due data syncs, scores shops that are ready and emails "your score is ready"
 *  - sends the free-month reminder 3 business days before the first charge
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const got = req.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
  if (!secret || !timingSafeEqual(got, secret)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const db = await getDb();
  const owners = await db.query<{ id: string; name: string | null; email: string }>(
    `select distinct p.id, p.name, p.email from onboarding ob
       join membership m on m.org_id = ob.org_id and m.role = 'owner' and m.ended_at is null
       join person p on p.id = m.person_id
      where exists (select 1 from sync_run r join connection c on c.id = r.connection_id where c.location_id = ob.location_id and r.finished_at is null)
         or (ob.data->>'scoreEmailSent') is null`,
  );
  let scored = 0;
  for (const o of owners) {
    const ctx = await getCtx(db, o);
    if (!ctx) continue;
    const r = await refreshProgress(db, ctx);
    if (r.ready) scored++;
  }
  const reminders = await sendDueReminders(db);
  return NextResponse.json({ ok: true, checked: owners.length, scored, reminders });
}
