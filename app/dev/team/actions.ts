"use server";
import { redirect } from "next/navigation";
import { appEnv } from "@/lib/app-env";
import { getDb } from "@/lib/db";
import { createSession, currentPerson } from "@/lib/auth";
import { loadMember } from "@/lib/dashboard/context";
import { finishSampleSetup, seedSampleTeam } from "@/lib/dashboard/dev-seed";

/** Dev only: add one sample person per role to the signed-in owner's organization. */
export async function addSampleTeam() {
  if (!appEnv.devTools()) return;
  const person = await currentPerson();
  if (!person) redirect("/signin");
  const db = await getDb();
  const m = await loadMember(db, person);
  if (!m || m.role !== "owner") return;
  await seedSampleTeam(db, m.orgId, m.locationId, person.id);
  redirect("/dev/team");
}

/** Dev only: sign in as someone in the same organization to see their screen. */
export async function viewAs(form: FormData) {
  if (!appEnv.devTools()) return;
  const person = await currentPerson();
  if (!person) redirect("/signin");
  const db = await getDb();
  const me = await loadMember(db, person);
  const target = String(form.get("person") ?? "");
  const ok = me && (await db.query("select 1 from membership where person_id = $1 and org_id = $2 and ended_at is null", [target, me.orgId])).length;
  if (!ok) return;
  await createSession(db, target);
  redirect("/dashboard");
}

/** Dev only: finish onboarding with stand-in data, then add the sample team. */
export async function finishSetup() {
  if (!appEnv.devTools()) return;
  const person = await currentPerson();
  if (!person) redirect("/signin");
  const db = await getDb();
  await finishSampleSetup(db, person);
  const m = await loadMember(db, person);
  if (m?.role === "owner") await seedSampleTeam(db, m.orgId, m.locationId, person.id);
  redirect("/dashboard");
}
