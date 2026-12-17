"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";

export interface NavItem {
  href: string;
  label: string;
  tag?: string;
  divider?: boolean;
}

/** Side navigation on wide screens, a sticky scrolling tab row on phones. */
export function DashboardNav({ items }: { items: NavItem[] }) {
  const path = usePathname();
  return (
    <nav
      aria-label="Dashboard"
      className="sticky top-0 z-10 flex gap-1 overflow-x-auto border-b border-line bg-white px-3 py-2 md:h-[calc(100dvh-3.5rem)] md:flex-col md:overflow-visible md:border-b-0 md:border-r md:px-3 md:py-5"
    >
      {items.map((it) => {
        const current = it.href === "/dashboard" ? path === "/dashboard" : path.startsWith(it.href);
        return (
          <div key={it.href} className={cn("contents", it.divider && "md:block md:border-t md:border-line md:pt-2 md:mt-2")}>
            <Link
              href={it.href}
              aria-current={current ? "page" : undefined}
              className={cn(
                "flex min-h-11 shrink-0 items-center gap-2 rounded-control px-3 text-[0.9375rem] font-medium",
                current ? "bg-green-soft text-green-dark" : "text-ink hover:bg-mist",
              )}
            >
              {it.label}
              {it.tag && <span className="ml-auto hidden text-xs font-normal text-muted md:inline">{it.tag}</span>}
            </Link>
          </div>
        );
      })}
    </nav>
  );
}
