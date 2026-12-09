import Link from "next/link";
import { site } from "@/lib/site";
import { cn } from "@/lib/cn";

/** "Sign in": a link once site.signInUrl is set, otherwise a disabled control. */
export function SignIn({ className, onClick }: { className?: string; onClick?: () => void }) {
  if (site.signInUrl) {
    return (
      <Link href={site.signInUrl} onClick={onClick} className={cn("transition-colors hover:text-ink", className)}>
        Sign in
      </Link>
    );
  }
  return (
    <span
      role="link"
      aria-disabled="true"
      title="Sign in is coming soon"
      className={cn("cursor-not-allowed text-muted/50 select-none", className)}
    >
      Sign in
      <span className="sr-only"> (coming soon)</span>
    </span>
  );
}
