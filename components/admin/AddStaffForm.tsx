"use client";
import { useActionState } from "react";
import { addStaffAction } from "@/app/admin/actions";
import { Field, inputClass } from "@/components/app/ui";
import { Button } from "@/components/ui/Button";

export function AddStaffForm() {
  const [state, action, pending] = useActionState(addStaffAction, null);
  return (
    <form action={action} className="space-y-3">
      <Field label="Name">
        <input name="name" className={inputClass} autoComplete="off" />
      </Field>
      <Field label="Email">
        <input name="email" type="email" required className={inputClass} autoComplete="off" />
      </Field>
      <Button type="submit" disabled={pending}>
        Add to staff
      </Button>
      {state && (
        <p role="status" className={state.error ? "text-sm text-alert" : "text-sm text-green-dark"}>
          {state.error || "Added. They can sign in at /signin."}
        </p>
      )}
    </form>
  );
}
