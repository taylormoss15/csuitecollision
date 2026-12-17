"use client";
import { startTransition, useActionState, useEffect, useRef } from "react";
import { addEventAction } from "@/app/scorecard/actions";
import type { FormState } from "@/app/onboarding/actions";
import { EVENT_KINDS } from "@/lib/events";
import { Field, inputClass } from "@/components/app/ui";
import { Button } from "@/components/ui/Button";

/** Log something that explains a bump or dip: hail, a lost DRP, a new dealer partner. */
export function EventForm({ today }: { today: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(addEventAction, undefined);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) form.current?.reset();
  }, [state]);
  return (
    <details className="mt-4 rounded-control border border-line">
      <summary className="cursor-pointer px-3 py-2.5 text-sm font-medium">Add an event to the chart</summary>
      <form
        ref={form}
        className="grid gap-3 border-t border-line p-3 sm:grid-cols-[10rem_14rem_1fr_auto] sm:items-end"
        onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          startTransition(() => action(fd));
        }}
      >
        <Field label="Date" error={state?.errors?.on}>
          <input type="date" name="on" max={today} defaultValue={today} required className={inputClass} />
        </Field>
        <Field label="What happened" error={state?.errors?.kind}>
          <select name="kind" required defaultValue="" className={inputClass}>
            <option value="" disabled>
              Pick one
            </option>
            {EVENT_KINDS.map((k) => (
              <option key={k.id} value={k.id}>
                {k.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Note (optional)" error={state?.errors?.note}>
          <input name="note" maxLength={120} placeholder="Closed 3 days" className={inputClass} />
        </Field>
        <Button type="submit" variant="primary" disabled={pending}>
          {pending ? "Adding…" : "Add"}
        </Button>
        {state?.message && (
          <p role="status" className="text-sm text-green-dark sm:col-span-4">
            {state.message}
          </p>
        )}
      </form>
    </details>
  );
}
