"use client";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { cancelAction } from "@/app/onboarding/actions";
import { Button } from "@/components/ui/Button";

/** One-click cancel (auto-renewal rules: cancelling must be as easy as signing up). */
export function CancelButton() {
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <Button
      variant="secondary"
      className="mt-4"
      disabled={pending}
      onClick={() =>
        start(async () => {
          await cancelAction();
          router.refresh();
        })
      }
    >
      Cancel my plan
    </Button>
  );
}
