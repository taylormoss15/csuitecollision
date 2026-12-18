import type { Metadata } from "next";
import Link from "next/link";
import { AppHeader, Card, Chip } from "@/components/app/ui";
import { optionalCtx } from "@/lib/onboarding/session";
import { getSubscription } from "@/lib/billing";
import { fmtDate, fmtMoney, planById, reminderDate } from "@/lib/billing/plans";
import { redirect } from "next/navigation";
import { signOut } from "@/app/signin/actions";
import { CancelButton } from "./CancelButton";

export const metadata: Metadata = { title: "Account", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function Account() {
  const { db, ctx } = await optionalCtx();
  if (!ctx) redirect("/signin");
  const sub = await getSubscription(db, ctx.orgId);
  const plan = sub ? planById(sub.plan) : null;
  const ends = sub?.trial_ends_at ? new Date(sub.trial_ends_at) : null;
  return (
    <div className="min-h-dvh bg-mist">
      <AppHeader right={ctx.person.email} />
      <main className="mx-auto max-w-xl space-y-4 px-4 py-12">
        <h1 className="text-title font-medium">{ctx.orgName}</h1>
        <Card>
          <h2 className="font-medium">Plan</h2>
          <p className="mt-2 flex flex-wrap items-center gap-2">
            {plan?.name ?? "Scorecard"}
            <Chip tone={sub?.status === "trialing" || sub?.status === "active" ? "ok" : "wait"}>
              {sub?.status === "trialing" ? "Free trial" : sub?.status === "canceled" ? "Canceled" : sub?.status === "active" ? "Active" : "Free"}
            </Chip>
          </p>
          {sub?.status === "trialing" && ends && (
            <>
              <p className="mt-2 text-sm text-muted">
                First charge of {fmtMoney(Number(sub.plan_price_cents ?? 0))} on {fmtDate(ends)}. Reminder on {fmtDate(reminderDate(ends))}.
              </p>
              <CancelButton />
            </>
          )}
          {sub?.status !== "trialing" && sub?.status !== "active" && (
            <Link href="/onboarding/trial" className="mt-3 inline-block underline underline-offset-2">
              Start your free trial
            </Link>
          )}
        </Card>
        <Card>
          <Link href="/scorecard" className="underline underline-offset-2">
            My scorecard
          </Link>
          <Link href="/onboarding" className="ml-4 underline underline-offset-2">
            Setup
          </Link>
          <form action={signOut} className="mt-3">
            <button className="text-sm underline underline-offset-2">Sign out</button>
          </form>
        </Card>
      </main>
    </div>
  );
}
