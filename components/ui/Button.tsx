import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/cn";

type Variant = "primary" | "green" | "secondary" | "ghost" | "inverse";
type Size = "md" | "lg";

const base =
  "group relative inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-control font-medium tracking-[-0.01em] transition-[background-color,color,box-shadow,transform] duration-200 ease-out-quart active:translate-y-px disabled:pointer-events-none disabled:opacity-50";

const variants: Record<Variant, string> = {
  primary: "bg-ink text-white hover:bg-[#2b2e2b]",
  green: "bg-green text-ink hover:bg-[#b4f86e]",
  secondary:
    "bg-white text-ink shadow-[inset_0_0_0_1px_var(--color-line-strong)] hover:shadow-[inset_0_0_0_1px_var(--color-ink)]",
  ghost: "text-ink hover:bg-mist",
  inverse:
    "bg-transparent text-white shadow-[inset_0_0_0_1px_var(--color-ink-3)] hover:shadow-[inset_0_0_0_1px_#5a5f59]",
};

const sizes: Record<Size, string> = {
  md: "h-10 px-4 text-[0.9375rem]",
  lg: "h-12 px-5 text-base",
};

type Common = { variant?: Variant; size?: Size; arrow?: boolean; children: ReactNode; className?: string };

export function buttonClass({ variant = "primary", size = "md", className }: Omit<Common, "children" | "arrow">) {
  return cn(base, variants[variant], sizes[size], className);
}

function Content({ children, arrow }: { children: ReactNode; arrow?: boolean }) {
  return (
    <>
      {children}
      {arrow && (
        <ArrowRight
          aria-hidden="true"
          className="size-4 transition-transform duration-200 ease-out-quart group-hover:translate-x-0.5"
          strokeWidth={2}
        />
      )}
    </>
  );
}

export function Button({ variant, size, arrow, className, children, ...props }: Common & ComponentProps<"button">) {
  return (
    <button type="button" className={buttonClass({ variant, size, className })} {...props}>
      <Content arrow={arrow}>{children}</Content>
    </button>
  );
}

export function ButtonLink({
  variant,
  size,
  arrow,
  className,
  children,
  ...props
}: Common & ComponentProps<typeof Link>) {
  return (
    <Link className={buttonClass({ variant, size, className })} {...props}>
      <Content arrow={arrow}>{children}</Content>
    </Link>
  );
}
