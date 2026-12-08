import { cn } from "@/lib/cn";

/**
 * The C mark: a geometric open ring whose aperture is "filled" by an
 * Electric Green square, read as the C plus the full stop of "csuite."
 */
export function LogoMark({ className, inverted = false }: { className?: string; inverted?: boolean }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={cn("shrink-0", className)}>
      <path
        d="M24.5 9.2A11 11 0 1 0 24.5 22.8"
        fill="none"
        stroke={inverted ? "#FFFFFF" : "#101110"}
        strokeWidth="5"
        strokeLinecap="butt"
      />
      <rect x="23" y="13" width="6" height="6" rx="1.25" fill="#A3F550" />
    </svg>
  );
}

export function Logo({
  className,
  inverted = false,
  showDescriptor = true,
}: {
  className?: string;
  inverted?: boolean;
  showDescriptor?: boolean;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark className="size-7" inverted={inverted} />
      <span className="flex items-baseline gap-2" aria-hidden="true">
        <span
          className={cn(
            "text-[1.3rem] leading-none font-semibold tracking-[-0.05em]",
            inverted ? "text-white" : "text-ink",
          )}
        >
          csuite
          <span className={inverted ? "text-green" : "text-green-dark"}>.</span>
        </span>
        {showDescriptor && (
          <span
            className={cn(
              "font-mono text-[0.625rem] leading-none font-medium tracking-[0.18em]",
              inverted ? "text-muted-dark" : "text-muted",
            )}
          >
            COLLISION
          </span>
        )}
      </span>
      <span className="sr-only">C Suite Collision</span>
    </span>
  );
}
