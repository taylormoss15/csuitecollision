import type { Metadata } from "next";
import { SimplePage } from "@/components/sections/SimplePage";
import { Placeholder } from "@/components/ui/Placeholder";

export const metadata: Metadata = { title: "Terms", alternates: { canonical: "/terms" } };

export default function Page() {
  return (
    <SimplePage title="Terms">
      <Placeholder label="Legal copy pending">The approved terms of service will be published here.</Placeholder>
    </SimplePage>
  );
}
