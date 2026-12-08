"use client";

import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";
import { LeadProvider } from "@/components/lead/LeadProvider";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <LeadProvider>{children}</LeadProvider>
    </MotionConfig>
  );
}
