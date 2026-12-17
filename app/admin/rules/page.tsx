import type { Metadata } from "next";
import { requireStaff } from "@/lib/admin/auth";
import { draftOf, listLocations, liveRules, liveScoring, rulesVersions } from "@/lib/admin/service";
import { hiddenMetrics } from "@/lib/admin/hidden";
import { metricValues, profileOf } from "@/lib/onboarding/service";
import type { RulesData } from "@/lib/admin/model";
import { PageTitle } from "@/components/app/ui";
import { RulesEditor } from "@/components/admin/RulesEditor";

export const metadata: Metadata = { title: "Action item rules" };

export default async function RulesPage() {
  const { db } = await requireStaff();
  const [live, saved, scoring, versions, locs] = await Promise.all([liveRules(db), draftOf<RulesData>(db, "rules"), liveScoring(db), rulesVersions(db), listLocations(db)]);
  const shops = await Promise.all(
    locs.map(async (l) => ({ id: l.id, name: l.name, values: await metricValues(db, l.id), profile: await profileOf(db, l.id), hidden: [...(await hiddenMetrics(db, l.id))] })),
  );
  return (
    <>
      <PageTitle
        title="Action item rules"
        lede="How each shop's action plan is picked: for every rule that is on and that we have data for, aim a set number of levels above where the shop is today, price the move with the money model, drop small ones, and show the biggest few. Each rule carries its steps and its training."
      />
      <RulesEditor
        live={live}
        saved={saved?.data ?? null}
        savedNote={saved ? `Working from the draft saved ${saved.at}${saved.by ? ` by ${saved.by}` : ""}.` : ""}
        scoring={scoring}
        shops={shops}
        versions={versions}
        nextVersion={Math.max(0, ...versions.map((v) => v.version)) + 1}
      />
    </>
  );
}
