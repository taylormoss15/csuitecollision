import type { Db } from "@/lib/db";
import { listLocations, type Ctx } from "@/lib/onboarding/service";
import { Card, Chip, H2, PageTitle } from "@/components/app/ui";
import { BusinessForm, MsoUpload, PartnerCall } from "./BusinessForms";

export async function BusinessStep({ ctx, db }: { ctx: Ctx | null; db: Db }) {
  const locations = ctx?.orgKind === "mso" ? await listLocations(db, ctx.orgId) : [];
  return (
    <>
      <PageTitle
        title="Tell us about your business"
        lede="This decides how we set you up. Multi-location groups get bulk onboarding and a group scoreboard."
      />
      <BusinessForm
        signedIn={!!ctx}
        initial={ctx ? { kind: ctx.orgKind, businessName: ctx.orgName, name: ctx.person.name ?? "", email: ctx.person.email } : null}
      />

      {ctx?.orgKind === "partner" && (
        <Card className="mt-6">
          <H2>Partner setup</H2>
          <p className="mt-2 text-muted">
            Partners (paint companies, insurers, consultants) get their own setup: we create your account and send your shops a branded
            invite. Shops always choose what you can see, and can take it back any time.
          </p>
          <PartnerCall requested={!!ctx.data.partnerCallRequested} />
        </Card>
      )}

      {ctx?.orgKind === "mso" && (
        <Card className="mt-6">
          <H2>Bulk onboarding</H2>
          <p className="mt-2 max-w-3xl text-muted">
            Set up every location at once. You connect the systems you run centrally on the next step; each location manager gets an
            invite to finish the rest (local phones, their team and their own &ldquo;where you rank&rdquo;).
          </p>
          <div className="mt-5 grid gap-4 md:grid-cols-3">
            <div className="rounded-card bg-mist p-4">
              <b>1. Add your locations</b>
              <p className="mt-1 text-sm text-muted">Upload a spreadsheet saved as CSV, or paste rows below.</p>
            </div>
            <div className="rounded-card bg-mist p-4">
              <b>2. Connect once for the group</b>
              <p className="mt-1 text-sm text-muted">
                CCC ONE enterprise covers every location. Group accounting (QuickBooks per entity, NetSuite, Sage Intacct) and payroll
                connect once. Pulling the location list from CCC enterprise comes with real CCC access.
              </p>
            </div>
            <div className="rounded-card bg-mist p-4">
              <b>3. Invite location managers</b>
              <p className="mt-1 text-sm text-muted">Each manager gets a one-click sign-in link to finish their location.</p>
            </div>
          </div>
          <MsoUpload />
          {locations.length > 0 && (
            <div className="mt-6 overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead className="text-muted">
                  <tr className="border-b border-line">
                    <th className="py-2 pr-3 font-medium">Location</th>
                    <th className="py-2 pr-3 font-medium">System</th>
                    <th className="py-2 pr-3 font-medium">Location manager</th>
                    <th className="py-2 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {locations.map((l) => (
                    <tr key={l.id} className="border-b border-line">
                      <td className="py-2 pr-3">{l.name}</td>
                      <td className="py-2 pr-3">{l.system ?? <span className="text-muted">Not set</span>}</td>
                      <td className="py-2 pr-3">{l.manager_email ?? <span className="text-muted">Add a manager</span>}</td>
                      <td className="py-2">
                        {l.connected ? (
                          <Chip tone="ok">Connected</Chip>
                        ) : l.invite_accepted ? (
                          <Chip tone="ok">Manager joined</Chip>
                        ) : l.manager_email ? (
                          <Chip tone="wait">Invite sent</Chip>
                        ) : (
                          <Chip tone="warn">Needs a manager</Chip>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="mt-2 text-sm text-muted">
                MSO pricing is per location. The first location in the list is the one you set up yourself in the next steps.
              </p>
            </div>
          )}
        </Card>
      )}
    </>
  );
}
