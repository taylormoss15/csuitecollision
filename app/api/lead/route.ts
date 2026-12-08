import { NextResponse } from "next/server";
import { validateLead, type LeadInput, type LeadResponse } from "@/lib/lead";

/**
 * POST /api/lead — receives free scorecard requests.
 * See lib/lead.ts for the integration contract.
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

  const endpoint = process.env.LEAD_WEBHOOK_URL;
  if (!endpoint) {
    // No destination connected yet. Never pretend the lead was captured.
    return json({ status: "not_configured" }, 503);
  }

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...input, submittedAt: new Date().toISOString() }),
    });
    if (!res.ok) return json({ status: "error" }, 502);
    return json({ status: "received" }, 200);
  } catch {
    return json({ status: "error" }, 502);
  }
}

function json(body: LeadResponse, status: number) {
  return NextResponse.json(body, { status });
}
