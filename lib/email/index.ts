/**
 * Outgoing email. Real delivery through Resend (REST, fetch only, Workers-safe)
 * when RESEND_API_KEY is set. Otherwise "stub" mode: nothing leaves the
 * building, and in dev the message (with its links) shows in /dev/outbox.
 *
 * Every send is written to activity_event with the template, subject and
 * delivery status, plus Resend's message id so its webhooks can update the row.
 */
import "server-only";
import type { Db } from "../db";
import { logActivity } from "../activity";
import { appEnv } from "../app-env";
import { renderEmail, type EmailTemplate } from "./templates";

export interface SendEmailInput {
  to: string;
  template: EmailTemplate;
  orgId?: string | null;
  locationId?: string | null;
  /** The person the email is about / sent to, when they have a person row. */
  personId?: string | null;
  ref?: string | null;
  /** Activity kind; defaults to `${template.name}_sent`. */
  kind?: string;
}

export async function sendEmail(db: Db, input: SendEmailInput): Promise<{ ok: boolean; id: string }> {
  const { subject, text, html } = renderEmail(input.template);
  const kind = input.kind ?? `${input.template.name}_sent`;
  const mode = appEnv.emailMode();
  let ok = true;
  let providerId: string | null = null;
  let error: string | null = null;

  if (mode === "resend") {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from: appEnv.emailFrom(), to: [input.to], subject, text, html }),
      });
      const body = (await res.json().catch(() => ({}))) as { id?: string; message?: string };
      ok = res.ok;
      providerId = body.id ?? null;
      if (!res.ok) error = `${res.status} ${body.message ?? ""}`.trim();
    } catch (e) {
      ok = false;
      error = String(e);
    }
  }

  const meta: Record<string, unknown> = {
    to: input.to,
    subject,
    template: input.template.name,
    template_version: 1,
    delivery: mode === "stub" ? "stubbed" : ok ? "sent" : "failed",
  };
  if (error) meta.error = error;
  // Bodies and sign-in links are only kept when nothing was really sent and dev tools are on.
  if (mode === "stub" && appEnv.devTools()) meta.preview = { text, links: extractLinks(text) };

  const id = await logActivity(db, {
    orgId: input.orgId,
    locationId: input.locationId,
    personId: input.personId,
    channel: "email",
    kind,
    ref: input.ref,
    meta,
    providerMessageId: providerId,
  });
  return { ok, id };
}

function extractLinks(text: string) {
  return [...text.matchAll(/https?:\/\/\S+/g)].map((m) => m[0]);
}
