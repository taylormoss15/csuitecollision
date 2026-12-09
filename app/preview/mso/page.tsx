import type { Metadata } from "next";
import { Nav } from "@/components/sections/Nav";
import { Container } from "@/components/ui/Container";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { MsoDashboard } from "@/components/dashboard/MsoDashboard";

// Private concept preview: not linked from the site, not indexed.
export const metadata: Metadata = {
  title: "MSO dashboard concept",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <>
      <Nav />
      <main id="main" className="bg-mist pt-16 pb-24 sm:pt-20">
        <Container className="max-w-[84rem]">
          <Eyebrow>CONCEPT · MULTI-LOCATION</Eyebrow>
          <h1 className="mt-4 max-w-3xl text-headline font-medium text-balance">
            Every location. <span className="text-muted">One view.</span>
          </h1>
          <div className="mt-12">
            <MsoDashboard />
          </div>
        </Container>
      </main>
    </>
  );
}
