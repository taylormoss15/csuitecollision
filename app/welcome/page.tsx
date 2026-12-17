import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AppHeader, Card } from "@/components/app/ui";
import { getDb } from "@/lib/db";
import { currentPerson, membershipsOf } from "@/lib/auth";
import { roleLabel } from "@/lib/onboarding/roles";
import { signOut } from "@/app/signin/actions";
import { loadMember } from "@/lib/dashboard/context";

export const metadata: Metadata = { title: "Welcome", robots: { index: false } };
export const dynamic = "force-dynamic";

/** Where invited teammates land. Their role views are the next build. */
export default async function Welcome() {
  const person = await currentPerson();
  if (!person) redirect("/signin");
  const db = await getDb();
  const ms = await membershipsOf(db, person.id);
  if (ms.some((m) => m.role === "owner")) redirect("/onboarding");
  if (await loadMember(db, person)) redirect("/dashboard");
  const locs = await db.query<{ id: string; name: string }>("select id, name from location where id = any(array(select jsonb_array_elements_text($1::text::jsonb))::uuid[])", [JSON.stringify(ms.map((m) => m.location_id).filter(Boolean))]);
  return (
    <div className="min-h-dvh bg-mist">
      <AppHeader right={person.email} />
      <main className="mx-auto max-w-xl px-4 py-12">
        <Card>
          <h1 className="text-title font-medium">Hi {person.name?.split(" ")[0] ?? "there"}, you&apos;re in</h1>
          <ul className="mt-4 space-y-1">
            {ms.map((m, i) => (
              <li key={i}>
                <b>{roleLabel(m.role)}</b> at {locs.find((l) => l.id === m.location_id)?.name ?? m.org_name}
              </li>
            ))}
          </ul>
          <p className="mt-4 text-muted">
            We couldn&apos;t find a location on your account yet. Ask the owner to check your invite, or sign in again from the link in your email.
          </p>
          <form action={signOut} className="mt-6">
            <button className="text-sm underline underline-offset-2">Sign out</button>
          </form>
        </Card>
      </main>
    </div>
  );
}
