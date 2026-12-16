import type { Db } from "@/lib/db";
import { getGuesses, type Ctx } from "@/lib/onboarding/service";
import { headlineMetrics, levelRanges } from "@/lib/onboarding/headline";
import { PageTitle } from "@/components/app/ui";
import { RankBoard } from "./RankBoard";

export async function RankStep({ ctx, db }: { ctx: Ctx; db: Db }) {
  const guesses = await getGuesses(db, ctx);
  const cards = headlineMetrics().map(({ area, metric, question }) => ({
    areaId: area.id,
    areaName: area.name,
    metricId: metric.id,
    question,
    ranges: levelRanges(metric),
  }));
  return (
    <>
      <PageTitle
        title="Where do you think you rank?"
        lede={'One number per area. Pick the range you think your shop is in; each range is a level. Your guesses stay private, and on "What we found" we put them next to your real numbers.'}
      />
      <RankBoard cards={cards} initial={guesses} />
    </>
  );
}
