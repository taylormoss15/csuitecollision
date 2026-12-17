import type { Metadata } from "next";
import { requireStaff } from "@/lib/admin/auth";
import { draftOf, listLocations, liveScoring, scoringVersions } from "@/lib/admin/service";
import { metricValues } from "@/lib/onboarding/service";
import type { ScoringDraft } from "@/lib/admin/model";
import { PageTitle } from "@/components/app/ui";
import { ScoringEditor } from "@/components/admin/ScoringEditor";

export const metadata: Metadata = { title: "Scoring engine" };

export default async function ScoringPage() {
  const { db } = await requireStaff();
  const [live, saved, versions, locs] = await Promise.all([liveScoring(db), draftOf<ScoringDraft>(db, "scoring"), scoringVersions(db), listLocations(db)]);
  const shops = await Promise.all(locs.map(async (l) => ({ id: l.id, name: l.name, values: await metricValues(db, l.id) })));
  const nextVersion = Math.max(0, ...versions.map((v) => v.version)) + 1;
  return (
    <>
      <PageTitle
        title="Scoring engine"
        lede="Change weights, anchors and gates in a draft. The preview re-scores every shop with the draft before anything goes live. Publishing creates a new version; old scores keep the version they were computed with."
      />
      <ScoringEditor
        live={live}
        saved={saved?.data ?? null}
        savedNote={saved ? `Working from the draft saved ${saved.at}${saved.by ? ` by ${saved.by}` : ""}.` : ""}
        shops={shops}
        versions={versions}
        nextVersion={nextVersion}
      />
    </>
  );
}
