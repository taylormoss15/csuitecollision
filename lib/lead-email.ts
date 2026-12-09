import type { LeadInput } from "./lead";

/**
 * Sends a scorecard request to the team inbox through Resend's REST API.
 * Uses fetch only (no SDK) so it runs unchanged on Cloudflare Workers.
 *
 * Env:
 *   RESEND_API_KEY   secret, from resend.com → API Keys
 *   LEAD_EMAIL_TO    where requests go (default team@csuitecollision.com)
 *   LEAD_EMAIL_FROM  verified sender (default "C Suite Collision <scorecard@csuitecollision.com>")
 */
export async function sendLeadEmail(lead: LeadInput, apiKey: string): Promise<boolean> {
  const to = process.env.LEAD_EMAIL_TO || "team@csuitecollision.com";
  const from = process.env.LEAD_EMAIL_FROM || "C Suite Collision <scorecard@csuitecollision.com>";

  const rows: Array<[string, string]> = [
    ["Name", lead.name],
    ["Shop", lead.shopName],
    ["Email", lead.email],
    ["Locations", lead.locations],
    ["Source", lead.source || "site"],
  ];

  const text = rows.map(([k, v]) => `${k}: ${v}`).join("\n");
  const html = `<h2 style="font-family:sans-serif;font-weight:500">New free scorecard request</h2>
<table style="font-family:sans-serif;font-size:14px;border-collapse:collapse">
${rows
  .map(
    ([k, v]) =>
      `<tr><td style="padding:6px 16px 6px 0;color:#5C625B">${k}</td><td style="padding:6px 0">${escapeHtml(v)}</td></tr>`,
  )
  .join("\n")}
</table>`;

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from,
      to: [to],
      reply_to: lead.email,
      subject: `Scorecard request: ${oneLine(lead.shopName)}`,
      text,
      html,
    }),
  });
  if (!res.ok) console.error("Resend error", res.status, await res.text().catch(() => ""));
  return res.ok;
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

function oneLine(s: string) {
  return s.replace(/[\r\n]+/g, " ").slice(0, 120);
}
