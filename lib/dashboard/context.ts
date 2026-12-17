/**
 * The signed-in person's dashboard context: which organization and location
 * they're looking at, their role, and what that role (plus any extras the owner
 * switched on) lets them see. Server only.
 */
import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDb, type Db } from "@/lib/db";
import { currentPerson, type Person } from "@/lib/auth";
import { capsOf, type Cap, type MemberRole, isRole } from "@/lib/access";
import { getSubscription, hasPaidAccess, type SubscriptionRow } from "@/lib/billing";

export const LOCATION_COOKIE = "cs_loc";

export interface Member {
  person: Person;
  membershipId: string;
  role: MemberRole;
  grants: string[];
  caps: Set<Cap>;
  orgId: string;
  orgName: string;
  orgKind: "shop" | "mso" | "partner";
  emailDomain: string | null;
  /** The location on screen. */
  locationId: string;
  locationName: string;
  /** Locations this person may switch between (one, unless they have all_locations). */
  locations: { id: string; name: string }[];
  paid: boolean;
  subscription: SubscriptionRow | null;
}

export const can = (m: Pick<Member, "caps">, cap: Cap) => m.caps.has(cap);

/** Loads the member context, or null when the person has no active membership. */
export async function loadMember(db: Db, person: Person): Promise<Member | null> {
  const rows = await db.query<{
    id: string; role: string; grants: string[] | null; org_id: string; org_name: string; org_kind: Member["orgKind"]; location_id: string | null;
  }>(
    `select m.id, m.role, m.grants, m.org_id, o.name as org_name, o.kind as org_kind, m.location_id
       from membership m join organization o on o.id = m.org_id
      where m.person_id = $1 and m.ended_at is null
      order by (m.role = 'owner') desc, (m.location_id is null) desc, m.created_at limit 1`,
    [person.id],
  );
  const r = rows[0];
  if (!r) return null;
  const role: MemberRole = isRole(r.role) ? r.role : "partner_viewer";
  const grants = r.grants ?? [];
  const caps = capsOf(role, grants);
  const all = await db.query<{ id: string; name: string; email_domain: string | null }>(
    "select id, name, email_domain from location where org_id = $1 order by created_at",
    [r.org_id],
  );
  const orgWide = r.location_id === null && (role === "owner" || caps.has("all_locations"));
  const locations = orgWide || caps.has("all_locations") ? all : all.filter((l) => l.id === r.location_id);
  if (!locations.length) return null;
  const wanted = (await cookies()).get(LOCATION_COOKIE)?.value;
  const here = locations.find((l) => l.id === wanted) ?? locations[0];
  const subscription = await getSubscription(db, r.org_id);
  return {
    person,
    membershipId: r.id,
    role,
    grants,
    caps,
    orgId: r.org_id,
    orgName: r.org_name,
    orgKind: r.org_kind,
    emailDomain: here.email_domain,
    locationId: here.id,
    locationName: here.name,
    locations: locations.map(({ id, name }) => ({ id, name })),
    paid: hasPaidAccess(subscription),
    subscription,
  };
}

/** For dashboard pages: the member, or a redirect to sign in / finish onboarding. */
export async function requireMember(need?: Cap): Promise<{ db: Db; m: Member }> {
  const person = await currentPerson();
  if (!person) redirect("/signin?next=/dashboard");
  const db = await getDb();
  const m = await loadMember(db, person);
  if (!m) redirect("/welcome");
  if (m.role === "owner") {
    const ob = await db.query<{ completed_at: string | null }>("select completed_at::text from onboarding where org_id = $1", [m.orgId]);
    if (ob[0] && !ob[0].completed_at) redirect("/onboarding");
  }
  if (need && !m.caps.has(need)) redirect("/dashboard");
  return { db, m };
}
