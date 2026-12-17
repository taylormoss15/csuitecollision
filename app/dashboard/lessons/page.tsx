import { Card, Chip, PageTitle } from "@/components/app/ui";
import { Empty, fmtDay } from "@/components/dashboard-app/parts";
import { requireMember } from "@/lib/dashboard/context";
import { lessonsOf } from "@/lib/dashboard/service";

export const metadata = { title: "My lessons" };

const PROVIDER: Record<string, string> = { csuite: "C Suite", collision_advice: "Collision Advice", icar: "I-CAR" };

/** Lessons assigned to the signed-in person when one of their numbers turned red. */
export default async function Lessons() {
  const { db, m } = await requireMember();
  const lessons = await lessonsOf(db, m.person.id);
  return (
    <div>
      <PageTitle title="My lessons" lede="When a number you own needs work, the matching lesson lands here. We watch that number for 30 days after you finish." />
      {lessons.length ? (
        <Card>
          <ul className="divide-y divide-line">
            {lessons.map((l) => (
              <li key={l.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <span>
                  <b className="font-medium">{l.title}</b>
                  <span className="block text-sm text-muted">
                    {PROVIDER[l.provider] ?? l.provider} · assigned {fmtDay(l.assigned_at)}
                  </span>
                </span>
                {l.completed_at ? <Chip tone="ok">Done {fmtDay(l.completed_at)}</Chip> : l.opened_at ? <Chip tone="warn">In progress</Chip> : <Chip tone="wait">Not started</Chip>}
              </li>
            ))}
          </ul>
        </Card>
      ) : (
        <Empty title="No lessons yet">You&apos;ll see one here when a number you own needs work.</Empty>
      )}
    </div>
  );
}
