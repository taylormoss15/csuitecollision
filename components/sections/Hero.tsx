import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Container } from "@/components/ui/Container";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { LeadButton } from "@/components/lead/LeadButton";
import { HeroDashboard } from "@/components/dashboard/HeroDashboard";

export function Hero() {
  return (
    <section aria-labelledby="hero-title" className="relative overflow-hidden pt-16 sm:pt-24 lg:pt-28">
      <Container>
        <div className="mx-auto max-w-5xl text-center">
          <Eyebrow>BUILT FOR COLLISION REPAIR</Eyebrow>
          <h1 id="hero-title" className="mt-6 text-display font-medium text-balance">
            Your shop.
            <br />
            Your unfair advantage.
          </h1>
          <p className="mx-auto mt-7 max-w-xl text-lede text-muted text-pretty">
            Win more jobs. Make more on every repair. Everything you need to run a better collision business, in one
            place.
          </p>
          <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <LeadButton source="hero" size="lg" arrow className="w-full sm:w-auto">
              Get your free shop scorecard
            </LeadButton>
            <Link
              href="#platform"
              className="group inline-flex h-12 items-center gap-2 rounded-control px-4 text-base font-medium text-ink transition-colors hover:bg-mist"
            >
              Explore the platform
              <ArrowRight
                className="size-4 text-muted transition-transform duration-200 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          </div>
          <p className="mt-8 text-sm text-muted">
            Built on the expertise of <span className="text-ink">Mike Anderson</span>, Collision Advice.
          </p>
        </div>

        <div className="relative mx-auto mt-16 max-w-[68rem] sm:mt-20">
          {/* Mist floor gives the product a surface to sit on. */}
          <div aria-hidden="true" className="absolute inset-x-[-100vw] top-[42%] bottom-0 bg-mist" />
          <div className="relative pb-16 sm:pb-24">
            <HeroDashboard />
          </div>
        </div>
      </Container>
    </section>
  );
}
