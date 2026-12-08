import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * Visibly marks content that has not been confirmed by the business.
 * Search the codebase for <Placeholder to find everything awaiting approval.
 */
export function Placeholder({ children, className, label = "Placeholder" }: { children: ReactNode; className?: string; label?: string }) {
  return (
    <span
      className={cn(
        "block rounded-control border border-dashed border-line-strong bg-mist/60 px-3.5 py-3 text-[0.9375rem] leading-relaxed text-muted",
        className,
      )}
    >
      <span className="mb-1 block font-mono text-[0.6875rem] tracking-[0.12em] text-ink">{label.toUpperCase()}</span>
      {children}
    </span>
  );
}
