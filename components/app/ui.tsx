import type { ComponentProps, ReactNode } from "react";
import Link from "next/link";
import { cn } from "@/lib/cn";
import { LogoMark } from "@/components/brand/Logo";

export function Card({ className, ...p }: ComponentProps<"section">) {
  return <section className={cn("rounded-card border border-line bg-white p-5", className)} {...p} />;
}

export function MistCard({ className, ...p }: ComponentProps<"section">) {
  return <section className={cn("rounded-card bg-mist p-5", className)} {...p} />;
}

type Tone = "ok" | "wait" | "bad" | "warn" | "neutral";
const tones: Record<Tone, string> = {
  ok: "bg-green-soft text-green-dark",
  wait: "bg-mist text-muted",
  bad: "bg-[#fbe9e3] text-alert",
  warn: "bg-[#fff4d6] text-[#7a5300]",
  neutral: "bg-mist text-ink",
};

export function Chip({ tone = "neutral", className, children }: { tone?: Tone; className?: string; children: ReactNode }) {
  return <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[0.8125rem] font-medium", tones[tone], className)}>{children}</span>;
}

export function PageTitle({ title, lede, children }: { title: string; lede?: ReactNode; children?: ReactNode }) {
  return (
    <header className="mb-6">
      <h1 className="text-title font-medium">{title}</h1>
      {lede && <p className="mt-2 max-w-3xl text-lede text-muted">{lede}</p>}
      {children}
    </header>
  );
}

export function H2({ className, ...p }: ComponentProps<"h2">) {
  return <h2 className={cn("text-[1.125rem] font-medium tracking-[-0.01em]", className)} {...p} />;
}

export function AppHeader({ right }: { right?: ReactNode }) {
  return (
    <header className="border-b border-line bg-white">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4">
        <Link href="/" className="inline-flex items-center gap-2 font-medium">
          <LogoMark className="size-6" />
          <span className="whitespace-nowrap">C Suite Collision</span>
        </Link>
        <span className="ml-auto flex min-w-0 items-center gap-4 truncate text-sm text-muted">{right}</span>
      </div>
    </header>
  );
}

export function Field({
  label,
  error,
  hint,
  children,
}: {
  label: string;
  error?: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium">{label}</span>
      {children}
      {hint && !error && <span className="mt-1 block text-sm text-muted">{hint}</span>}
      {error && <span className="mt-1 block text-sm text-alert">{error}</span>}
    </label>
  );
}

export const inputClass =
  "block w-full rounded-control border border-line-strong bg-white px-3 py-2.5 text-base outline-none focus-visible:border-ink focus-visible:outline-2 focus-visible:outline-ink";

export function Bar({ pct, className }: { pct: number; className?: string }) {
  return (
    <div className={cn("h-2 overflow-hidden rounded-full bg-mist", className)} aria-hidden="true">
      <div className="h-full rounded-full bg-green" style={{ width: `${Math.max(0, Math.min(100, pct))}%` }} />
    </div>
  );
}
