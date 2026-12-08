import { Container } from "@/components/ui/Container";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { Placeholder } from "@/components/ui/Placeholder";
import { Reveal } from "@/components/ui/Reveal";

/**
 * TODO(content): replace the portrait placeholder with the approved photo
 * (next/image, priority={false}, ~4:5) and the biography placeholder with
 * Mike's approved bio. Do not use a generated likeness.
 */
export function MikeAnderson() {
  return (
    <section id="about" aria-labelledby="mike-title" className="section-y">
      <Container>
        <div className="grid items-center gap-12 md:grid-cols-12 md:gap-10 lg:gap-16">
          <Reveal className="md:col-span-5">
            <figure>
              <div
                role="img"
                aria-label="Photo placeholder: approved portrait of Mike Anderson pending"
                className="relative flex aspect-[4/5] w-full flex-col justify-between overflow-hidden rounded-card bg-mist p-6"
              >
                <span className="font-mono text-[0.6875rem] tracking-[0.12em] text-muted">PHOTO PLACEHOLDER</span>
                {/* Quiet silhouette made of simple geometry, clearly not a likeness. */}
                <svg viewBox="0 0 200 220" aria-hidden="true" className="mx-auto w-2/3 text-line-strong">
                  <circle cx="100" cy="72" r="40" fill="currentColor" />
                  <path d="M20 220c0-48 36-82 80-82s80 34 80 82z" fill="currentColor" />
                </svg>
                <span className="text-sm text-muted">Approved portrait of Mike Anderson to be supplied.</span>
              </div>
              <figcaption className="mt-4 flex items-baseline justify-between text-sm">
                <span className="font-medium">Mike Anderson</span>
                <span className="text-muted">Collision Advice</span>
              </figcaption>
            </figure>
          </Reveal>

          <Reveal delay={0.1} className="md:col-span-7 lg:col-span-6 lg:col-start-7">
            <Eyebrow>THE EXPERTISE BEHIND IT</Eyebrow>
            <h2 id="mike-title" className="mt-5 text-headline font-medium text-balance">
              You know Mike.
              <br />
              <span className="text-muted">Now put his tools to work.</span>
            </h2>
            <p className="mt-8 max-w-lg text-lede text-pretty">
              C Suite Collision brings Mike Anderson&apos;s approach to running a better collision repair business into
              the tools you use every day.
            </p>
            <Placeholder label="Biography placeholder" className="mt-8 max-w-lg">
              Mike Anderson&apos;s approved biography will appear here. Two to three sentences covering his background,
              Collision Advice and his work with collision repair shops.
            </Placeholder>
          </Reveal>
        </div>
      </Container>
    </section>
  );
}
