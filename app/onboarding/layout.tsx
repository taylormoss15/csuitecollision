import type { Metadata } from "next";
import Link from "next/link";
import { AppHeader } from "@/components/app/ui";
import { currentPerson } from "@/lib/auth";
import { appEnv } from "@/lib/app-env";

export const metadata: Metadata = { title: "Set up your shop", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function OnboardingLayout({ children }: { children: React.ReactNode }) {
  const person = await currentPerson();
  return (
    <div className="min-h-dvh bg-white">
      <AppHeader
        right={
          <>
            {appEnv.devTools() && (
              <Link href="/dev/outbox" className="hidden hover:text-ink sm:inline">
                Dev outbox
              </Link>
            )}
            {person ? (
              <Link href="/account" className="truncate hover:text-ink">
                <span className="sm:hidden">Account</span>
                <span className="hidden sm:inline">{person.email}</span>
              </Link>
            ) : (
              <Link href="/signin" className="hover:text-ink">
                Sign in
              </Link>
            )}
          </>
        }
      />
      {children}
    </div>
  );
}
