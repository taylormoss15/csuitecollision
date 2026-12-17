"use server";
import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { consumeLinkToken, createSession } from "@/lib/auth";

export async function signInWithLink(form: FormData) {
  const token = String(form.get("token") ?? "");
  const nextParam = String(form.get("next") ?? "/onboarding");
  const next = nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/onboarding";
  const db = await getDb();
  const link = token ? await consumeLinkToken(db, token) : null;
  if (!link) redirect("/signin?error=expired");
  await createSession(db, link.person_id);
  const sep = next.includes("?") ? "&" : "?";
  redirect(link.purpose === "connect" && link.location_id ? `${next}${sep}location=${link.location_id}` : next);
}
