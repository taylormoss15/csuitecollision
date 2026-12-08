import type { ReactNode } from "react";
import { Nav } from "./Nav";
import { Footer } from "./Footer";
import { Container } from "@/components/ui/Container";

export function SimplePage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <Nav />
      <main id="main" className="section-y">
        <Container className="max-w-2xl">
          <h1 className="text-headline font-medium">{title}</h1>
          <div className="mt-10 space-y-4 text-lede text-muted">{children}</div>
        </Container>
      </main>
      <Footer />
    </>
  );
}
