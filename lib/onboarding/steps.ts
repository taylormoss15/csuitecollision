/** Wizard steps, in order (Taylor, Dec 15: step 0 + 7 steps). */
export const STEPS = [
  { id: "business", label: "Your business" },
  { id: "connect", label: "Connect" },
  { id: "rank", label: "Where you rank" },
  { id: "team", label: "Your team" },
  { id: "found", label: "What we found" },
  { id: "trial", label: "Start free month" },
  { id: "targets", label: "First targets" },
  { id: "done", label: "You're set" },
] as const;

export type StepId = (typeof STEPS)[number]["id"];

export const isStep = (s: string): s is StepId => STEPS.some((x) => x.id === s);
export const stepIndex = (s: StepId) => STEPS.findIndex((x) => x.id === s);
export const nextStep = (s: StepId): StepId => STEPS[Math.min(stepIndex(s) + 1, STEPS.length - 1)].id;
export const prevStep = (s: StepId): StepId => STEPS[Math.max(stepIndex(s) - 1, 0)].id;
