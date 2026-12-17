import type { Metadata } from "next";
import { AppHeader, Card } from "@/components/app/ui";
import { buttonClass } from "@/components/ui/Button";
import { signInWithLink } from "./actions";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

/**
 * Magic-link landing. The link itself never signs anyone in: email security
 * scanners open links automatically, which would burn a one-time token. The
 * person presses the button, which POSTs and uses the token.
 */
export default async function Verify({ searchParams }: { searchParams: Promise<{ token?: string; next?: string }> }) {
  const { token = "", next = "/onboarding" } = await searchParams;
  return (
    <div className="min-h-dvh bg-mist">
      <AppHeader />
      <main className="mx-auto max-w-md px-4 py-12">
        <Card>
          <h1 className="text-title font-medium">Welcome to C Suite Collision</h1>
          <p className="mt-2 text-muted">One click and you&apos;re in. No password needed.</p>
          <form action={signInWithLink} className="mt-6">
            <input type="hidden" name="token" value={token} />
            <input type="hidden" name="next" value={next} />
            <button type="submit" className={buttonClass({ variant: "primary", size: "lg" })} autoFocus>
              Continue
            </button>
          </form>
        </Card>
      </main>
    </div>
  );
}
