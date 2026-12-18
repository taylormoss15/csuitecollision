"use server";
import { hiddenMetrics } from "@/lib/admin/hidden";
/**
 * Server actions for the onboarding wizard. Each one checks the session,
 * writes through lib/onboarding/service (which logs to activity_event), and
 * revalidates the page.
 */
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getDb } from "@/lib/db";
import { createLinkToken, createSession } from "@/lib/auth";
import { sendEmail } from "@/lib/email";
import { appEnv } from "@/lib/app-env";
import { requireCtx } from "@/lib/onboarding/session";
import * as svc from "@/lib/onboarding/service";
import { findCategory, findProvider } from "@/lib/onboarding/providers";
import { isStep, nextStep, type StepId } from "@/lib/onboarding/steps";
import { cancelSubscription, createCheckout, getSubscription, hasPaidAccess, startStubTrial } from "@/lib/billing";
import { planById, type PlanId } from "@/lib/billing/plans";
import { MAX_TARGETS, DATA_ISSUES } from "@/lib/onboarding/plan-catalog";
import { suggestTargets } from "@/lib/onboarding/targets";

export type FormState = { errors?: Record<string, string>; message?: string; ok?: boolean } | undefined;

const str = (f: FormData, k: string, max = 200) => String(f.get(k) ?? "").slice(0, max);

/* ---------------------------------------------------------------- step 0 */

export async function startAccount(_: FormState, form: FormData): Promise<FormState> {
  const input = { kind: str(form, "kind") as svc.OrgKind, name: str(form, "name", 120), email: str(form, "email"), businessName: str(form, "businessName", 160) };
  const errors = svc.validateAccount(input);
  if (Object.keys(errors).length) return { errors: errors as Record<string, string> };
  const db = await getDb();
  const res = await svc.createAccount(db, input);
  if (!res.created) {
    // Never sign someone in just because they typed an email: send that inbox a link instead.
    const link = await createLinkToken(db, { personId: res.person.id, purpose: "login", next: "/onboarding" });
    await sendEmail(db, { to: res.person.email, personId: res.person.id, template: { name: "magic_link", firstName: svc.firstName(res.person), link } });
    return { message: `You already have an account. We've emailed a sign-in link to ${res.person.email}.` };
  }
  await createSession(db, res.person.id);
  const link = await createLinkToken(db, { personId: res.person.id, purpose: "login", next: "/onboarding" });
  await sendEmail(db, {
    to: res.person.email, orgId: res.orgId, locationId: res.locationId, personId: res.person.id,
    template: { name: "welcome", firstName: svc.firstName(res.person), businessName: input.businessName, link },
  });
  if (input.kind === "shop") {
    await db.query("update onboarding set step = 'connect' where org_id = $1", [res.orgId]);
    redirect("/onboarding/connect");
  }
  redirect("/onboarding/business");
}

export async function saveBusiness(_: FormState, form: FormData): Promise<FormState> {
  const { db, ctx } = await requireCtx();
  const kind = str(form, "kind") as svc.OrgKind;
  const businessName = str(form, "businessName", 160);
  if (!["shop", "mso", "partner"].includes(kind) || businessName.trim().length < 2) return { errors: { businessName: "Enter your business name." } };
  await svc.updateBusiness(db, ctx, kind, businessName);
  revalidatePath("/onboarding", "layout");
  if (kind === "partner") return { ok: true };
  await svc.setStep(db, ctx, "connect");
  redirect("/onboarding/connect");
}

export async function addLocationsAction(_: FormState, form: FormData): Promise<FormState> {
  const { db, ctx } = await requireCtx();
  let text = str(form, "csv", 200_000);
  const file = form.get("file");
  if (file && typeof file === "object" && "text" in file && (file as File).size > 0) text = (await (file as File).text()).slice(0, 200_000);
  const rows = svc.parseLocationsCsv(text);
  if (!rows.length) return { errors: { csv: "We couldn't find any locations. One per line: name, address, management system, manager name, manager email." } };
  const r = await svc.addLocations(db, ctx, rows);
  revalidatePath("/onboarding/business");
  return { ok: true, message: `Added ${r.added} location${r.added === 1 ? "" : "s"} and invited ${r.invited} manager${r.invited === 1 ? "" : "s"}.` };
}

export async function requestPartnerCallAction() {
  const { db, ctx } = await requireCtx();
  await svc.requestPartnerCall(db, ctx);
  revalidatePath("/onboarding/business");
}

/* ---------------------------------------------------------------- navigation */

export async function goToStep(step: string) {
  const { db, ctx } = await requireCtx();
  if (!isStep(step)) return;
  await svc.setStep(db, ctx, step);
  redirect(`/onboarding/${step}`);
}

export async function continueFrom(step: StepId) {
  return goToStep(nextStep(step));
}

/* ---------------------------------------------------------------- connect */

export type PickResult = { next: "done" } | { next: "oauth"; url: string } | { next: "dialog"; method: "approve" | "file" } | { error: string };

export async function pickProvider(category: string, provider: string): Promise<PickResult> {
  const { db, ctx } = await requireCtx();
  return pickFor(db, ctx, category, provider);
}

async function pickFor(db: Awaited<ReturnType<typeof requireCtx>>["db"], ctx: svc.Ctx, category: string, provider: string): Promise<PickResult> {
  const cat = findCategory(category);
  const p = findProvider(provider);
  if (!cat || !p) return { error: "Unknown system" };
  const conns = await svc.listConnections(db, ctx.locationId);
  const existing = conns.find((c) => c.category === category && c.provider === provider);
  if (existing && cat.multi && existing.status !== "needs_reconnect") {
    await svc.removeConnection(db, ctx, category, provider);
    revalidatePath("/", "layout");
    return { next: "done" };
  }
  if (existing && (existing.status === "connected" || existing.status === "uploaded")) return { next: "done" };
  switch (p.connect) {
    case "oauth":
      return { next: "oauth", url: `/connect/consent?category=${encodeURIComponent(category)}&provider=${encodeURIComponent(provider)}` };
    case "approve":
    case "file":
      return { next: "dialog", method: p.connect };
    case "ours":
      await svc.setConnection(db, ctx, category, provider, "connected", "turned on");
      break;
    case "manual":
      await svc.setConnection(db, ctx, category, provider, "manual", "set up by hand");
      await svc.requestSetupCall(db, ctx, p.name);
      break;
  }
  revalidatePath("/", "layout");
  return { next: "done" };
}

/** Owner (or an invited bookkeeper) finished a vendor flow: approval sent, file uploaded, sign-in allowed. */
export async function completeConnection(form: FormData) {
  const { db, ctx } = await connectCtx(str(form, "locationId"));
  const category = str(form, "category");
  const provider = str(form, "provider");
  const how = str(form, "how");
  const p = findProvider(provider);
  if (!p) return;
  if (how === "approve" && p.connect === "approve") await svc.setConnection(db, ctx, category, provider, "waiting", "approval sent in vendor app");
  if (how === "file" && p.connect === "file") {
    const file = form.get("file");
    const name = file && typeof file === "object" && "name" in file ? (file as File).name : "sample file";
    await svc.setConnection(db, ctx, category, provider, "uploaded", `file received: ${name}`.slice(0, 200));
  }
  if (how === "allow" && p.connect === "oauth") await svc.setConnection(db, ctx, category, provider, "connected", form.get("re") ? "reconnected" : "signed in");
  revalidatePath("/", "layout");
  const back = str(form, "back");
  if (back.startsWith("/") && !back.startsWith("//")) redirect(back);
}

/** Connect actions can come from the owner or from someone sent a one-system link. */
async function connectCtx(locationId: string) {
  const { currentPerson } = await import("@/lib/auth");
  const person = await currentPerson();
  if (!person) redirect("/signin");
  const db = await getDb();
  const owner = await svc.getCtx(db, person);
  if (owner && (!locationId || owner.locationId === locationId)) return { db, ctx: owner };
  const scoped = locationId ? await svc.getLocationCtx(db, person, locationId) : null;
  if (!scoped) redirect("/welcome");
  return { db, ctx: scoped };
}

export async function pickProviderAt(locationId: string, category: string, provider: string): Promise<PickResult> {
  const { db, ctx } = await connectCtx(locationId);
  return pickFor(db, ctx, category, provider);
}

export async function sendConnectRequestAction(_: FormState, form: FormData): Promise<FormState> {
  const { db, ctx } = await requireCtx();
  const email = str(form, "email");
  const res = await svc.sendConnectRequest(db, ctx, str(form, "category"), email);
  if (!res.ok) return { errors: { email: res.error ?? "Check the email address." } };
  return { ok: true, message: `Sent. ${email} gets a link to connect just this system.` };
}

/* Dev tools: stand-ins for things vendors do on their side. */
export async function devSimulate(kind: "approved" | "expired" | "finish", category = "", provider = "") {
  if (!appEnv.devTools()) return;
  const { db, ctx } = await requireCtx();
  if (kind === "approved") await svc.setConnection(db, ctx, category, provider, "connected", "approved in vendor app (simulated)");
  if (kind === "expired") await svc.setConnection(db, ctx, category, provider, "needs_reconnect", "sign-in expired (simulated)");
  if (kind === "finish") await svc.advanceSyncs(db, ctx.locationId, { finishNow: true });
  revalidatePath("/", "layout");
}

/* ---------------------------------------------------------------- rank */

export async function saveGuessAction(metricId: string, level: string | null) {
  const { db, ctx } = await requireCtx();
  await svc.saveGuess(db, ctx, metricId, level);
}

/* ---------------------------------------------------------------- team */

export async function sendInvitesAction(_: FormState, form: FormData): Promise<FormState> {
  const { db, ctx } = await requireCtx();
  const names = form.getAll("name").map(String);
  const emails = form.getAll("email").map(String);
  const roles = form.getAll("role").map(String);
  const errors: Record<string, string> = {};
  let sent = 0;
  for (let i = 0; i < emails.length; i++) {
    const email = emails[i].trim();
    if (!email || (ctx.emailDomain && email === `@${ctx.emailDomain}`)) continue;
    const res = await svc.invitePerson(db, ctx, { name: names[i] ?? "", email, role: roles[i] ?? "tech" });
    if (res.ok) sent++;
    else errors[`row${i}`] = res.error ?? "Check this row.";
  }
  revalidatePath("/onboarding/team");
  if (Object.keys(errors).length) return { errors, message: sent ? `Sent ${sent}. Fix the rows marked below.` : undefined };
  return { ok: true, message: sent ? `Sent ${sent} invite${sent === 1 ? "" : "s"}.` : "Add at least one email." };
}

/* ---------------------------------------------------------------- trial */

const who = (ctx: svc.Ctx, locations = 1) => ({
  orgId: ctx.orgId, orgName: ctx.orgName, personId: ctx.person.id, email: ctx.person.email, firstName: svc.firstName(ctx.person), locations,
});

export async function startTrialAction(plan: PlanId): Promise<{ error?: string } | void> {
  const { db, ctx } = await requireCtx();
  if (!planById(plan) || plan === "scorecard_free") return { error: "Pick a paid plan." };
  const locations = (await svc.listLocations(db, ctx.orgId)).length || 1;
  if (appEnv.billingMode() === "stripe") {
    try {
      redirect(await createCheckout(db, who(ctx, locations), plan));
    } catch (e) {
      if (e && typeof e === "object" && "digest" in e) throw e; // let redirect through
      return { error: "Billing isn't set up correctly yet. Nothing was charged." };
    }
  }
  await startStubTrial(db, who(ctx, locations), plan);
  revalidatePath("/onboarding", "layout");
}

export async function cancelAction() {
  const { db, ctx } = await requireCtx();
  await cancelSubscription(db, who(ctx));
  revalidatePath("/", "layout");
}

/* ---------------------------------------------------------------- targets */

export async function togglePick(metricId: string) {
  const { db, ctx } = await requireCtx();
  const current =
    ctx.data.picked ??
    suggestTargets(await svc.metricValues(db, ctx.locationId), await svc.profileOf(db, ctx.locationId), { hidden: await hiddenMetrics(db, ctx.locationId) })
      .slice(0, MAX_TARGETS)
      .map((s) => s.metricId);
  const next = current.includes(metricId) ? current.filter((x) => x !== metricId) : [...current, metricId].slice(-MAX_TARGETS);
  await svc.setPicked(db, ctx, next);
  revalidatePath("/onboarding/targets");
}

export async function setFixAction(issueId: string, how: "self" | "help") {
  const { db, ctx } = await requireCtx();
  await svc.setIssueResolution(db, ctx, issueId, how);
  revalidatePath("/onboarding/targets");
}

export async function finishPlanAction() {
  const { db, ctx } = await requireCtx();
  const sub = await getSubscription(db, ctx.orgId);
  if (hasPaidAccess(sub)) {
    const values = await svc.metricValues(db, ctx.locationId);
    const profile = await svc.profileOf(db, ctx.locationId);
    const all = suggestTargets(values, profile, { hidden: await hiddenMetrics(db, ctx.locationId) });
    const picked = ctx.data.picked ?? all.slice(0, MAX_TARGETS).map((s) => s.metricId);
    const issues = (await svc.listIssues(db, ctx.locationId)).map((i) => {
      const def = DATA_ISSUES.find((d) => d.type === i.issue_type)!;
      return { id: i.id, title: def?.title ?? i.issue_type, resolution: i.resolution, self: def?.self ?? "", help: def?.help ?? "" };
    });
    await svc.savePlan(db, ctx, all.filter((s) => picked.includes(s.metricId)), issues);
  }
  await svc.completeOnboarding(db, ctx);
  redirect("/onboarding/done");
}
