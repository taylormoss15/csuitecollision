import { Card, Chip, H2, PageTitle } from "@/components/app/ui";
import { buttonClass } from "@/components/ui/Button";
import { InviteForm } from "@/components/onboarding/InviteForm";
import { requireMember } from "@/lib/dashboard/context";
import { teamOf } from "@/lib/dashboard/service";
import { recentActivity } from "@/lib/activity";
import { CAP_LABEL, GRANTABLE, ROLE_DEFAULTS, ROLE_NAME, isRole } from "@/lib/access";
import { fmtDay } from "@/components/dashboard-app/parts";
import { saveAccess } from "../actions";

export const metadata = { title: "Team" };

const KIND: Record<string, string> = {
  login: "signed in",
  invite_accepted: "accepted the invite",
  invite_sent: "was invited",
  lesson_assigned: "was assigned a lesson",
  lesson_completed: "finished a lesson",
  target_set: "set a target",
  plan_step_done: "ticked off a plan step",
  plan_step_reopened: "reopened a plan step",
  access_changed: "changed someone's access",
  help_requested: "asked for an introduction",
  morning_email_sent: "was sent the morning email",
  connection_broken: "a connection stopped syncing",
};

/** People, their roles and lesson status; the owner can switch on extra access per person. */
export default async function Team() {
  const { db, m } = await requireMember("team_numbers");
  const [team, activity] = await Promise.all([teamOf(db, m.orgId), recentActivity(db, { orgId: m.orgId, limit: 15 })]);
  const manage = m.caps.has("team_manage");
  return (
    <div className="space-y-6">
      <PageTitle
        title="Team"
        lede="Each person sees their own numbers and lessons. Owners and managers see everyone's. The shop TV celebrates wins and never shows a person's miss."
      />
      <Card>
        <H2>People</H2>
        <ul className="mt-2 divide-y divide-line">
          {team.map((t) => {
            const base = isRole(t.role) ? ROLE_DEFAULTS[t.role] : [];
            return (
              <li key={t.membershipId} className="py-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <b className="font-medium">{t.name}</b>{" "}
                    <span className="text-sm text-muted">{isRole(t.role) ? ROLE_NAME[t.role] : t.role}</span>
                    <div className="text-sm text-muted">
                      {t.pending ? "Invited, hasn't signed in yet" : `Last seen ${fmtDay(t.lastSeen!)}`}
                      {" · "}
                      {t.lessonsDone} of {t.lessonsDone + t.lessonsOpen} lessons done
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {t.oldestUnopenedDays != null && t.oldestUnopenedDays >= 7 && <Chip tone="bad">Lesson unopened {t.oldestUnopenedDays} days</Chip>}
                    {t.grants.length > 0 && <Chip tone="ok">+{t.grants.length} extra access</Chip>}
                  </div>
                </div>
                {manage && t.role !== "owner" && (
                  <details className="mt-2">
                    <summary className="min-h-11 cursor-pointer py-2 text-sm underline underline-offset-2">Access for {t.name.split(" ")[0]}</summary>
                    <form action={saveAccess} className="mt-1 rounded-card bg-mist p-4">
                      <input type="hidden" name="membership" value={t.membershipId} />
                      <p className="text-sm text-muted">Their role gives them the ticked items. Switch on extras for this person only.</p>
                      <ul className="mt-2 grid gap-1 sm:grid-cols-2">
                        {GRANTABLE.map((c) => {
                          const fromRole = base.includes(c);
                          return (
                            <li key={c}>
                              <label className="flex min-h-11 items-center gap-3">
                                <input
                                  type="checkbox"
                                  name="grant"
                                  value={c}
                                  defaultChecked={fromRole || t.grants.includes(c)}
                                  disabled={fromRole}
                                  className="size-5 accent-[#306b20]"
                                />
                                <span className={fromRole ? "text-muted" : undefined}>
                                  {CAP_LABEL[c]}
                                  {fromRole && " (from role)"}
                                </span>
                              </label>
                            </li>
                          );
                        })}
                      </ul>
                      <button className={buttonClass({ variant: "primary", className: "mt-3" })}>Save access</button>
                    </form>
                  </details>
                )}
              </li>
            );
          })}
        </ul>
      </Card>

      {m.role === "owner" && (
        <Card>
          <H2>Invite someone</H2>
          <p className="text-sm text-muted">They get a sign-in link by email and land on the screen for their role.</p>
          <InviteForm domain={m.emailDomain} roles={["manager"]} />
        </Card>
      )}

      <Card>
        <H2>Activity</H2>
        <p className="text-sm text-muted">Every email, sign-in, lesson and change is logged.</p>
        <ul className="mt-2 divide-y divide-line">
          {activity.map((a) => (
            <li key={a.id} className="py-2 text-sm">
              <span className="text-muted">{fmtDay(a.at)} · </span>
              {a.person_name ?? a.person_email ?? "System"} {KIND[a.kind] ?? a.kind.replaceAll("_", " ")}
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
