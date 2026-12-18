import Link from "next/link";
import { Card, Chip, H2, MistCard } from "@/components/app/ui";
import { buttonClass } from "@/components/ui/Button";
import { SampleTag } from "@/components/ui/SampleTag";
import { SampleNotice } from "@/components/onboarding/SampleNotice";
import { Empty, Gate, Ladder, TargetCard, Tiles, WorkListCard, money } from "@/components/dashboard-app/parts";
import { requireMember, type Member } from "@/lib/dashboard/context";
import { lessonsOf, shopData, targetsOf, teamOf, tilesFor, type ShopData } from "@/lib/dashboard/service";
import { ROLE_WORKLIST, SAMPLE_WORKLISTS } from "@/lib/connectors/sample-worklists";
import { productionFor } from "@/lib/tv/production";
import { firstName } from "@/lib/onboarding/service";
import type { Db } from "@/lib/db";
import { findProvider } from "@/lib/onboarding/providers";

export const metadata = { title: "Home" };

/** Home: the owner's money view, or a role's own "my day" screen. */
export default async function Home() {
  const { db, m } = await requireMember();
  const shop = await shopData(db, m.locationId, m.locationName);
  const hi = `Good morning, ${firstName(m.person)}`;
  if (m.role === "owner" || m.role === "regional") return <OwnerHome db={db} m={m} shop={shop} hi={hi} />;
  return <RoleHome db={db} m={m} shop={shop} hi={hi} />;
}

async function OwnerHome({ db, m, shop, hi }: { db: Db; m: Member; shop: ShopData; hi: string }) {
  const { model } = shop;
  const r = model.result;
  const targets = await targetsOf(db, m.locationId, shop.values);
  const team = await teamOf(db, m.orgId);
  const broken = shop.conns.filter((c) => c.status === "needs_reconnect");
  const stalled = team.filter((t) => t.oldestUnopenedDays != null && t.oldestUnopenedDays >= 7);
  // Same numbers as the shop TV (lib/tv/production.ts): production_target or monthly ROs × average RO.
  const p = await productionFor(db, m.locationId, shop.profile);
  const monthTarget = p.target;
  const pace = p.pace;
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-title font-medium">{hi}</h1>
        <p className="mt-1 text-muted">Here is where {m.locationName} stands and what to work on today.</p>
        <SampleNotice className="mt-2" />
      </header>

      <section className="grid gap-6 rounded-card bg-ink p-5 text-white on-ink md:grid-cols-2 md:p-7">
        <div>
          <div className="text-sm text-muted-dark">Overall score</div>
          <div className="flex flex-wrap items-end gap-3">
            <span className="tabular text-[4.5rem] font-medium leading-none tracking-[-0.05em]">{r.overall ?? "–"}</span>
            {r.level && <span className="mb-2 rounded-full bg-green px-3 py-1 text-sm font-medium text-ink">{model.earned?.earned ?? r.level.name}</span>}
            {r.provisional && <Chip tone="warn" className="mb-2">Provisional</Chip>}
          </div>
          {r.overall != null && <Ladder score={r.overall} />}
          <p className="mt-4">
            {model.toNext && (
              <b>
                {model.toNext.points} points to {model.toNext.level}.{" "}
              </b>
            )}
            {model.pulse && (
              <span className={model.pulse.delta >= 0 ? "text-green" : "text-[#ff8a65]"}>
                {model.pulse.delta >= 0 ? "▲" : "▼"} {Math.abs(model.pulse.delta)} pts
              </span>
            )}
            {model.pulse && <span className="text-muted-dark"> in the last 30 days.</span>}
          </p>
          {r.gatesApplied.length > 0 && <p className="mt-2 text-sm text-[#ff8a65]">Held back by a safety gate: {r.gatesApplied.join("; ")}.</p>}
          <p className="mt-2 text-sm text-muted-dark">Your level is earned: it takes 2 weeks above the line to move up and 4 weeks well below it to drop.</p>
        </div>
        <div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-sm text-muted-dark">Leaking about (estimate)</span>
            {m.caps.has("insights") && (
              <Link href="/dashboard/insights" className="text-sm text-green underline underline-offset-2">
                See all leaks
              </Link>
            )}
          </div>
          <div className="tabular text-[2.5rem] font-medium tracking-[-0.03em]">
            {money(Math.round(model.leakTotal / 100) * 100)}
            <span className="text-lg text-muted-dark"> a month</span>
          </div>
          <ol className="mt-2">
            {model.leaks.slice(0, 5).map((l, i) => {
              const hidden = i > 0 && !m.paid;
              return (
                <li key={l.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 border-t border-ink-3 py-2.5">
                  <span className={hidden ? "select-none blur-[6px]" : undefined} aria-hidden={hidden || undefined}>
                    {i + 1}. {l.name}
                    <span className="block text-sm text-muted-dark">{l.ownerLabel}</span>
                  </span>
                  <b className={hidden ? "select-none blur-[6px]" : "tabular"} aria-hidden={hidden || undefined}>
                    {money(l.monthly)}/mo
                  </b>
                </li>
              );
            })}
          </ol>
          {!m.paid && model.leaks.length > 1 && <p className="mt-2 text-sm text-green">The free scorecard shows your top leak. Start the free trial to see the rest and get a plan for each.</p>}
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <Card>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <H2>This month&apos;s production</H2>
            <span className="text-sm text-muted">
              Day {p.workDay} of {p.workDays} work days
            </span>
          </div>
          <div className="mt-2 flex flex-wrap gap-8">
            <div>
              <div className="tabular text-[1.75rem] font-medium">{money(p.delivered)}</div>
              <div className="text-sm text-muted">delivered{monthTarget ? ` of ${money(monthTarget)}` : ""}</div>
            </div>
            <div>
              <div className="tabular text-[1.75rem] font-medium">{p.deliveredCars}</div>
              <div className="text-sm text-muted">cars delivered</div>
            </div>
          </div>
          {monthTarget && (
            <>
              <div className="relative mt-4 h-3 rounded-full bg-mist">
                <div className="h-full rounded-full bg-green" style={{ width: `${Math.min(100, (p.delivered / monthTarget) * 100)}%` }} />
                <i className="absolute -top-1.5 h-6 w-[3px] rounded bg-ink" style={{ left: `${(p.workDay / p.workDays) * 100}%` }} title="Where you should be today" />
              </div>
              {pace != null && (
                <p className="mt-2 text-sm">
                  <b>On pace for {money(pace)}</b>
                  {pace < monthTarget ? `, ${money(monthTarget - pace)} short.` : ", ahead of target."} The marker is where you should be today.
                </p>
              )}
            </>
          )}
          <p className="mt-1 text-sm text-muted">
            {p.gap != null && p.gap > 0 && p.cars.length > 0 && `${p.cars.length} open repair orders worth ${money(p.carsTotal)} can close the gap. `}
            {m.caps.has("plan_edit") && (
              <Link href="/dashboard/tv" className="underline underline-offset-2">
                Put it on the shop TV
              </Link>
            )}
          </p>
          {p.sample && <SampleTag wrap className="mt-2" label="Sample production until the management system is connected" />}
        </Card>
        <Card>
          <div className="flex items-baseline justify-between gap-2">
            <H2>Targets</H2>
            <Link href="/dashboard/plan" className="text-sm underline underline-offset-2">
              Action plan
            </Link>
          </div>
          <Gate paid={m.paid} title="Targets come with C-Suite" body="Each target gets an owner, a lesson and a dollar value.">
            {targets.length ? (
              <ul className="mt-2 space-y-4">
                {targets.map((t) => (
                  <li key={t.id}>
                    <div className="flex justify-between gap-2">
                      <span>
                        <b className="font-medium">{t.name}</b>{" "}
                        <span className="text-sm text-muted">
                          {t.fromText} → {t.toText}
                        </span>
                      </span>
                      <span className="tabular text-sm">{t.nowText}</span>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-mist">
                      <div className="h-full rounded-full bg-green" style={{ width: `${t.pct}%` }} />
                    </div>
                    <div className="mt-1 text-sm text-muted">
                      {t.owner}
                      {t.monthly > 0 && ` · worth ${money(t.monthly)}/mo`}
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-muted">No targets yet. Pick up to three on the action plan.</p>
            )}
          </Gate>
        </Card>
      </section>

      {(broken.length > 0 || model.missingFeeds.length > 0 || stalled.length > 0) && (
        <section>
          <H2 className="mb-3">Needs attention</H2>
          <div className="grid gap-3 md:grid-cols-3">
            {broken.map((c) => (
              <div key={c.provider} className="rounded-card bg-[#fff4d6] p-4">
                <b className="text-[#7a5300]">{findProvider(c.provider)?.name ?? c.provider} needs reconnecting</b>
                <p className="mt-1 text-sm">Numbers from it are frozen until it syncs again.</p>
                <Link href="/onboarding/connect" className={buttonClass({ variant: "secondary", className: "mt-3" })}>
                  Reconnect
                </Link>
              </div>
            ))}
            {model.missingFeeds.length > 0 && (
              <MistCard className="p-4">
                <b>Some areas aren&apos;t scored yet</b>
                <p className="mt-1 text-sm">Connect {model.missingFeeds.join(", ")} to score them. Your overall score uses the areas we can see.</p>
                <Link href="/onboarding/connect" className={buttonClass({ variant: "secondary", className: "mt-3" })}>
                  Connect
                </Link>
              </MistCard>
            )}
            {stalled.map((t) => (
              <div key={t.personId} className="rounded-card bg-[#fbe9e3] p-4">
                <b className="text-alert">{t.name.split(" ")[0]} hasn&apos;t opened a lesson</b>
                <p className="mt-1 text-sm">Assigned {t.oldestUnopenedDays} days ago.</p>
                <Link href="/dashboard/team" className={buttonClass({ variant: "secondary", className: "mt-3" })}>
                  See team
                </Link>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

async function RoleHome({ db, m, shop, hi }: { db: Db; m: Member; shop: ShopData; hi: string }) {
  const r = shop.model.result;
  const all = await targetsOf(db, m.locationId, shop.values);
  const cfgRole = m.role === "front_desk" ? "frontdesk" : m.role === "painter" ? "tech" : m.role;
  const mine = all.filter((t) => t.ownerPersonId === m.person.id || t.ownerRole === cfgRole);
  const lessons = await lessonsOf(db, m.person.id);
  const open = lessons.filter((l) => !l.completed_at);
  const listKey = ROLE_WORKLIST[m.role];
  const list = listKey ? SAMPLE_WORKLISTS[listKey] : null;
  const tiles = tilesFor(m.role, shop.values);
  const TITLE: Record<string, string> = {
    manager: "Morning production meeting",
    estimator: "Your estimates today",
    parts: "Parts today",
    front_desk: "Updates due today",
    bookkeeper: "Books and billing",
    tech: "Your hours",
    painter: "Your hours",
  };
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-title font-medium">{TITLE[m.role] ?? hi}</h1>
        <p className="mt-1 flex flex-wrap items-center gap-2 text-muted">
          {hi}.
          {r.level && (
            <Chip tone="ok">
              {m.locationName} is {r.level.name} · {r.overall}
            </Chip>
          )}
        </p>
      </header>
      <Gate paid={m.paid} canUpgrade={m.caps.has("billing")} title="Team screens come with C-Suite" body="On the free scorecard only the owner signs in. Ask the owner to start the free trial to turn on your screen.">
        <div className="space-y-6">
          {m.role !== "tech" && m.role !== "painter" && <Tiles tiles={tiles} />}
          {list && <WorkListCard list={list} />}
          {mine.length > 0 && (
            <section>
              <H2 className="mb-3">{mine.length > 1 ? "Your targets" : "Your target"}</H2>
              <div className="grid gap-4 lg:grid-cols-2">
                {mine.map((t) => (
                  <TargetCard key={t.id} t={t} canEdit showDollars={m.caps.has("shop_dollars")} />
                ))}
              </div>
            </section>
          )}
          {open.length > 0 ? (
            <MistCard>
              <H2>Your lessons</H2>
              <ul className="mt-2 space-y-1">
                {open.slice(0, 3).map((l) => (
                  <li key={l.id}>{l.title}</li>
                ))}
              </ul>
              <Link href="/dashboard/lessons" className="mt-2 inline-block text-sm underline underline-offset-2">
                All lessons
              </Link>
            </MistCard>
          ) : (
            <Empty title="No lessons assigned">When one of your numbers needs work, the matching lesson shows up here.</Empty>
          )}
        </div>
      </Gate>
    </div>
  );
}
