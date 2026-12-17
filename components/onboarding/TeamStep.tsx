import type { Db } from "@/lib/db";
import { listInvites, roleLabel, type Ctx } from "@/lib/onboarding/service";
import { Card, Chip, H2, PageTitle } from "@/components/app/ui";
import { SampleTag } from "@/components/ui/SampleTag";
import { StepNav } from "./StepNav";
import { InviteForm } from "./InviteForm";

/** A day with C Suite: what each role sees. Copy is illustrative (sample shop numbers). */
const DAY: [string, string, string, string[]][] = [
  ["6:45 AM", "Owner", "Morning email", ["GP$ this month: $187,400 · target $214,000", "Pulse: down 2 pts this week, mostly touch time", "Top leak: parts margin, $21,170/mo", "One decision: approve Saturday overtime in paint?"]],
  ["7:30 AM", "Manager", "Production meeting", ["11 cars stalled: 5 parts, 3 approval, 2 sublet, 1 tech", "Touch time 2.6 hrs/day · target 3.2", "3 cars at risk of missing their promise date"]],
  ["9:00 AM", "Estimator", "Estimate checker", ["2021 pickup: 3 operations missing, $412", "Pre-repair scan, cavity wax, test-fit bumper", "Lock the blueprint once they're added"]],
  ["11:00 AM", "Parts", "Parts desk", ["$6,850 in credits over 30 days", "2 back orders will stall cars on Thursday", "1 part ordered off an unlocked estimate"]],
  ["2:00 PM", "Front desk", "Updates due today", ["9 customer updates due, 6 sent", "4 unsold estimates to follow up", "Review request queued for 3 deliveries"]],
  ["4:30 PM", "Techs", "Hours today", ["You: 8.4 hrs produced · target 8.0", "Shop: 54 hrs · target 60"]],
  ["Weekly", "Everyone", "Mike's lessons", ["Post-production supplements turned red", "“Full teardown and blueprinting” assigned to both estimators", "We check the number again in 30 days"]],
];

const DEFAULT_ROLES = ["manager", "estimator", "estimator", "parts", "front_desk", "painter", "tech", "tech", "tech", "bookkeeper"];

export async function TeamStep({ ctx, db }: { ctx: Ctx; db: Db }) {
  const invites = (await listInvites(db, ctx.orgId)).filter((i) => !i.location_id || i.location_id === ctx.locationId);
  return (
    <>
      <PageTitle title="A day with C Suite" lede="Everyone sees only their own numbers, a few times a day. Scroll through a day at a shop, then add your team." />
      <div className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-3" tabIndex={0} aria-label="A day at a sample shop">
        {DAY.map(([t, who, what, lines]) => (
          <article key={t + who} className="w-[280px] shrink-0 snap-start rounded-card bg-mist p-4">
            <div className="text-sm text-muted">
              {t} · {who}
            </div>
            <h3 className="mt-1 font-medium">{what}</h3>
            <div className="mt-3 space-y-1.5 rounded-control bg-ink p-3 text-sm text-white">
              {lines.map((l) => (
                <div key={l}>{l}</div>
              ))}
            </div>
          </article>
        ))}
      </div>
      <SampleTag />

      <Card className="mt-8">
        <H2>Add your team</H2>
        <p className="mt-1 max-w-3xl text-sm text-muted">
          {ctx.emailDomain ? "We've filled in your business email domain; just add the first part. " : ""}
          Each person gets an email with their username and a one-click sign-in link (no password to remember). The link opens straight to
          their role&apos;s view, and they can ask for a new link any time. Do this now while we crunch your numbers, or come back later.
        </p>
        {invites.length > 0 && (
          <ul className="mt-4 divide-y divide-line rounded-control border border-line">
            {invites.map((i) => (
              <li key={i.id} className="flex flex-wrap items-center gap-3 px-3 py-2 text-sm">
                <span className="font-medium">{i.name || i.email}</span>
                <span className="text-muted">{i.email}</span>
                <span className="text-muted">{roleLabel(i.role)}</span>
                <span className="ml-auto">{i.accepted_at ? <Chip tone="ok">Signed in</Chip> : <Chip tone="wait">Invite sent</Chip>}</span>
              </li>
            ))}
          </ul>
        )}
        <InviteForm domain={ctx.emailDomain} roles={DEFAULT_ROLES.slice(0, Math.max(3, 10 - invites.length))} />
      </Card>
      <StepNav step="team" />
    </>
  );
}
