import { Container } from "@/components/ui/Container";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { Reveal } from "@/components/ui/Reveal";

/**
 * TODO(content): replace each placeholder with an approved name, role,
 * one-line background and photo (next/image, square, ~600px). Add or remove
 * entries in `team` to match the real team. Never use generated likenesses.
 */
type Member = { name: string; role: string; bio: string };

const team: Member[] = [
  { name: "First Last", role: "Title", bio: "One line on their background in collision repair or software." },
  { name: "First Last", role: "Title", bio: "One line on their background in collision repair or software." },
  { name: "First Last", role: "Title", bio: "One line on their background in collision repair or software." },
];

export function Team() {
  return (
    <section id="team" aria-labelledby="team-title" className="section-y border-t border-line">
      <Container>
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-8">
          <Reveal className="lg:col-span-10">
            <Eyebrow>THE TEAM</Eyebrow>
            <h2 id="team-title" className="mt-5 text-headline font-medium text-balance">
              Built by people who know <span className="text-muted sm:block">the collision business.</span>
            </h2>
          </Reveal>
        </div>

        <ul className="mt-14 grid gap-8 sm:grid-cols-2 lg:mt-20 lg:grid-cols-3 lg:gap-6">
          {team.map((m, i) => (
            <li key={i}>
              <Reveal delay={i * 0.06}>
                <div
                  role="img"
                  aria-label="Photo placeholder"
                  className="flex aspect-square w-full flex-col justify-between rounded-card bg-mist p-5"
                >
                  <span className="font-mono text-[0.6875rem] tracking-[0.12em] text-muted">PHOTO PLACEHOLDER</span>
                  <svg viewBox="0 0 200 160" aria-hidden="true" className="mx-auto w-1/2 text-line-strong">
                    <circle cx="100" cy="52" r="34" fill="currentColor" />
                    <path d="M30 160c0-40 31-68 70-68s70 28 70 68z" fill="currentColor" />
                  </svg>
                  <span />
                </div>
                <p className="mt-5 text-lg font-medium tracking-[-0.02em]">{m.name}</p>
                <p className="mt-0.5 text-[0.9375rem] text-muted">{m.role}</p>
                <p className="mt-3 max-w-xs text-[0.9375rem] leading-relaxed text-muted">{m.bio}</p>
              </Reveal>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
