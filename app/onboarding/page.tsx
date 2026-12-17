import { redirect } from "next/navigation";
import { optionalCtx } from "@/lib/onboarding/session";

/** /onboarding: pick up where they left off. */
export default async function OnboardingIndex() {
  const { ctx } = await optionalCtx();
  if (ctx?.completedAt) redirect("/dashboard");
  redirect(`/onboarding/${ctx?.step ?? "business"}`);
}
