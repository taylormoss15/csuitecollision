"use client";
import { useActionState, useState } from "react";
import { addLocationsAction, requestPartnerCallAction, saveBusiness, startAccount, type FormState } from "@/app/onboarding/actions";
import { Button } from "@/components/ui/Button";
import { Field, inputClass } from "@/components/app/ui";
import { cn } from "@/lib/cn";

const KINDS = [
  { id: "shop", title: "One shop", text: "I run a single location." },
  { id: "mso", title: "Multiple locations", text: "I run 2 or more shops (MSO)." },
  { id: "partner", title: "I'm with a partner", text: "Paint company, insurer, consultant or vendor helping shops." },
] as const;

export function BusinessForm({
  signedIn,
  initial,
}: {
  signedIn: boolean;
  initial: { kind: string; businessName: string; name: string; email: string } | null;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(signedIn ? saveBusiness : startAccount, undefined);
  const [kind, setKind] = useState(initial?.kind ?? "shop");
  const e = state?.errors ?? {};
  return (
    <form action={action} className="space-y-6" noValidate>
      <fieldset>
        <legend className="mb-3 text-sm font-medium">What best describes you?</legend>
        <div className="grid gap-3 md:grid-cols-3">
          {KINDS.map((k) => (
            <label
              key={k.id}
              className={cn(
                "flex cursor-pointer flex-col gap-1 rounded-card border p-4 transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink",
                kind === k.id ? "border-ink bg-mist shadow-[inset_0_0_0_1px_var(--color-ink)]" : "border-line hover:border-line-strong",
              )}
            >
              <input type="radio" name="kind" value={k.id} checked={kind === k.id} onChange={() => setKind(k.id)} className="sr-only" />
              <b>{k.title}</b>
              <span className="text-sm text-muted">{k.text}</span>
            </label>
          ))}
        </div>
        {e.kind && <p className="mt-2 text-sm text-alert">{e.kind}</p>}
      </fieldset>

      <div className="grid max-w-3xl gap-4 md:grid-cols-2">
        <Field label={kind === "partner" ? "Company name" : kind === "mso" ? "Group name" : "Shop name"} error={e.businessName}>
          <input name="businessName" defaultValue={initial?.businessName} className={inputClass} autoComplete="organization" required />
        </Field>
        {!signedIn && (
          <>
            <Field label="Your name" error={e.name}>
              <input name="name" defaultValue={initial?.name} className={inputClass} autoComplete="name" required />
            </Field>
            <Field label="Work email" error={e.email} hint="We email you a sign-in link. No password, ever.">
              <input name="email" type="email" defaultValue={initial?.email} className={inputClass} autoComplete="email" required />
            </Field>
          </>
        )}
      </div>

      {state?.message && (
        <p role="status" className="max-w-3xl rounded-card bg-green-soft p-3 text-green-dark">
          {state.message}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={pending} arrow>
          {signedIn ? (kind === "partner" ? "Save" : "Save and continue") : "Create my account"}
        </Button>
        {!signedIn && <span className="text-sm text-muted">Already started? Sign in from the top right.</span>}
      </div>
    </form>
  );
}

export function MsoUpload() {
  const [state, action, pending] = useActionState<FormState, FormData>(addLocationsAction, undefined);
  return (
    <form action={action} className="mt-6 space-y-3">
      <Field label="Locations spreadsheet (CSV)" hint="Columns: name, address, management system, manager name, manager email. A header row is fine.">
        <input type="file" name="file" accept=".csv,text/csv" className="block text-sm" />
      </Field>
      <Field label="Or paste rows" error={state?.errors?.csv}>
        <textarea
          name="csv"
          rows={4}
          className={cn(inputClass, "font-mono text-sm")}
          placeholder={"North, 12 Main St, CCC ONE, Dana Ortiz, dana@yourgroup.com\nSouth, 40 Oak Ave, Mitchell, Kim Park, kim@yourgroup.com"}
        />
      </Field>
      {state?.message && (
        <p role="status" className={cn("text-sm", state.ok ? "text-green-dark" : "text-alert")}>
          {state.message}
        </p>
      )}
      <Button type="submit" variant="secondary" disabled={pending}>
        Add locations and invite managers
      </Button>
    </form>
  );
}

export function PartnerCall({ requested }: { requested: boolean }) {
  const [pending, setPending] = useState(false);
  if (requested) return <p className="mt-4 rounded-card bg-green-soft p-3 text-green-dark">Thanks. We&apos;ll email you to book a call.</p>;
  return (
    <Button
      className="mt-4"
      disabled={pending}
      onClick={async () => {
        setPending(true);
        await requestPartnerCallAction();
      }}
    >
      Book a call
    </Button>
  );
}
