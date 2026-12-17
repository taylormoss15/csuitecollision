"use server";
import { getDb } from "@/lib/db";
import { createLinkToken, endSession } from "@/lib/auth";
import { sendEmail } from "@/lib/email";
import { firstName } from "@/lib/onboarding/service";
import { redirect } from "next/navigation";

export async function requestLink(_: unknown, form: FormData): Promise<{ message: string }> {
  const email = String(form.get("email") ?? "").trim().toLowerCase().slice(0, 200);
  const generic = { message: `If ${email || "that address"} has an account, a sign-in link is on its way. It works once and expires in 30 minutes.` };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { message: "Enter a valid email." };
  const db = await getDb();
  const [p] = await db.query<{ id: string; name: string | null; email: string }>("select id, name, email from person where email = $1", [email]);
  if (p) {
    const link = await createLinkToken(db, { personId: p.id, purpose: "login", next: "/onboarding" });
    await sendEmail(db, { to: p.email, personId: p.id, template: { name: "magic_link", firstName: firstName(p), link } });
  }
  return generic; // same answer either way, so the form can't be used to find out who has an account
}

export async function signOut() {
  await endSession();
  redirect("/signin");
}
