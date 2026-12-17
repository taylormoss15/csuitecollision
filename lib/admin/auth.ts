/**
 * Who can open /admin: people in staff_member, plus anyone whose email is in
 * STAFF_EMAILS (comma-separated; this is how the first admins get in). Shop
 * users never see admin pages: they get a 404, not a "no access" page.
 */
import "server-only";
import { notFound, redirect } from "next/navigation";
import { currentPerson, type Person } from "@/lib/auth";
import { getDb, type Db } from "@/lib/db";

export function staffEmails(): Set<string> {
  return new Set(
    (process.env.STAFF_EMAILS ?? "")
      .split(",")
      .map((x) => x.trim().toLowerCase())
      .filter(Boolean),
  );
}

export async function isStaff(db: Db, p: Person): Promise<boolean> {
  if (staffEmails().has(p.email.toLowerCase())) return true;
  const rows = await db.query("select 1 from staff_member where person_id = $1", [p.id]);
  return rows.length > 0;
}

export interface StaffCtx {
  db: Db;
  person: Person;
}

/** For admin pages and server actions. */
export async function requireStaff(): Promise<StaffCtx> {
  const person = await currentPerson();
  if (!person) redirect("/signin?next=/admin");
  const db = await getDb();
  if (!(await isStaff(db, person))) notFound();
  return { db, person };
}
