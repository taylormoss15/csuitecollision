import "server-only";
import { redirect } from "next/navigation";
import { getDb, type Db } from "@/lib/db";
import { currentPerson } from "@/lib/auth";
import { getCtx, type Ctx } from "./service";

/** For wizard pages and actions: the owner's context, or a redirect to the start. */
export async function requireCtx(): Promise<{ db: Db; ctx: Ctx }> {
  const person = await currentPerson();
  if (!person) redirect("/onboarding/business");
  const db = await getDb();
  const ctx = await getCtx(db, person);
  if (!ctx) redirect("/welcome");
  return { db, ctx };
}

export async function optionalCtx(): Promise<{ db: Db; ctx: Ctx | null }> {
  const db = await getDb();
  const person = await currentPerson();
  return { db, ctx: person ? await getCtx(db, person) : null };
}
