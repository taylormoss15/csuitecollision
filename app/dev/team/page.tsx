import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AppHeader, Card, Chip } from "@/components/app/ui";
import { buttonClass } from "@/components/ui/Button";
import { appEnv } from "@/lib/app-env";
import { getDb } from "@/lib/db";
import { currentPerson } from "@/lib/auth";
import { loadMember } from "@/lib/dashboard/context";
import { teamOf } from "@/lib/dashboard/service";
import { ROLE_NAME, isRole } from "@/lib/access";
import { addSampleTeam, finishSetup, viewAs } from "./actions";

export const metadata: Metadata = { title: "Dev team", robots: { index: false } };
export const dynamic = "force-dynamic";

/** Development only (DEV_TOOLS): add a sample team and sign in as any of them to check each role's screen. */
export default async function DevTeam() {
  if (!appEnv.devTools()) notFound();
  const person = await currentPerson();
  if (!person) redirect("/signin");
  const db = await getDb();
  const m = await loadMember(db, person);
  const team = m ? await teamOf(db, m.orgId) : [];
  return (
    <div className="min-h-dvh bg-mist">
      <AppHeader right={<Chip tone="warn">Dev tools</Chip>} />
      <main className="mx-auto max-w-3xl space-y-6 px-4 py-10">
        <h1 className="text-title font-medium">View the dashboard as each role</h1>
        <Card>
          <p>Skip the wizard: connect the stand-in systems, score, save three targets, start the free month and add the sample team.</p>
          <form action={finishSetup} className="mt-3">
            <button className={buttonClass({ variant: "green" })}>Finish setup with sample data</button>
          </form>
        </Card>
        <Card>
          <p>Adds one sample person per role, lessons, a closed target and 15 weeks of score history to your organization.</p>
          <form action={addSampleTeam} className="mt-3">
            <button className={buttonClass({ variant: "primary" })}>Add sample team</button>
          </form>
        </Card>
        <Card>
          <ul className="divide-y divide-line">
            {team.map((t) => (
              <li key={t.membershipId} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span>
                  <b className="font-medium">{t.name}</b> <span className="text-sm text-muted">{isRole(t.role) ? ROLE_NAME[t.role] : t.role}</span>
                </span>
                <form action={viewAs}>
                  <input type="hidden" name="person" value={t.personId} />
                  <button className={buttonClass({ variant: "secondary" })}>View as</button>
                </form>
              </li>
            ))}
          </ul>
        </Card>
        <Link href="/dashboard" className="underline underline-offset-2">
          Back to the dashboard
        </Link>
      </main>
    </div>
  );
}
