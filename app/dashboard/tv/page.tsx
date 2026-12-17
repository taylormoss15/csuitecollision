import { Card, Chip, H2, PageTitle } from "@/components/app/ui";
import { buttonClass } from "@/components/ui/Button";
import { CopyLink } from "@/components/tv/CopyLink";
import { fmtDay } from "@/components/dashboard-app/parts";
import { requireMember } from "@/lib/dashboard/context";
import { currentDisplay, everHadDisplay, newDisplay } from "@/lib/tv/service";
import { replaceTvLink, turnOffTvLink } from "./actions";

export const metadata = { title: "Shop TV" };

/** The location's TV link. Every shop gets one the first time someone who runs the plan opens this page. */
export default async function ShopTvSettings() {
  const { db, m } = await requireMember("plan_edit");
  let link = await currentDisplay(db, m.locationId);
  if (!link && !(await everHadDisplay(db, m.locationId))) {
    await newDisplay(db, { orgId: m.orgId, locationId: m.locationId, personId: m.person.id }, "created");
    link = await currentDisplay(db, m.locationId);
  }
  return (
    <div className="space-y-6">
      <PageTitle
        title="Shop TV"
        lede="A scoreboard for the TV on the shop floor: the score, the targets, this month's production against target, the cars that close the gap and the week's wins. It never shows one person's miss."
      />
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <H2>TV link for {m.locationName}</H2>
          {link ? (
            <Chip tone={link.lastViewedAt ? "ok" : "wait"}>{link.lastViewedAt ? `On a TV · last seen ${fmtDay(link.lastViewedAt)}` : "Not on a TV yet"}</Chip>
          ) : (
            <Chip tone="wait">Off</Chip>
          )}
        </div>
        {link ? (
          <>
            <p className="mt-1 text-sm text-muted">Anyone with this link can see the scoreboard without signing in, so keep it on the shop&apos;s TV.</p>
            <div className="mt-3">
              <CopyLink url={link.url} />
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <a href={link.url} target="_blank" rel="noopener" className={buttonClass({ variant: "primary" })}>
                Open the TV
              </a>
              <form action={replaceTvLink}>
                <button className={buttonClass({ variant: "secondary" })}>Make a new link</button>
              </form>
              <form action={turnOffTvLink}>
                <button className={buttonClass({ variant: "ghost" })}>Turn off</button>
              </form>
            </div>
            <p className="mt-2 text-sm text-muted">A new link stops the old one at once. Use it if the link got shared outside the shop.</p>
          </>
        ) : (
          <>
            <p className="mt-1 text-muted">The TV link is off. Turning it on makes a new link; old ones stay off.</p>
            <form action={replaceTvLink} className="mt-3">
              <input type="hidden" name="reason" value="turned_on" />
              <button className={buttonClass({ variant: "primary" })}>Turn on the TV link</button>
            </form>
          </>
        )}
      </Card>
      <section className="grid gap-4 md:grid-cols-2">
        <Card>
          <H2>Put it on the TV</H2>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm">
            <li>Open the TV&apos;s web browser (or a Fire TV Stick, Chromecast with Google TV or a small PC plugged into it).</li>
            <li>Type in or paste the link above, then make the browser full screen.</li>
            <li>Leave it open. It updates itself every 15 minutes.</li>
          </ol>
        </Card>
        <Card>
          <H2>What it shows</H2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
            <li>The shop score, level and points to the next level.</li>
            <li>Your active targets and who owns each, by team, not by name.</li>
            <li>This month&apos;s production against target, the pace, and the open cars that close the gap.</li>
            <li>Today&apos;s numbers and the week&apos;s wins (first names only).</li>
          </ul>
        </Card>
      </section>
    </div>
  );
}
