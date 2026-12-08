import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export function Eyebrow({ children, className, onInk = false }: { children: ReactNode; className?: string; onInk?: boolean }) {
  return (
    <p
      className={cn(
        "font-mono text-xs font-medium tracking-[0.14em]",
        onInk ? "text-muted-dark" : "text-muted",
        className,
      )}
    >
      {children}
    </p>
  );
}
