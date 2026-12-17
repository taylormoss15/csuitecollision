import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { AppHeader, PageTitle } from "@/components/app/ui";
import { getDb } from "@/lib/db";
import { currentPerson } from "@/lib/auth";
import { appEnv } from "@/lib/app-env";
import { findCategory } from "@/lib/onboarding/providers";
import { getCtx, getLocationCtx, listConnections } from "@/lib/onboarding/service";
import { ConnectCard } from "@/components/onboarding/ConnectCard";
import { toView } from "@/components/onboarding/ConnectStep";

export const metadata: Metadata = { title: "Connect one system", robots: { index: false } };
export const dynamic = "force-dynamic";

/** Where a "Send to my bookkeeper" link lands: just this one connection card. */
export default async function ConnectOne({ params, searchParams }: { params: Promise<{ category: string }>; searchParams: Promise<{ location?: string }> }) {
  const { category } = await params;
  const { location } = await searchParams;
  const cat = findCategory(category);
  if (!cat) notFound();
  const person = await currentPerson();
  if (!person) redirect("/signin");
  const db = await getDb();
  const ctx = (await getCtx(db, person)) ?? (location ? await getLocationCtx(db, person, location) : null) ?? (await firstLocationCtx(db, person));
  if (!ctx) redirect("/welcome");
  const conns = (await listConnections(db, ctx.locationId)).filter((c) => c.category === category).map(toView);
  return (
    <div className="min-h-dvh bg-white">
      <AppHeader right={person.email} />
      <main className="mx-auto max-w-2xl px-4 py-10">
        <PageTitle title={`Connect ${cat.name.toLowerCase()} for ${ctx.orgName}`} lede="It takes a couple of minutes. You never share a password with us, and you won't see the shop's scores from here." />
        <ConnectCard categoryId={category} conns={conns} devTools={appEnv.devTools()} locationId={ctx.locationId} canDelegate={false} />
      </main>
    </div>
  );
}

async function firstLocationCtx(db: Awaited<ReturnType<typeof getDb>>, person: NonNullable<Awaited<ReturnType<typeof currentPerson>>>) {
  const [m] = await db.query<{ location_id: string | null }>("select location_id from membership where person_id = $1 and ended_at is null and location_id is not null limit 1", [person.id]);
  return m?.location_id ? getLocationCtx(db, person, m.location_id) : null;
}
