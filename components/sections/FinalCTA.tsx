import { Container } from "@/components/ui/Container";
import { Reveal } from "@/components/ui/Reveal";
import { LeadButton } from "@/components/lead/LeadButton";
import { LogoMark } from "@/components/brand/Logo";

export function FinalCTA() {
  return (
    <section id="contact" aria-labelledby="cta-title" className="section-y border-t border-line bg-mist">
      <Container>
        <Reveal className="mx-auto max-w-5xl text-center">
          <LogoMark className="mx-auto size-10" />
          <h2 id="cta-title" className="mt-10 text-[clamp(2.5rem,1.5rem+3.6vw,4.75rem)] leading-[1.02] font-medium tracking-[-0.045em]">
            You&apos;ve built a great shop.
            <br />
            <span className="text-muted">Let&apos;s build a better business.</span>
          </h2>
          <p className="mx-auto mt-8 max-w-md text-lede text-muted text-pretty">
            Start with a free shop scorecard. See where you stand and where you could improve.
          </p>
          <LeadButton source="final-cta" size="lg" arrow className="mt-10 w-full sm:w-auto">
            Get your free shop scorecard
          </LeadButton>
        </Reveal>
      </Container>
    </section>
  );
}
