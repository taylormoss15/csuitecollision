"use client";
import { useActionState } from "react";
import { requestLink } from "./actions";
import { Button } from "@/components/ui/Button";
import { Field, inputClass } from "@/components/app/ui";

export function SignInForm() {
  const [state, action, pending] = useActionState(requestLink, null);
  return (
    <form action={action} className="mt-5 space-y-4">
      <Field label="Work email">
        <input name="email" type="email" required autoComplete="email" className={inputClass} />
      </Field>
      <Button type="submit" disabled={pending} arrow>
        Email me a sign-in link
      </Button>
      {state?.message && (
        <p role="status" className="text-sm">
          {state.message}
        </p>
      )}
    </form>
  );
}
