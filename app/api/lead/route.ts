import { NextResponse } from "next/server";
import { validateLead, type LeadInput, type LeadResponse } from "@/lib/lead";
import { sendLeadEmail } from "@/lib/lead-email";

/**
 * POST /api/lead — receives free scorecard requests.
 * Delivers by email (Resend) and/or webhook. See lib/lead.ts and lib/lead-email.ts.
 */
export async function POST(request: Request) {
  let body: Partial<LeadInput>;
  try {
    body = await request.json();
  } catch {
    return json({ status: "error" }, 400);
  }

  const input: LeadInput = {
    name: String(body.name ?? "").slice(0, 120),
    shopName: String(body.shopName ?? "").slice(0, 160),
    email: String(body.email ?? "").slice(0, 200),
    locations: (body.locations ?? "") as LeadInput["locations"],
    source: String(body.source ?? "").slice(0, 60),
  };

  const errors = validateLead(input);
  if (Object.keys(errors).length > 0) return json({ status: "invalid", errors }, 422);

  const resendKey = process.env.RESEND_API_KEY;
  const webhook = process.env.LEAD_WEBHOOK_URL;
  if (!resendKey && !webhook) {
    // No destination connected yet. Never pretend the lead was captured.
    return json({ status: "not_configured" }, 503);
  }

  try {
    // Every configured destination must succeed before we tell the visitor it worked.
    const results = await Promise.all([
      resendKey ? sendLeadEmail(input, resendKey) : Promise.resolve(true),
      webhook ? forward(webhook, input) : Promise.resolve(true),
    ]);
    if (results.includes(false)) return json({ status: "error" }, 502);
    return json({ status: "received" }, 200);
  } catch (err) {
    console.error("Lead delivery failed", err);
    return json({ status: "error" }, 502);
  }
}

async function forward(url: string, input: LeadInput) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...input, submittedAt: new Date().toISOString() }),
  });
  return res.ok;
}

function json(body: LeadResponse, status: number) {
  return NextResponse.json(body, { status });
}
