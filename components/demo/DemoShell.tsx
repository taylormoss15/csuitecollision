import type { ReactNode } from "react";
import Link from "next/link";
import { AppHeader } from "@/components/app/ui";
import { SAMPLE_SHOPS } from "@/lib/scoring/sample-shops";
import { cn } from "@/lib/cn";

const VIEWS = [
  { id: "", label: "Scorecard" },
  { id: "year", label: "12 months" },
  { id: "today", label: "Shop today" },
] as const;
export type DemoView = (typeof VIEWS)[number]["id"];

/** Header, shop picker and view tabs shared by the sample-shop pages. */
export function DemoShell({ shopId, view, children }: { shopId: string; view: DemoView; children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-white">
      <AppHeader />
      <nav aria-label="Sample shops" className="border-b border-line">
        <div className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 py-2 text-sm">
          {SAMPLE_SHOPS.map((x) => (
            <Link
              key={x.id}
              href={`/demo/${x.id}${view ? `/${view}` : ""}`}
              aria-current={x.id === shopId ? "page" : undefined}
              className={cn("whitespace-nowrap rounded-control px-3 py-1.5", x.id === shopId ? "bg-ink text-white" : "text-muted hover:bg-mist")}
            >
              {x.name.replace(" (sample)", "")}
            </Link>
          ))}
        </div>
      </nav>
      <nav aria-label="Views" className="border-b border-line">
        <div className="mx-auto flex max-w-6xl gap-5 px-4">
          {VIEWS.map((v) => (
            <Link
              key={v.id}
              href={`/demo/${shopId}${v.id ? `/${v.id}` : ""}`}
              aria-current={v.id === view ? "page" : undefined}
              className={cn("-mb-px flex min-h-11 items-center border-b-2 font-medium", v.id === view ? "border-ink text-ink" : "border-transparent text-muted hover:text-ink")}
            >
              {v.label}
            </Link>
          ))}
        </div>
      </nav>
      <main id="main" className="mx-auto max-w-6xl px-4 pb-20 pt-8">{children}</main>
    </div>
  );
}
