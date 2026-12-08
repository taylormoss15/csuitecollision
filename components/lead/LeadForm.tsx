"use client";

import { useId, useState, type FormEvent } from "react";
import { Check, CircleAlert } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { locationOptions, validateLead, type LeadErrors, type LeadInput, type LeadResponse } from "@/lib/lead";

type Status = "idle" | "submitting" | "received" | "not_configured" | "error";

const empty: LeadInput = { name: "", shopName: "", email: "", locations: "" };

export function LeadForm({ source, onDone }: { source: string; onDone: () => void }) {
  const [values, setValues] = useState<LeadInput>(empty);
  const [errors, setErrors] = useState<LeadErrors>({});
  const [touched, setTouched] = useState(false);
  const [status, setStatus] = useState<Status>("idle");
  const id = useId();

  function update<K extends keyof LeadInput>(key: K, value: LeadInput[K]) {
    const next = { ...values, [key]: value };
    setValues(next);
    if (touched) setErrors(validateLead(next));
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setTouched(true);
    const found = validateLead(values);
    setErrors(found);
    const firstInvalid = Object.keys(found)[0];
    if (firstInvalid) {
      document.getElementById(`${id}-${firstInvalid}`)?.focus();
      return;
    }

    setStatus("submitting");
    try {
      const res = await fetch("/api/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, source }),
      });
      const data = (await res.json().catch(() => ({ status: "error" }))) as LeadResponse;
      if (data.status === "invalid") {
        setErrors(data.errors);
        setStatus("idle");
      } else {
        setStatus(data.status);
      }
    } catch {
      setStatus("error");
    }
  }

  if (status === "received") {
    return (
      <div role="status" className="pt-2">
        <span className="mb-5 inline-flex size-10 items-center justify-center rounded-control bg-green">
          <Check className="size-5" aria-hidden="true" />
        </span>
        <h2 id="lead-title" className="text-title font-medium">
          Thanks, {values.name.trim().split(" ")[0]}.
        </h2>
        <p id="lead-desc" className="mt-3 text-muted">
          We&apos;ve got your request for {values.shopName.trim()}. We&apos;ll be in touch about your free scorecard.
        </p>
        <Button className="mt-8 w-full" size="lg" onClick={onDone}>
          Done
        </Button>
      </div>
    );
  }

  return (
    <form noValidate onSubmit={onSubmit}>
      <h2 id="lead-title" className="pr-10 text-title font-medium">
        Get your free shop scorecard
      </h2>
      <p id="lead-desc" className="mt-3 text-[0.9375rem] leading-relaxed text-muted">
        See where your shop stands and where you could improve. It takes about a minute.
      </p>

      <div className="mt-7 grid gap-4">
        <Field id={`${id}-name`} label="Your name" error={errors.name}>
          <input
            id={`${id}-name`}
            autoComplete="name"
            value={values.name}
            onChange={(e) => update("name", e.target.value)}
            {...aria(`${id}-name`, errors.name)}
            className={inputClass(errors.name)}
          />
        </Field>
        <Field id={`${id}-shopName`} label="Shop name" error={errors.shopName}>
          <input
            id={`${id}-shopName`}
            autoComplete="organization"
            value={values.shopName}
            onChange={(e) => update("shopName", e.target.value)}
            {...aria(`${id}-shopName`, errors.shopName)}
            className={inputClass(errors.shopName)}
          />
        </Field>
        <Field id={`${id}-email`} label="Work email" error={errors.email}>
          <input
            id={`${id}-email`}
            type="email"
            inputMode="email"
            autoComplete="email"
            value={values.email}
            onChange={(e) => update("email", e.target.value)}
            {...aria(`${id}-email`, errors.email)}
            className={inputClass(errors.email)}
          />
        </Field>

        <fieldset aria-describedby={errors.locations ? `${id}-locations-error` : undefined}>
          <legend className="mb-2 text-sm font-medium">Number of locations</legend>
          <div className="grid grid-cols-4 gap-2">
            {locationOptions.map((opt, i) => (
              <label key={opt} className="relative">
                <input
                  id={i === 0 ? `${id}-locations` : undefined}
                  type="radio"
                  name="locations"
                  value={opt}
                  checked={values.locations === opt}
                  onChange={() => update("locations", opt)}
                  aria-invalid={errors.locations ? true : undefined}
                  className="peer sr-only"
                />
                <span
                  className={cn(
                    "flex h-11 cursor-pointer items-center justify-center rounded-control font-mono text-sm transition-[box-shadow,background-color] duration-150",
                    "shadow-[inset_0_0_0_1px_var(--color-line-strong)] hover:shadow-[inset_0_0_0_1px_var(--color-ink)]",
                    "peer-checked:bg-ink peer-checked:text-white peer-checked:shadow-none",
                    "peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink",
                    errors.locations && "shadow-[inset_0_0_0_1px_var(--color-alert)]",
                  )}
                >
                  {opt}
                </span>
              </label>
            ))}
          </div>
          {errors.locations && <ErrorText id={`${id}-locations-error`}>{errors.locations}</ErrorText>}
        </fieldset>
      </div>

      <div aria-live="polite">
        {status === "not_configured" && (
          <Notice>
            Your details look good, but our sign-up system isn&apos;t connected yet, so{" "}
            <strong className="font-medium text-ink">nothing was sent</strong>. Please try again soon.
          </Notice>
        )}
        {status === "error" && <Notice>Something went wrong and your request wasn&apos;t sent. Please try again.</Notice>}
      </div>

      <Button type="submit" size="lg" arrow className="mt-7 w-full" disabled={status === "submitting"}>
        {status === "submitting" ? "Sending…" : "Get my free scorecard"}
      </Button>
    </form>
  );
}

function aria(id: string, error?: string) {
  return {
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error ? `${id}-error` : undefined,
    required: true,
  } as const;
}

function inputClass(error?: string) {
  return cn(
    "h-11 w-full rounded-control bg-white px-3.5 text-base text-ink outline-none transition-shadow duration-150",
    "shadow-[inset_0_0_0_1px_var(--color-line-strong)] hover:shadow-[inset_0_0_0_1px_#b9bfb5] focus:shadow-[inset_0_0_0_1.5px_var(--color-ink)]",
    error && "shadow-[inset_0_0_0_1px_var(--color-alert)] hover:shadow-[inset_0_0_0_1px_var(--color-alert)]",
  );
}

function Field({ id, label, error, children }: { id: string; label: string; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-medium">
        {label}
      </label>
      {children}
      {error && <ErrorText id={`${id}-error`}>{error}</ErrorText>}
    </div>
  );
}

function ErrorText({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <p id={id} className="mt-1.5 flex items-center gap-1.5 text-[0.8125rem] text-alert">
      <CircleAlert className="size-3.5 shrink-0" aria-hidden="true" />
      {children}
    </p>
  );
}

function Notice({ children }: { children: React.ReactNode }) {
  return (
    <p className="mt-6 rounded-control bg-mist px-4 py-3 text-sm leading-relaxed text-muted">{children}</p>
  );
}
