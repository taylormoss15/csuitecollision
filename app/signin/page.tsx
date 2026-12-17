import type { Metadata } from "next";
import { AppHeader, Card } from "@/components/app/ui";
import { SignInForm } from "./SignInForm";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <div className="min-h-dvh bg-mist">
      <AppHeader />
      <main className="mx-auto max-w-md px-4 py-12">
        <Card>
          <h1 className="text-title font-medium">Sign in</h1>
          <p className="mt-2 text-muted">No password. We email you a one-click sign-in link.</p>
          {error === "expired" && <p className="mt-3 text-alert">That link has expired or was already used. Get a new one below.</p>}
          <SignInForm />
          <p className="mt-6 text-sm text-muted">
            New here? <a className="underline underline-offset-2" href="/onboarding/business">Set up your shop</a>
          </p>
        </Card>
      </main>
    </div>
  );
}
