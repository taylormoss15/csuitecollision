import { Card, Chip, PageTitle } from "@/components/app/ui";
import { requireMember } from "@/lib/dashboard/context";
import { CAP_LABEL, ROLE_DEFAULTS, ROLE_NAME, ROLE_SUMMARY, type Cap, type MemberRole } from "@/lib/access";

export const metadata = { title: "Who sees what" };

const ORDER: MemberRole[] = ["owner", "regional", "manager", "bookkeeper", "estimator", "parts", "front_desk", "painter", "tech"];

/** Plain summary of each role's default access, and what this person has. */
export default async function Access() {
  const { m } = await requireMember();
  const mine = [...m.caps] as Cap[];
  return (
    <div className="space-y-6">
      <PageTitle title="Who sees what" lede="Each person signs in to a screen built for their job. The owner can switch on extra access for one person from the Team page." />
      <Card>
        <h2 className="font-medium">You ({ROLE_NAME[m.role]})</h2>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {mine.length ? mine.map((c) => <Chip key={c} tone={m.grants.includes(c) ? "ok" : "neutral"}>{CAP_LABEL[c]}{m.grants.includes(c) && " (extra)"}</Chip>) : <span className="text-muted">Your own numbers, lessons and the shop level.</span>}
        </div>
      </Card>
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left">
            <thead className="text-sm text-muted">
              <tr>
                <th className="border-b border-line py-2 font-medium">Role</th>
                <th className="border-b border-line py-2 font-medium">Sees</th>
                <th className="border-b border-line py-2 font-medium">Does here</th>
                <th className="border-b border-line py-2 font-medium">Beyond their own numbers</th>
              </tr>
            </thead>
            <tbody>
              {ORDER.map((r) => (
                <tr key={r} className="align-top">
                  <td className="border-b border-line py-3 pr-3 font-medium">{ROLE_NAME[r]}</td>
                  <td className="border-b border-line py-3 pr-3">{ROLE_SUMMARY[r].sees}</td>
                  <td className="border-b border-line py-3 pr-3">{ROLE_SUMMARY[r].does}</td>
                  <td className="border-b border-line py-3 text-sm text-muted">{ROLE_DEFAULTS[r].length ? ROLE_DEFAULTS[r].map((c) => CAP_LABEL[c]).join("; ") : "Nothing"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-sm text-muted">
          Rules for every role: people see their own numbers and the shop&apos;s level. Only owners and managers see everyone&apos;s numbers. Misses never go on
          the shop TV.
        </p>
      </Card>
    </div>
  );
}
