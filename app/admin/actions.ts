"use server";
/**
 * Admin console server actions. Each one checks staff access first, writes
 * through lib/admin/service (which logs to activity_event), and refreshes the
 * admin pages.
 */
import { revalidatePath } from "next/cache";
import { requireStaff } from "@/lib/admin/auth";
import * as svc from "@/lib/admin/service";
import { setPilotTerms } from "@/lib/billing";
import type { ExpertDef, RulesData, ScoringDraft } from "@/lib/admin/model";

type Result = { error: string };
const done = (error = ""): Result => {
  revalidatePath("/admin", "layout");
  return { error };
};

export async function decideRecAction(form: FormData) {
  const { db, person } = await requireStaff();
  const decision = String(form.get("decision"));
  if (decision !== "ok" && decision !== "hide" && decision !== "clear") return;
  await svc.decideRec(db, person, String(form.get("location")), String(form.get("metric")), decision, String(form.get("note") ?? ""));
  revalidatePath("/admin", "layout");
}

export async function runChecksAction() {
  const { db, person } = await requireStaff();
  await svc.runDataChecks(db, person);
  revalidatePath("/admin", "layout");
}

export async function sendIssueAction(input: svc.SendInput): Promise<Result> {
  const { db, person } = await requireStaff();
  return done(await svc.sendIssueMessage(db, person, input));
}

export async function changeIssueAction(issueId: string, action: "fixed" | "dismissed" | "reopen" | "hold" | "unhold"): Promise<Result> {
  const { db, person } = await requireStaff();
  await svc.changeIssue(db, person, issueId, action);
  return done();
}

export async function saveScoringDraftAction(draft: ScoringDraft): Promise<Result> {
  const { db, person } = await requireStaff();
  await svc.saveDraft(db, person, "scoring", draft);
  return done();
}

export async function publishScoringAction(draft: ScoringDraft, note: string): Promise<Result> {
  const { db, person } = await requireStaff();
  return done(await svc.publishScoring(db, person, draft, note));
}

export async function discardScoringDraftAction(): Promise<Result> {
  const { db, person } = await requireStaff();
  await svc.discardDraft(db, person, "scoring");
  return done();
}

export async function saveRulesDraftAction(draft: RulesData): Promise<Result> {
  const { db, person } = await requireStaff();
  await svc.saveDraft(db, person, "rules", draft);
  return done();
}

export async function publishRulesAction(draft: RulesData, note: string): Promise<Result> {
  const { db, person } = await requireStaff();
  return done(await svc.publishRules(db, person, draft, note));
}

export async function discardRulesDraftAction(): Promise<Result> {
  const { db, person } = await requireStaff();
  await svc.discardDraft(db, person, "rules");
  return done();
}

export async function saveExpertAction(e: Omit<ExpertDef, "id"> & { id?: string }): Promise<Result> {
  const { db, person } = await requireStaff();
  return done(await svc.saveExpert(db, person, e));
}

export async function removeExpertAction(id: string): Promise<Result> {
  const { db, person } = await requireStaff();
  await svc.removeExpert(db, person, id);
  return done();
}

export async function saveRangeAction(r: svc.RangeDef): Promise<Result> {
  const { db, person } = await requireStaff();
  return done(await svc.saveRange(db, person, r));
}

export async function removeRangeAction(metricId: string): Promise<Result> {
  const { db, person } = await requireStaff();
  await svc.removeRange(db, person, metricId);
  return done();
}

export async function addStaffAction(_: unknown, form: FormData): Promise<Result> {
  const { db, person } = await requireStaff();
  return done(await svc.addStaff(db, person, String(form.get("email") ?? ""), String(form.get("name") ?? "")));
}

export async function removeStaffAction(form: FormData) {
  const { db, person } = await requireStaff();
  await svc.removeStaff(db, person, String(form.get("person")));
  revalidatePath("/admin", "layout");
}

export async function setPilotAction(form: FormData) {
  const { db, person } = await requireStaff();
  await setPilotTerms(db, String(form.get("org")), person.id, {
    pilot: form.get("pilot") === "on",
    freeMonths: Number(form.get("freeMonths")),
  });
  revalidatePath("/admin", "layout");
}
