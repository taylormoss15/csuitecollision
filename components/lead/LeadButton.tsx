"use client";

import type { ComponentProps } from "react";
import { Button } from "@/components/ui/Button";
import { useLead } from "./LeadProvider";

/** Any button that opens the free "rank your shop" form. `source` records which CTA was used. */
export function LeadButton({ source, onClick, ...props }: ComponentProps<typeof Button> & { source: string }) {
  const { open } = useLead();
  return (
    <Button
      aria-haspopup="dialog"
      onClick={(e) => {
        onClick?.(e);
        open(source);
      }}
      {...props}
    />
  );
}
