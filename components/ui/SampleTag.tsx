import { cn } from "@/lib/cn";

/** Required on every product visual: all figures are illustrative until real data is shown. */
export function SampleTag({ className, onInk = false, wrap = false, label = "Illustrative sample data" }: { className?: string; onInk?: boolean; wrap?: boolean; label?: string }) {
  return (
    <span
      className={cn(
        wrap ? "inline-flex items-start gap-1.5" : "inline-flex items-center gap-1.5 whitespace-nowrap",
        "font-mono text-[0.6875rem] tracking-[0.02em]",
        onInk ? "text-muted-dark" : "text-muted",
        className,
      )}
    >
      <span aria-hidden="true" className={cn("size-1.5 shrink-0 rounded-[2px]", wrap && "mt-1.5", onInk ? "bg-muted-dark" : "bg-line-strong")} />
      {label}
    </span>
  );
}
