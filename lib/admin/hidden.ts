/** Action items staff hid for one shop in the admin review queue (rec_review). */
import "server-only";
import type { Db } from "@/lib/db";

export async function hiddenMetrics(db: Db, locationId: string): Promise<Set<string>> {
  const rows = await db.query<{ metric_id: string }>("select metric_id from rec_review where location_id = $1 and decision = 'hide'", [locationId]);
  return new Set(rows.map((r) => r.metric_id));
}
