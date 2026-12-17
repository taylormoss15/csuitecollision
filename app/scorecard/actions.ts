"use server";
import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/onboarding/session";
import { addEvent, removeEvent, validateEvent } from "@/lib/event-store";
import type { FormState } from "@/app/onboarding/actions";

const str = (f: FormData, k: string, max = 200) => String(f.get(k) ?? "").slice(0, max);

export async function addEventAction(_: FormState, form: FormData): Promise<FormState> {
  const { db, ctx } = await requireCtx();
  const input = { on: str(form, "on", 10), kind: str(form, "kind", 40), note: str(form, "note", 120) };
  const errors = validateEvent(input);
  if (Object.keys(errors).length) return { errors };
  await addEvent(db, ctx, input);
  revalidatePath("/scorecard");
  return { ok: true, message: "Added to your chart." };
}

export async function removeEventAction(form: FormData) {
  const { db, ctx } = await requireCtx();
  await removeEvent(db, ctx, str(form, "id", 20));
  revalidatePath("/scorecard");
}
