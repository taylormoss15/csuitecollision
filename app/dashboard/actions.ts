"use server";
/**
 * Dashboard server actions. Each one loads the member (session + role), checks
 * what they're allowed to do, writes through lib/dashboard/service (which logs
 * to activity_event) and revalidates.
 */
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { requireMember, LOCATION_COOKIE } from "@/lib/dashboard/context";
import * as svc from "@/lib/dashboard/service";

export async function switchLocation(form: FormData) {
  const { m } = await requireMember();
  const id = String(form.get("location") ?? "");
  if (!m.locations.some((l) => l.id === id)) return;
  (await cookies()).set(LOCATION_COOKIE, id, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 365 * 24 * 3600 });
  revalidatePath("/dashboard", "layout");
}

export async function toggleStep(form: FormData) {
  const { db, m } = await requireMember();
  await svc.setStepDone(db, m, String(form.get("item") ?? ""), form.get("done") === "1");
  revalidatePath("/dashboard", "layout");
}

export async function addTargetAction(form: FormData) {
  const { db, m } = await requireMember("plan_edit");
  if (!m.paid) return;
  await svc.addTarget(db, m, String(form.get("metric") ?? ""));
  revalidatePath("/dashboard", "layout");
}

export async function requestHelpAction(form: FormData) {
  const { db, m } = await requireMember("plan_edit");
  await svc.requestHelp(db, m, String(form.get("help") ?? ""));
  revalidatePath("/dashboard/plan");
}

export async function saveAccess(form: FormData) {
  const { db, m } = await requireMember("team_manage");
  await svc.setGrants(db, m, String(form.get("membership") ?? ""), form.getAll("grant").map(String));
  revalidatePath("/dashboard/team");
}
