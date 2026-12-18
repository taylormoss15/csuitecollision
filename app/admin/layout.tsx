import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { LogoMark } from "@/components/brand/Logo";
import { AdminNav } from "@/components/admin/Nav";
import { requireStaff } from "@/lib/admin/auth";
import { CONFIG_VERSION } from "@/lib/scoring/config";
import { liveRulesVersion } from "@/lib/scoring/live";
import { appEnv } from "@/lib/app-env";
import { signOut } from "@/app/signin/actions";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · C Suite admin" }, robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const { db, person } = await requireStaff();
  const [{ q }] = await db.query<{ q: number }>("select count(*)::int as q from data_health_issue where status in ('open','sent','expert')");
  const rulesV = liveRulesVersion();
  return (
    <div className="min-h-dvh bg-mist">
      <header className="bg-ink text-white on-ink">
        <div className="mx-auto flex min-h-14 max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2">
          <Link href="/admin" className="inline-flex items-center gap-2 font-medium">
            <LogoMark className="size-6" inverted />
            <span className="whitespace-nowrap">C Suite admin</span>
          </Link>
          <span className="rounded-full border border-ink-3 px-2.5 py-0.5 text-xs text-muted-dark">Staff only</span>
          <span className="ml-auto flex flex-wrap items-center gap-4 text-sm text-muted-dark">
            <span>
              Scoring v{CONFIG_VERSION} · rules {rulesV ? `v${rulesV}` : "from code"}
            </span>
            {appEnv.devTools() && (
              <Link href="/dev/outbox" className="hover:text-white">
                Dev outbox
              </Link>
            )}
            <span>{person.name ?? person.email}</span>
            <form action={signOut}>
              <button className="min-h-11 underline underline-offset-2 hover:text-white">Sign out</button>
            </form>
          </span>
        </div>
      </header>
      <AdminNav
        items={[
          { href: "/admin", label: "Review queue" },
          { href: "/admin/shops", label: "Shops" },
          { href: "/admin/scoring", label: "Scoring engine" },
          { href: "/admin/rules", label: "Action item rules" },
          { href: "/admin/data", label: `Data problems (${q})` },
          { href: "/admin/staff", label: "Staff" },
        ]}
      />
      <main className="mx-auto max-w-6xl px-4 pb-24 pt-6">{children}</main>
    </div>
  );
}
