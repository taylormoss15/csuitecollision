import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AppHeader, Card } from "@/components/app/ui";
import { buttonClass } from "@/components/ui/Button";
import { currentPerson } from "@/lib/auth";
import { findProvider } from "@/lib/onboarding/providers";
import { completeConnection } from "@/app/onboarding/actions";

export const metadata: Metadata = { title: "Connect", robots: { index: false } };
export const dynamic = "force-dynamic";

/**
 * Stand-in for a vendor's sign-in window ("Sign in with QuickBooks").
 * With real vendor keys, the Connect button goes to the vendor's own OAuth page
 * and comes back to /api/connect/callback instead (see docs/SETUP.md).
 */
export default async function ConsentPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const p = sp.provider ? findProvider(sp.provider) : undefined;
  if (!p || p.connect !== "oauth" || !sp.category) notFound();
  if (!(await currentPerson())) redirect("/signin");
  const back = sp.back && sp.back.startsWith("/") && !sp.back.startsWith("//") ? sp.back : "/onboarding/connect";
  return (
    <div className="min-h-dvh bg-mist">
      <AppHeader />
      <main className="mx-auto max-w-lg px-4 py-12">
        <Card>
          <p className="text-sm text-muted">Stand-in for {p.name}&apos;s own sign-in window</p>
          <h1 className="mt-2 text-title font-medium">Sign in with {p.name}</h1>
          <p className="mt-3">
            <b>C Suite Collision</b> would like read-only access to your {p.name} data.
          </p>
          <p className="mt-2 text-sm text-muted">
            In the real product you sign in on {p.name}&apos;s site. We only receive a revocable access key, never your password.
          </p>
          <form action={completeConnection} className="mt-6 flex gap-3">
            <input type="hidden" name="category" value={sp.category} />
            <input type="hidden" name="provider" value={p.id} />
            <input type="hidden" name="locationId" value={sp.location ?? ""} />
            <input type="hidden" name="how" value="allow" />
            <input type="hidden" name="back" value={back} />
            <Link href={back} className={buttonClass({ variant: "secondary" })}>
              Cancel
            </Link>
            <button type="submit" className={buttonClass({ variant: "green" })}>
              Allow
            </button>
          </form>
        </Card>
      </main>
    </div>
  );
}
