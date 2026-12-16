import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { applyStripeEvent, verifyStripeSignature } from "@/lib/billing";

/** Stripe webhook: subscription and invoice events update our subscription row and the activity log. */
export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) return NextResponse.json({ error: "not configured" }, { status: 503 });
  const payload = await req.text();
  if (!(await verifyStripeSignature(payload, req.headers.get("stripe-signature"), secret))) {
    return NextResponse.json({ error: "bad signature" }, { status: 400 });
  }
  const event = JSON.parse(payload);
  await applyStripeEvent(await getDb(), event);
  return NextResponse.json({ received: true });
}
