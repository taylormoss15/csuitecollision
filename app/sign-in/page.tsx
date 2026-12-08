import type { Metadata } from "next";
import { SimplePage } from "@/components/sections/SimplePage";
import { Placeholder } from "@/components/ui/Placeholder";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

// TODO: point site.signInUrl (lib/site.ts) at the application and remove this page.
export default function Page() {
  return (
    <SimplePage title="Sign in">
      <Placeholder label="Integration pending">
        Sign-in will link to the C Suite Collision application once it is available.
      </Placeholder>
    </SimplePage>
  );
}
