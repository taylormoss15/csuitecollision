"use server";
/** Shop TV link: replace it (the old one stops working) or turn it off. Logged through lib/tv/service. */
import { revalidatePath } from "next/cache";
import { requireMember } from "@/lib/dashboard/context";
import { newDisplay, turnOffDisplay } from "@/lib/tv/service";

export async function replaceTvLink(form: FormData) {
  const { db, m } = await requireMember("plan_edit");
  const reason = form.get("reason") === "turned_on" ? "turned_on" : "replaced";
  await newDisplay(db, { orgId: m.orgId, locationId: m.locationId, personId: m.person.id }, reason);
  revalidatePath("/dashboard/tv");
}

export async function turnOffTvLink() {
  const { db, m } = await requireMember("plan_edit");
  await turnOffDisplay(db, { orgId: m.orgId, locationId: m.locationId, personId: m.person.id });
  revalidatePath("/dashboard/tv");
}
