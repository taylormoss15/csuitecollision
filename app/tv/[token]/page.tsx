import type { Metadata } from "next";
import { getDb } from "@/lib/db";
import { displayByToken, logTvView, tvBoard } from "@/lib/tv/service";
import { Scoreboard, TvOff } from "@/components/tv/Scoreboard";

export const metadata: Metadata = { title: "Shop TV", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/** The shop-floor TV. No sign-in: the token in the link is the key, and the owner can replace or turn it off. */
export default async function ShopTv({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const db = await getDb();
  const d = await displayByToken(db, token);
  if (d === "off") return <TvOff reason="off" />;
  if (!d) return <TvOff reason="unknown" />;
  await logTvView(db, d);
  return <Scoreboard b={await tvBoard(db, d.locationId, d.locationName)} />;
}
