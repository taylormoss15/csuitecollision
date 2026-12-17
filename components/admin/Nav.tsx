"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";

export interface AdminNavItem {
  href: string;
  label: string;
}

/** Tab row for the admin console; wraps on phones. */
export function AdminNav({ items }: { items: AdminNavItem[] }) {
  const path = usePathname();
  return (
    <nav aria-label="Admin sections" className="border-b border-line bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap gap-1.5 px-4 py-2">
        {items.map((it) => {
          const current = it.href === "/admin" ? path === "/admin" : path.startsWith(it.href);
          return (
            <Link
              key={it.href}
              href={it.href}
              aria-current={current ? "page" : undefined}
              className={cn(
                "flex min-h-11 items-center rounded-control border px-3.5 text-[0.9375rem] font-medium",
                current ? "border-ink bg-ink text-white" : "border-line-strong bg-white text-ink hover:border-ink",
              )}
            >
              {it.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
