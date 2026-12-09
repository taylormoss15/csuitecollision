import type { ReactNode } from "react";
import { Nav } from "./Nav";
import { Footer } from "./Footer";
import { Container } from "@/components/ui/Container";

export function LegalPage({ title, updated, children }: { title: string; updated: string; children: ReactNode }) {
  return (
    <>
      <Nav />
      <main id="main" className="py-20 lg:py-28">
        <Container>
          <div className="max-w-[44rem]">
          <h1 className="text-headline font-medium">{title}</h1>
          <p className="mt-4 font-mono text-xs text-muted">Last updated {updated}</p>
          <div
            className="mt-12 text-[1rem] leading-[1.7] text-[#2c302b]
              [&_a]:underline [&_a]:underline-offset-4
              [&_h2]:mt-12 [&_h2]:mb-4 [&_h2]:text-xl [&_h2]:font-medium [&_h2]:tracking-[-0.02em] [&_h2]:text-ink
              [&_li]:mt-2 [&_p]:mt-4 [&_strong]:font-medium [&_strong]:text-ink
              [&_ul]:mt-4 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:marker:text-line-strong"
          >
            {children}
          </div>
          </div>
        </Container>
      </main>
      <Footer />
    </>
  );
}
