/**
 * Free trial and subscriptions. Stripe (REST, fetch only) when
 * STRIPE_SECRET_KEY is set; otherwise stub mode, where "Use a test card" starts
 * the free trial with no card. We never see or store card numbers: Stripe
 * Checkout collects them on Stripe's page.
 *
 * Rules (PLATFORM.md "Billing"): pilot shops get 2–3 free months (per shop,
 * set by staff) then the pilot price; other shops a 30-day free month. Card
 * required for paid plans, $0 today, our own reminder email 3 business days before the first
 * charge, one-click cancel, every billing event in the activity log.
 */
import "server-only";
import type { Db } from "../db";
import { logActivity } from "../activity";
import { sendEmail } from "../email";
import { appEnv } from "../app-env";
import { createLinkToken } from "../auth";
import { fmtDate, fmtMoney, PILOT, planById, priceFor, reminderDate, trialEndFor, trialLabel, type PilotTerms, type PlanId } from "./plans";

export interface SubscriptionRow {
  id: string;
  plan: PlanId;
  status: "free" | "trialing" | "active" | "past_due" | "canceled";
  locations: number;
  trial_ends_at: string | null;
  reminder_sent_at: string | null;
  provider_customer_id: string | null;
  provider_subscription_id: string | null;
  plan_price_cents: string | null;
  pilot: boolean;
  free_months: number;
}

export const termsOf = (s: Pick<SubscriptionRow, "pilot" | "free_months"> | null): PilotTerms =>
  s ? { pilot: s.pilot, freeMonths: s.free_months } : { pilot: PILOT.open, freeMonths: PILOT.defaultFreeMonths };

export async function getSubscription(db: Db, orgId: string): Promise<SubscriptionRow | null> {
  const rows = await db.query<SubscriptionRow>(
    `select id, plan, status, locations, trial_ends_at::text, reminder_sent_at::text, provider_customer_id, provider_subscription_id, plan_price_cents::text, pilot, free_months
       from subscription where org_id = $1 order by created_at desc limit 1`,
    [orgId],
  );
  return rows[0] ?? null;
}

export const hasPaidAccess = (s: SubscriptionRow | null) => !!s && (s.status === "trialing" || s.status === "active");

interface Who {
  orgId: string;
  orgName: string;
  personId: string;
  email: string;
  firstName: string;
  locations: number;
}

/* ---------------------------------------------------------------- stub + shared */

async function recordTrial(db: Db, who: Who, plan: PlanId, trialEnds: Date, ids: { customer?: string; subscription?: string } = {}) {
  const p = planById(plan)!;
  const terms = termsOf(await getSubscription(db, who.orgId));
  const { monthlyCents: price, pilot } = priceFor(p, terms, who.locations);
  await db.query(
    `update subscription set plan = $2, status = 'trialing', trial_ends_at = $3, locations = $4, plan_price_cents = $5,
            provider_customer_id = coalesce($6, provider_customer_id), provider_subscription_id = coalesce($7, provider_subscription_id),
            reminder_sent_at = null, canceled_at = null
      where id = (select id from subscription where org_id = $1 order by created_at desc limit 1)`,
    [who.orgId, plan, trialEnds.toISOString(), who.locations, price, ids.customer ?? null, ids.subscription ?? null],
  );
  await logActivity(db, {
    orgId: who.orgId, personId: who.personId, channel: "system", kind: "trial_started", ref: plan,
    meta: { trial_ends_at: trialEnds.toISOString(), price_cents: price, pilot, free_months: pilot ? terms.freeMonths : null, mode: appEnv.billingMode() },
  });
  await sendEmail(db, {
    to: who.email, orgId: who.orgId, personId: who.personId,
    template: {
      name: "trial_started", firstName: who.firstName, planName: p.name, trialLabel: trialLabel(p, terms),
      firstChargeOn: fmtDate(trialEnds), reminderOn: fmtDate(reminderDate(trialEnds)),
      amount: `${fmtMoney(price)}${p.perLocation ? "/mo" : p.per}`,
      link: await createLinkToken(db, { personId: who.personId, purpose: "login", next: "/account" }),
    },
  });
}

/** Stub mode: start the free trial without a card. */
export async function startStubTrial(db: Db, who: Who, plan: PlanId) {
  const ends = trialEndFor(planById(plan)!, termsOf(await getSubscription(db, who.orgId)));
  await recordTrial(db, who, plan, ends, { customer: "stub_cus", subscription: "stub_sub" });
}

export async function cancelSubscription(db: Db, who: Who) {
  const sub = await getSubscription(db, who.orgId);
  if (!sub || sub.status === "canceled" || sub.status === "free") return;
  if (appEnv.billingMode() === "stripe" && sub.provider_subscription_id && !sub.provider_subscription_id.startsWith("stub_")) {
    await stripe(`subscriptions/${sub.provider_subscription_id}`, {}, "DELETE");
  }
  await db.query("update subscription set status = 'canceled', canceled_at = now() where id = $1", [sub.id]);
  await logActivity(db, { orgId: who.orgId, personId: who.personId, channel: "web", kind: "cancel", ref: sub.plan });
  await sendEmail(db, {
    to: who.email, orgId: who.orgId, personId: who.personId,
    template: { name: "trial_canceled", firstName: who.firstName, planName: planById(sub.plan)?.name ?? sub.plan },
  });
}

/**
 * Sends the "first bill in 3 business days" reminder for every trial that is
 * due. Run from the cron route at least daily.
 */
export async function sendDueReminders(db: Db) {
  const due = await db.query<{ id: string; org_id: string; plan: PlanId; trial_ends_at: string; plan_price_cents: string; pilot: boolean; free_months: number; person_id: string; email: string; name: string | null }>(
    `select s.id, s.org_id, s.plan, s.trial_ends_at::text, s.plan_price_cents::text, s.pilot, s.free_months, p.id as person_id, p.email, p.name
       from subscription s
       join membership m on m.org_id = s.org_id and m.role = 'owner' and m.ended_at is null
       join person p on p.id = m.person_id
      where s.status = 'trialing' and s.reminder_sent_at is null and s.trial_ends_at > now()
        and s.trial_ends_at <= now() + interval '6 days'`,
  );
  let sent = 0;
  for (const s of due) {
    const ends = new Date(s.trial_ends_at);
    if (reminderDate(ends).getTime() > Date.now()) continue;
    const claimed = await db.query("update subscription set reminder_sent_at = now() where id = $1 and reminder_sent_at is null returning id", [s.id]);
    if (!claimed.length) continue;
    const p = planById(s.plan)!;
    await sendEmail(db, {
      to: s.email, orgId: s.org_id, personId: s.person_id, kind: "bill_reminder_sent",
      template: {
        name: "bill_reminder", firstName: s.name?.split(/\s+/)[0] || "there", planName: p.name, trialLabel: trialLabel(p, termsOf(s)),
        firstChargeOn: fmtDate(ends), amount: `${fmtMoney(Number(s.plan_price_cents))}/mo`,
        link: await createLinkToken(db, { personId: s.person_id, purpose: "login", next: "/account" }),
      },
    });
    sent++;
  }
  return sent;
}

/* ---------------------------------------------------------------- Stripe */

async function stripe<T = Record<string, unknown>>(path: string, params: Record<string, string>, method = "POST"): Promise<T> {
  const res = await fetch(`https://api.stripe.com/v1/${path}`, {
    method,
    headers: { Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: method === "GET" ? undefined : new URLSearchParams(params),
  });
  const body = (await res.json()) as T & { error?: { message: string } };
  if (!res.ok) throw new Error(`Stripe ${path}: ${body.error?.message ?? res.status}`);
  return body;
}

/** Returns the Stripe Checkout URL that collects the card and starts the free trial (pilot months or 30 days). */
export async function createCheckout(db: Db, who: Who, plan: PlanId): Promise<string> {
  const p = planById(plan);
  const terms = termsOf(await getSubscription(db, who.orgId));
  const env = p ? priceFor(p, terms, who.locations).stripePriceEnv : undefined;
  const price = env ? process.env[env] : undefined;
  if (!p || !price) throw new Error(`Stripe price for ${plan} is not configured (${env})`);
  const trialEnd = Math.floor(trialEndFor(p, terms).getTime() / 1000);
  const base = appEnv.baseUrl();
  const session = await stripe<{ url: string; id: string }>("checkout/sessions", {
    mode: "subscription",
    customer_email: who.email,
    client_reference_id: who.orgId,
    "line_items[0][price]": price,
    "line_items[0][quantity]": String(p.perLocation ? who.locations : 1),
    "subscription_data[trial_end]": String(trialEnd),
    "subscription_data[metadata][org_id]": who.orgId,
    "subscription_data[metadata][plan]": plan,
    payment_method_collection: "always",
    "consent_collection[terms_of_service]": "required",
    success_url: `${base}/onboarding/trial?checkout={CHECKOUT_SESSION_ID}`,
    cancel_url: `${base}/onboarding/trial`,
  });
  await logActivity(db, { orgId: who.orgId, personId: who.personId, channel: "web", kind: "checkout_started", ref: plan, meta: { session: session.id } });
  return session.url;
}

/** On return from Checkout: confirm with Stripe and record the trial (webhooks also do this; it's idempotent). */
export async function confirmCheckout(db: Db, who: Who, sessionId: string) {
  const s = await stripe<{ client_reference_id: string; customer: string; subscription: string }>(`checkout/sessions/${encodeURIComponent(sessionId)}`, {}, "GET");
  if (s.client_reference_id !== who.orgId) throw new Error("Checkout session is for another account");
  const sub = await stripe<{ trial_end: number; metadata: { plan: PlanId } }>(`subscriptions/${s.subscription}`, {}, "GET");
  const current = await getSubscription(db, who.orgId);
  if (current?.provider_subscription_id === s.subscription && current.status === "trialing") return;
  await recordTrial(db, who, sub.metadata.plan, new Date(sub.trial_end * 1000), { customer: s.customer, subscription: s.subscription });
}

/** Verifies a Stripe webhook signature (v1, HMAC-SHA256, 5-minute tolerance). */
export async function verifyStripeSignature(payload: string, header: string | null, secret: string): Promise<boolean> {
  if (!header) return false;
  const parts = Object.fromEntries(header.split(",").map((kv) => kv.split("=") as [string, string]));
  const t = Number(parts.t);
  if (!t || Math.abs(Date.now() / 1000 - t) > 300) return false;
  const { hmacHex, timingSafeEqual } = await import("../crypto");
  const expected = await hmacHex(secret, `${t}.${payload}`);
  return header.split(",").some((kv) => kv.startsWith("v1=") && timingSafeEqual(kv.slice(3), expected));
}

/** Applies a Stripe subscription event to our subscription row and logs it. */
export async function applyStripeEvent(db: Db, event: { type: string; data: { object: Record<string, unknown> } }) {
  const o = event.data.object as { id?: string; status?: string; trial_end?: number; metadata?: { org_id?: string; plan?: PlanId }; subscription?: string };
  const subId = event.type.startsWith("customer.subscription.") ? o.id : o.subscription;
  if (!subId) return;
  const rows = await db.query<{ id: string; org_id: string }>("select id, org_id from subscription where provider_subscription_id = $1", [subId]);
  const row = rows[0];
  if (!row) return;
  const map: Record<string, SubscriptionRow["status"]> = { trialing: "trialing", active: "active", past_due: "past_due", unpaid: "past_due", canceled: "canceled", incomplete_expired: "canceled" };
  if (o.status && map[o.status]) {
    await db.query("update subscription set status = $2 where id = $1", [row.id, map[o.status]]);
  }
  const kind =
    event.type === "invoice.payment_succeeded" ? "charge_succeeded" :
    event.type === "invoice.payment_failed" ? "charge_failed" :
    event.type === "customer.subscription.deleted" ? "subscription_ended" : `stripe_${event.type.replace(/\./g, "_")}`;
  await logActivity(db, { orgId: row.org_id, channel: "system", kind, ref: subId, meta: { stripe_status: o.status ?? null } });
}

/**
 * Staff: set a shop's pilot status and free months. Takes effect when the shop
 * starts its trial; a trial already running keeps its dates.
 */
export async function setPilotTerms(db: Db, orgId: string, staffPersonId: string, terms: PilotTerms) {
  const months = Math.round(terms.freeMonths);
  if (months < PILOT.minFreeMonths || months > PILOT.maxFreeMonths) throw new Error(`Free months must be ${PILOT.minFreeMonths}–${PILOT.maxFreeMonths}`);
  const before = await getSubscription(db, orgId);
  if (!before) return;
  await db.query("update subscription set pilot = $2, free_months = $3 where id = $1", [before.id, terms.pilot, months]);
  await logActivity(db, {
    orgId, personId: staffPersonId, channel: "web", kind: "admin_pilot_terms",
    meta: { before: termsOf(before), after: { pilot: terms.pilot, freeMonths: months } },
  });
}
