import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { LogoMark } from "@/components/brand/Logo";
import { DashboardNav, type NavItem } from "@/components/dashboard-app/Nav";
import { requireMember } from "@/lib/dashboard/context";
import { ROLE_NAME } from "@/lib/access";
import { appEnv } from "@/lib/app-env";
import { signOut } from "@/app/signin/actions";
import { switchLocation } from "./actions";

export const metadata: Metadata = { title: { default: "Dashboard", template: "%s · C Suite Collision" }, robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const { m } = await requireMember();
  const staff = !["owner", "manager", "regional"].includes(m.role);
  const items: NavItem[] = [
    ...(m.caps.has("all_locations") && m.locations.length > 1 ? [{ href: "/dashboard/locations", label: "All locations" }] : []),
    { href: "/dashboard", label: staff ? "My day" : "Home" },
    ...(m.role === "tech" || m.role === "painter" ? [] : [{ href: "/dashboard/scores", label: "Scores" }]),
    ...(m.caps.has("plan_edit") ? [{ href: "/dashboard/plan", label: "Action plan", tag: m.paid ? undefined : "Locked" }] : []),
    ...(m.caps.has("insights") ? [{ href: "/dashboard/insights", label: "Insights", tag: m.paid ? undefined : "Locked" }] : []),
    ...(m.caps.has("team_numbers") ? [{ href: "/dashboard/team", label: "Team" }] : []),
    { href: "/dashboard/lessons", label: "My lessons" },
    ...(m.caps.has("plan_edit") ? [{ href: "/dashboard/tv", label: "Shop TV" }] : []),
    ...(m.caps.has("connections") ? [{ href: "/dashboard/connections", label: "Connections" }] : []),
    { href: "/dashboard/access", label: "Who sees what", divider: true },
    ...(m.role === "owner" ? [{ href: "/scorecard", label: "Full scorecard" }] : []),
    ...(m.caps.has("billing") ? [{ href: "/account", label: "Plan and billing" }] : []),
  ];
  return (
    <div className="min-h-dvh bg-white">
      <header className="bg-ink text-white on-ink">
        <div className="mx-auto flex min-h-14 max-w-[1320px] flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2">
          <Link href="/dashboard" className="inline-flex items-center gap-2 font-medium">
            <LogoMark className="size-6" inverted />
            <span className="whitespace-nowrap">C Suite Collision</span>
          </Link>
          {m.locations.length > 1 ? (
            <form action={switchLocation} className="flex items-center gap-2">
              <label htmlFor="loc" className="text-sm text-muted-dark">
                Location
              </label>
              <select
                id="loc"
                name="location"
                defaultValue={m.locationId}
                className="min-h-11 rounded-control border border-ink-3 bg-ink-2 px-2 text-base text-white"
              >
                {m.locations.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
              </select>
              <button className="min-h-11 rounded-control px-3 text-sm text-muted-dark underline underline-offset-2 hover:text-white">Show</button>
            </form>
          ) : (
            <span className="text-sm text-muted-dark">{m.locationName}</span>
          )}
          <span className="ml-auto flex items-center gap-4 text-sm text-muted-dark">
            {appEnv.devTools() && (
              <Link href="/dev/outbox" className="hidden hover:text-white sm:inline">
                Dev outbox
              </Link>
            )}
            {appEnv.devTools() && (
              <Link href="/dev/team" className="hidden hover:text-white sm:inline">
                View as role
              </Link>
            )}
            <span>
              {m.person.name ?? m.person.email} · {ROLE_NAME[m.role]}
            </span>
            <form action={signOut}>
              <button className="min-h-11 underline underline-offset-2 hover:text-white">Sign out</button>
            </form>
          </span>
        </div>
      </header>
      <div className="mx-auto grid max-w-[1320px] md:grid-cols-[220px_minmax(0,1fr)]">
        <DashboardNav items={items} />
        <main className="min-w-0 px-4 pb-24 pt-6 md:px-8 md:pt-8">{children}</main>
      </div>
    </div>
  );
}
