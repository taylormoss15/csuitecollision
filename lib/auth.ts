/**
 * Passwordless sign-in. A person gets a one-time link by email (sign-in, team
 * invite, or "connect this one system"); opening it creates a session cookie.
 * Only SHA-256 hashes of links and session tokens are stored.
 */
import "server-only";
import { cookies } from "next/headers";
import { getDb, type Db } from "./db";
import { randomToken, sha256 } from "./crypto";
import { appEnv } from "./app-env";
import { logActivity } from "./activity";

export const SESSION_COOKIE = "cs_session";
const SESSION_DAYS = 30;
export const LINK_TTL = { login: 30 * 60, invite: 7 * 24 * 3600, connect: 7 * 24 * 3600 } as const;

export interface Person {
  id: string;
  name: string | null;
  email: string;
}

export interface Membership {
  org_id: string;
  org_name: string;
  org_kind: "shop" | "mso" | "partner";
  location_id: string | null;
  role: string;
}

export async function createSession(db: Db, personId: string) {
  const token = randomToken();
  await db.query(
    `insert into session (person_id, token_hash, expires_at) values ($1, $2, now() + ($3 || ' days')::interval)`,
    [personId, await sha256(token), String(SESSION_DAYS)],
  );
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: appEnv.baseUrl().startsWith("https://"),
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 3600,
  });
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) {
    const db = await getDb();
    await db.query("update session set revoked_at = now() where token_hash = $1", [await sha256(token)]);
  }
  jar.delete(SESSION_COOKIE);
}

/** The signed-in person, or null. */
export async function currentPerson(): Promise<Person | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const db = await getDb();
  const rows = await db.query<Person>(
    `select p.id, p.name, p.email from session s join person p on p.id = s.person_id
      where s.token_hash = $1 and s.revoked_at is null and s.expires_at > now()`,
    [await sha256(token)],
  );
  return rows[0] ?? null;
}

export async function membershipsOf(db: Db, personId: string): Promise<Membership[]> {
  return db.query<Membership>(
    `select m.org_id, o.name as org_name, o.kind as org_kind, m.location_id, m.role
       from membership m join organization o on o.id = m.org_id
      where m.person_id = $1 and m.ended_at is null
      order by (m.role = 'owner') desc, m.created_at`,
    [personId],
  );
}

/** Creates a one-time link token and returns the full URL to email. */
export async function createLinkToken(
  db: Db,
  opts: {
    personId: string;
    purpose: keyof typeof LINK_TTL;
    inviteId?: string | null;
    locationId?: string | null;
    category?: string | null;
    next?: string;
  },
): Promise<string> {
  const token = randomToken();
  await db.query(
    `insert into auth_token (person_id, purpose, token_hash, invite_id, location_id, connection_category, expires_at)
     values ($1, $2, $3, $4, $5, $6, now() + ($7 || ' seconds')::interval)`,
    [
      opts.personId,
      opts.purpose,
      await sha256(token),
      opts.inviteId ?? null,
      opts.locationId ?? null,
      opts.category ?? null,
      String(LINK_TTL[opts.purpose]),
    ],
  );
  const url = new URL("/auth/verify", appEnv.baseUrl());
  url.searchParams.set("token", token);
  if (opts.next) url.searchParams.set("next", opts.next);
  return url.toString();
}

export interface UsedLink {
  person_id: string;
  purpose: keyof typeof LINK_TTL;
  invite_id: string | null;
  location_id: string | null;
  connection_category: string | null;
}

/** Marks a link used and returns what it was for, or null if invalid, expired or already used. */
export async function consumeLinkToken(db: Db, token: string): Promise<UsedLink | null> {
  const rows = await db.query<UsedLink>(
    `update auth_token set used_at = now()
      where token_hash = $1 and used_at is null and expires_at > now()
      returning person_id, purpose, invite_id, location_id, connection_category`,
    [await sha256(token)],
  );
  const link = rows[0] ?? null;
  if (link?.invite_id) {
    await db.query("update invite set accepted_at = coalesce(accepted_at, now()) where id = $1", [link.invite_id]);
  }
  if (link) {
    const m = await membershipsOf(db, link.person_id);
    await logActivity(db, {
      orgId: m[0]?.org_id ?? null,
      locationId: link.location_id ?? m[0]?.location_id ?? null,
      personId: link.person_id,
      channel: "web",
      kind: link.purpose === "invite" ? "invite_accepted" : "login",
      ref: link.purpose,
    });
  }
  return link;
}
