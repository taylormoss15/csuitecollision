import type { ReactNode } from "react";
import { Info } from "lucide-react";
import { cn } from "@/lib/cn";

/**
 * A small (i) that explains a term on hover, keyboard focus or tap.
 * CSS only, so it works in server components. Give each one a unique id.
 */
export function InfoTip({
  id,
  term,
  children,
  align = "center",
  className,
}: {
  id: string;
  /** What is being explained, for the button's name: "% of your score". */
  term: string;
  children: ReactNode;
  align?: "left" | "center" | "right";
  className?: string;
}) {
  return (
    <span className={cn("group relative inline-flex align-middle", className)}>
      <button
        type="button"
        aria-label={`What does ${term} mean?`}
        aria-describedby={id}
        className="inline-flex size-6 items-center justify-center rounded-full text-current opacity-70 hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-current"
      >
        <Info className="size-3.5" aria-hidden="true" />
      </button>
      <span
        role="tooltip"
        id={id}
        className={cn(
          "pointer-events-none invisible absolute bottom-full z-30 mb-1.5 w-64 max-w-[80vw] rounded-control bg-ink px-3 py-2 text-left text-[0.8125rem] font-normal normal-case leading-snug tracking-normal text-white opacity-0 shadow-lg ring-1 ring-white/20",
          "group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100",
          align === "center" && "left-1/2 -translate-x-1/2",
          align === "left" && "left-0",
          align === "right" && "right-0",
        )}
      >
        {children}
      </span>
    </span>
  );
}
