/**
 * Reads and writes for shop events on the weekly chart (location_event).
 * Every add and remove is logged to activity_event. Removing only hides the
 * row (removed_at), so the history of what was logged stays.
 */
import "server-only";
import type { Db } from "./db";
import { logActivity } from "./activity";
import { EVENT_KINDS, type ShopEvent } from "./events";
import type { Ctx } from "./onboarding/service";

export async function listEvents(db: Db, locationId: string): Promise<ShopEvent[]> {
  return db.query<ShopEvent>(
    `select id::text, to_char(occurred_on, 'YYYY-MM-DD') as "on", kind, note
       from location_event where location_id = $1 and removed_at is null order by occurred_on`,
    [locationId],
  );
}

export function validateEvent(i: { on: string; kind: string; note: string }) {
  const errors: Record<string, string> = {};
  if (!/^\d{4}-\d{2}-\d{2}$/.test(i.on) || Number.isNaN(Date.parse(i.on))) errors.on = "Pick the date it happened.";
  else if (Date.parse(i.on) > Date.now() + 86_400_000) errors.on = "Pick a date that has already happened.";
  if (!EVENT_KINDS.some((k) => k.id === i.kind)) errors.kind = "Pick what happened.";
  if (i.kind === "other" && !i.note.trim()) errors.note = "Say what happened in a few words.";
  return errors;
}

export async function addEvent(db: Db, ctx: Ctx, i: { on: string; kind: string; note: string }) {
  const [row] = await db.query<{ id: string }>(
    `insert into location_event (location_id, occurred_on, kind, note, created_by) values ($1, $2, $3, $4, $5) returning id::text`,
    [ctx.locationId, i.on, i.kind, i.note.trim() || null, ctx.person.id],
  );
  await logActivity(db, {
    orgId: ctx.orgId, locationId: ctx.locationId, personId: ctx.person.id, channel: "web",
    kind: "shop_event_added", ref: row.id, meta: { on: i.on, kind: i.kind, note: i.note.trim() || null },
  });
}

export async function removeEvent(db: Db, ctx: Ctx, id: string) {
  if (!/^\d+$/.test(id)) return;
  const rows = await db.query(
    `update location_event set removed_at = now() where id = $1 and location_id = $2 and removed_at is null returning id`,
    [id, ctx.locationId],
  );
  if (rows.length) await logActivity(db, { orgId: ctx.orgId, locationId: ctx.locationId, personId: ctx.person.id, channel: "web", kind: "shop_event_removed", ref: id });
}
