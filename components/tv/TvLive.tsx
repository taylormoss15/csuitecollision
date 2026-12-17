"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const REFRESH_MS = 15 * 60 * 1000;

/** The TV's own date and time, and a quiet data refresh every 15 minutes. */
export function TvLive({ className }: { className?: string }) {
  const router = useRouter();
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const tick = setInterval(() => setNow(new Date()), 15_000);
    const refresh = setInterval(() => router.refresh(), REFRESH_MS);
    return () => {
      clearInterval(tick);
      clearInterval(refresh);
    };
  }, [router]);
  if (!now) return <span className={className} />;
  return (
    <span className={className}>
      {now.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })} ·{" "}
      {now.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}
    </span>
  );
}
