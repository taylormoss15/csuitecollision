import type { Metadata } from "next";
import { requireStaff, staffEmails } from "@/lib/admin/auth";
import { listStaff } from "@/lib/admin/service";
import { Card, H2, PageTitle } from "@/components/app/ui";
import { removeStaffAction } from "../actions";
import { AddStaffForm } from "@/components/admin/AddStaffForm";

export const metadata: Metadata = { title: "Staff" };

export default async function StaffPage() {
  const { db, person } = await requireStaff();
  const staff = await listStaff(db);
  const env = [...staffEmails()];
  return (
    <>
      <PageTitle title="Staff" lede="People who can open this admin console. They sign in with an emailed link like everyone else." />
      <div className="grid gap-5 md:grid-cols-2">
        <Card>
          <H2 className="mb-3">Staff</H2>
          <ul className="flex flex-col gap-2 text-[0.9375rem]">
            {env.map((e) => (
              <li key={e} className="border-b border-line pb-2">
                {e} <span className="text-sm text-muted">· set in STAFF_EMAILS</span>
              </li>
            ))}
            {staff.map((s) => (
              <li key={s.person_id} className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-2">
                <span>
                  {s.name ? `${s.name} · ` : ""}
                  {s.email} <span className="text-sm text-muted">· added {s.added_at}</span>
                </span>
                {s.person_id !== person.id && (
                  <form action={removeStaffAction}>
                    <input type="hidden" name="person" value={s.person_id} />
                    <button className="min-h-10 text-sm underline underline-offset-2">Remove</button>
                  </form>
                )}
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <H2 className="mb-3">Add someone</H2>
          <AddStaffForm />
        </Card>
      </div>
    </>
  );
}
