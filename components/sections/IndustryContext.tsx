import { Container } from "@/components/ui/Container";
import { Reveal } from "@/components/ui/Reveal";

export function IndustryContext() {
  return (
    <section aria-labelledby="context-title" className="section-y">
      <Container>
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-8">
          <Reveal className="lg:col-span-8">
            <h2 id="context-title" className="text-[clamp(2.75rem,1.4rem+4.2vw,5.25rem)] leading-[1.02] font-medium tracking-[-0.045em]">
              <span className="block text-muted">Fewer cars.</span>
              <span className="block text-muted">More complexity.</span>
              <span className="block">Every job matters.</span>
            </h2>
          </Reveal>
          <Reveal delay={0.1} className="lg:col-span-4 lg:col-start-9 lg:self-end">
            <div className="border-l-2 border-green pl-6">
              <p className="text-lede text-pretty">
                You can&apos;t control how many cars get totaled. You can control how many customers choose your shop,
                how efficiently you repair their vehicles and how much you make on every job.
              </p>
            </div>
          </Reveal>
        </div>
      </Container>
    </section>
  );
}
