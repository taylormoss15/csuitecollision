/**
 * Append-only activity log (PLATFORM.md "Activity log"). Every email, sign-in,
 * connection change, billing event and wizard choice goes through here.
 * Never update or delete rows; the only exception is delivery webhooks setting
 * status on the email's own row, keyed by provider message id.
 */
import "server-only";
import { json, type Db } from "./db";

export type Channel = "email" | "sms" | "web" | "tv" | "system";

export interface ActivityInput {
  orgId?: string | null;
  locationId?: string | null;
  personId?: string | null;
  channel: Channel;
  kind: string;
  ref?: string | null;
  meta?: Record<string, unknown>;
  providerMessageId?: string | null;
}

export async function logActivity(db: Db, e: ActivityInput) {
  const rows = await db.query<{ id: string }>(
    `insert into activity_event (org_id, location_id, person_id, channel, kind, ref, meta, provider_message_id)
     values ($1, $2, $3, $4, $5, $6, $7::text::jsonb, $8) returning id::text`,
    [e.orgId ?? null, e.locationId ?? null, e.personId ?? null, e.channel, e.kind, e.ref ?? null, json(e.meta ?? {}), e.providerMessageId ?? null],
  );
  return rows[0].id;
}

export interface ActivityRow {
  id: string;
  at: string;
  channel: Channel;
  kind: string;
  ref: string | null;
  meta: Record<string, unknown>;
  person_name: string | null;
  person_email: string | null;
  org_name: string | null;
}

export async function recentActivity(db: Db, opts: { orgId?: string; limit?: number; channel?: Channel } = {}) {
  return db.query<ActivityRow>(
    `select a.id::text, a.at::text, a.channel, a.kind, a.ref, a.meta, p.name as person_name, p.email as person_email, o.name as org_name
       from activity_event a
       left join person p on p.id = a.person_id
       left join organization o on o.id = a.org_id
      where ($1::uuid is null or a.org_id = $1) and ($2::text is null or a.channel = $2)
      order by a.id desc limit $3`,
    [opts.orgId ?? null, opts.channel ?? null, opts.limit ?? 100],
  );
}
