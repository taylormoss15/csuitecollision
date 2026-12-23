import type { ReactNode } from "react";
import { Card, H2, MistCard } from "@/components/app/ui";
import { SampleTag } from "@/components/ui/SampleTag";
import { cn } from "@/lib/cn";

export const money = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;
export const longDay = (iso: string) => new Date(iso + "T12:00:00Z").toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
export const shortDay = (iso: string) => new Date(iso + "T12:00:00Z").toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

export function DemoTitle({ title, lede }: { title: string; lede: string }) {
  return (
    <header>
      <h1 className="text-title font-medium">{title}</h1>
      <p className="mt-1 max-w-3xl text-muted">{lede}</p>
      <SampleTag wrap className="mt-2" label="Made-up sample shop. No real shop's numbers." />
    </header>
  );
}

export function Stat({ value, label, note }: { value: string; label: string; note?: string }) {
  return (
    <div className="rounded-card border border-line p-4">
      <div className="text-sm text-muted">{label}</div>
      <div className="mt-1 text-[1.75rem] font-medium leading-tight tracking-[-0.03em]">{value}</div>
      {note && <div className="mt-1 text-sm text-muted">{note}</div>}
    </div>
  );
}

export function Panel({ title, note, children, className }: { title: string; note?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <Card className={cn("min-w-0", className)}>
      <H2>{title}</H2>
      {note && <p className="mt-1 text-sm text-muted">{note}</p>}
      <div className="mt-3">{children}</div>
    </Card>
  );
}

/** Simple table; columns marked "r" are right-aligned numbers. */
export function DataTable({ cols, rows, caption }: { cols: { label: string; r?: boolean }[]; rows: ReactNode[][]; caption: string }) {
  return (
    <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={caption}>
      <table className="w-full text-left text-[0.9375rem]">
        <caption className="sr-only">{caption}</caption>
        <thead className="text-sm text-muted">
          <tr>
            {cols.map((c) => (
              <th key={c.label} scope="col" className={cn("whitespace-nowrap border-b border-line py-2 pr-4 font-medium last:pr-0", c.r && "text-right")}>
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((v, k) => (
                <td key={k} className={cn("border-b border-line py-2.5 pr-4 last:pr-0", cols[k].r ? "tabular whitespace-nowrap text-right" : "max-sm:whitespace-nowrap")}>
                  {v}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Horizontal bars, one per row. Waiting rows are orange and say so in words. */
export function RowBars({ rows }: { rows: { name: string; value: number; text: string; waiting?: boolean }[] }) {
  const max = Math.max(...rows.map((r) => r.value), 1e-6);
  return (
    <ul className="space-y-3">
      {rows.map((r) => (
        <li key={r.name}>
          <div className="flex justify-between gap-3 text-[0.9375rem]">
            <span>{r.name}</span>
            <span className="tabular whitespace-nowrap font-medium">{r.text}</span>
          </div>
          <div className="mt-1 h-2.5">
            <div className={cn("h-full rounded-r-[4px]", r.waiting ? "bg-alert" : "bg-green-dark")} style={{ width: `${Math.max(0.5, (r.value / max) * 100)}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function ConnectNote({ children }: { children: ReactNode }) {
  return (
    <MistCard>
      <p>{children}</p>
    </MistCard>
  );
}
