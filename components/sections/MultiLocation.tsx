import { Container } from "@/components/ui/Container";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { Reveal } from "@/components/ui/Reveal";
import { LeadButton } from "@/components/lead/LeadButton";
import { MsoDashboard } from "@/components/dashboard/MsoDashboard";

const points = [
  { title: "Every location, one view", body: "Your shops roll up into a single dashboard, side by side." },
  { title: "Your best shop sets the target", body: "See which location is setting the pace, and how far the others have to go." },
  { title: "Top 5 actions, shop by shop", body: "The five things to work on next, for each location and for the whole group." },
];

export function MultiLocation() {
  return (
    <section id="mso" aria-labelledby="mso-title" className="section-y border-b border-line bg-mist">
      <Container>
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-8">
          <Reveal className="lg:col-span-8">
            <Eyebrow>FOR MULTI-SHOP OPERATORS</Eyebrow>
            <h2 id="mso-title" className="mt-5 text-headline font-medium text-balance">
              More than one shop?
              <br />
              <span className="text-muted">See them all in one place.</span>
            </h2>
          </Reveal>
          <Reveal delay={0.1} className="lg:col-span-4 lg:col-start-9 lg:self-end">
            <p className="text-lede text-muted text-pretty">
              The MSO plan rolls every location into one dashboard, so you can compare your shops and know exactly
              where each one should focus.
            </p>
          </Reveal>
        </div>

        <ul className="mt-12 grid gap-6 border-t border-line-strong pt-8 sm:grid-cols-3 lg:mt-16">
          {points.map((p, i) => (
            <li key={p.title}>
              <Reveal delay={i * 0.06}>
                <p className="font-mono text-xs text-muted">0{i + 1}</p>
                <p className="mt-3 text-lg font-medium tracking-[-0.02em]">{p.title}</p>
                <p className="mt-1.5 max-w-xs text-[0.9375rem] leading-relaxed text-muted">{p.body}</p>
              </Reveal>
            </li>
          ))}
        </ul>

        <Reveal className="mt-14 lg:mt-20">
          <MsoDashboard />
        </Reveal>

        <div className="mt-10 flex flex-col items-center gap-3 text-center sm:flex-row sm:justify-center sm:gap-5">
          <LeadButton source="mso-section" size="lg" arrow className="w-full sm:w-auto">
            Talk to us about MSO
          </LeadButton>
          <p className="text-sm text-muted">Included in the MSO plan.</p>
        </div>
      </Container>
    </section>
  );
}
