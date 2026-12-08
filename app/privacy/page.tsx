import type { Metadata } from "next";
import { SimplePage } from "@/components/sections/SimplePage";
import { Placeholder } from "@/components/ui/Placeholder";

export const metadata: Metadata = { title: "Privacy", alternates: { canonical: "/privacy" } };

export default function Page() {
  return (
    <SimplePage title="Privacy">
      <Placeholder label="Legal copy pending">The approved privacy policy will be published here.</Placeholder>
    </SimplePage>
  );
}
