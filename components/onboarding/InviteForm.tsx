"use client";
import { startTransition, useActionState, useEffect, useState } from "react";
import { sendInvitesAction, type FormState } from "@/app/onboarding/actions";
import { ROLE_OPTIONS } from "@/lib/onboarding/roles";
import { Button } from "@/components/ui/Button";
import { inputClass } from "@/components/app/ui";
import { cn } from "@/lib/cn";

/**
 * Team invite rows: name, email, role. The business email domain is filled in
 * on focus with the caret before the @, so most people only type a first name.
 */
export function InviteForm({ domain, roles }: { domain: string | null; roles: string[] }) {
  const blank = (role: string) => ({ name: "", email: "", role });
  const [rows, setRows] = useState(() => roles.map(blank));
  const [state, action, pending] = useActionState<FormState, FormData>(sendInvitesAction, undefined);
  const at = domain ? `@${domain}` : "";
  const set = (i: number, k: "name" | "email" | "role", v: string) => setRows((r) => r.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  // Clear the rows once every invite went out (rows with errors keep their values to fix).
  useEffect(() => {
    if (state?.ok) setRows(roles.map(blank));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  return (
    <form
      className="mt-4"
      onSubmit={(e) => {
        // Submit through the action without React's automatic form reset, so typed rows survive an error.
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => action(fd));
      }}
    >
      <div className="overflow-x-auto">
        <table className="w-full min-w-[620px] text-left text-sm">
          <thead className="text-muted">
            <tr>
              <th className="pb-2 pr-2 font-medium">Name</th>
              <th className="pb-2 pr-2 font-medium">Email</th>
              <th className="pb-2 font-medium">Role</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>
                <td className="py-1 pr-2">
                  <input
                    name="name"
                    aria-label={`Name, row ${i + 1}`}
                    placeholder="Name"
                    className={cn(inputClass, "py-2")}
                    autoComplete="off"
                    value={r.name}
                    onChange={(e) => set(i, "name", e.target.value)}
                  />
                </td>
                <td className="py-1 pr-2">
                  <input
                    name="email"
                    aria-label={`Email, row ${i + 1}`}
                    inputMode="email"
                    autoComplete="off"
                    placeholder={at ? `name${at}` : "name@yourshop.com"}
                    aria-invalid={!!state?.errors?.[`row${i}`]}
                    className={cn(inputClass, "py-2", state?.errors?.[`row${i}`] && "border-alert")}
                    value={r.email}
                    onChange={(e) => set(i, "email", e.target.value)}
                    onFocus={(e) => {
                      if (at && !r.email) {
                        const el = e.currentTarget;
                        el.value = at;
                        set(i, "email", at);
                        el.setSelectionRange(0, 0);
                      }
                    }}
                    onMouseUp={(e) => {
                      // Keep the caret before the @ when they click into a prefilled field.
                      const el = e.currentTarget;
                      if (at && el.value.endsWith(at) && (el.selectionStart ?? 0) > el.value.length - at.length) {
                        const end = el.value.length - at.length;
                        el.setSelectionRange(end, end);
                      }
                    }}
                    onBlur={() => {
                      if (r.email === at) set(i, "email", "");
                    }}
                  />
                  {state?.errors?.[`row${i}`] && <span className="text-xs text-alert">{state.errors[`row${i}`]}</span>}
                </td>
                <td className="py-1">
                  <select name="role" aria-label={`Role, row ${i + 1}`} value={r.role} onChange={(e) => set(i, "role", e.target.value)} className={cn(inputClass, "py-2")}>
                    {ROLE_OPTIONS.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={pending}>
          Send invites
        </Button>
        <Button variant="ghost" onClick={() => setRows((r) => [...r, blank("tech")])}>
          Add another person
        </Button>
        {(state?.message || state?.errors) && (
          <span role="status" className={cn("text-sm", state.ok ? "text-green-dark" : "text-alert")}>
            {state?.message ?? "Fix the rows marked above."}
          </span>
        )}
      </div>
    </form>
  );
}
