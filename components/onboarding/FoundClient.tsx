"use client";
import { useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
import { devSimulate } from "@/app/onboarding/actions";
import { Button } from "@/components/ui/Button";

/** Re-checks progress every few seconds while numbers are crunching. */
export function AutoRefresh({ seconds }: { seconds: number }) {
  const router = useRouter();
  useEffect(() => {
    const t = setInterval(() => router.refresh(), seconds * 1000);
    return () => clearInterval(t);
  }, [router, seconds]);
  return null;
}

export function DevFinish() {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <Button
      variant="ghost"
      disabled={pending}
      onClick={() =>
        start(async () => {
          await devSimulate("finish");
          router.refresh();
        })
      }
    >
      Dev: finish crunching now
    </Button>
  );
}
