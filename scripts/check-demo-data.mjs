// Checks that the demo's made-up job history still matches the sample scorecards. Run: npm run demo:check
// After changing the generator or a sample shop, run npm run demo:tune first to re-fit lib/demo/knobs.json.
import { existsSync, writeFileSync } from "node:fs";
import { build } from "esbuild";

const KNOBS = "lib/demo/knobs.json";
const tune = process.argv.includes("--tune");
if (tune && !existsSync(KNOBS)) writeFileSync(KNOBS, "{}\n");

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { SAMPLE_SHOPS } from "@/lib/scoring/sample-shops";
      export { scoreShop } from "@/lib/scoring/engine";
      export { shopHistory, tuneKnobs } from "@/lib/demo/shop-history";
      export { demoValues } from "@/lib/demo/summary";`,
    resolveDir: process.cwd(),
    loader: "ts",
  },
  bundle: true, write: false, format: "esm", platform: "node", tsconfig: "tsconfig.json",
});
const m = await import("data:text/javascript;base64," + Buffer.from(outputFiles[0].contents).toString("base64"));

if (tune) {
  writeFileSync(KNOBS, JSON.stringify(Object.fromEntries(m.SAMPLE_SHOPS.map((s) => [s.id, m.tuneKnobs(s)])), null, 2) + "\n");
  console.log(`Wrote ${KNOBS}. Now run npm run demo:check.`);
  process.exit(0);
}

const problems = [];
for (const s of m.SAMPLE_SHOPS) {
  const a = m.scoreShop(s.values), b = m.scoreShop(m.demoValues(s));
  if (Math.abs(a.overall - b.overall) > 0.5) problems.push(`${s.id}: jobs score ${b.overall}, scorecard sample says ${a.overall}`);
  if (a.level?.name !== b.level?.name) problems.push(`${s.id}: level changed from ${a.level?.name} to ${b.level?.name}`);
  const h = m.shopHistory(s.id);
  const all = [...h.delivered, ...h.open];
  if (new Set(all.map((j) => j.ro)).size !== all.length) problems.push(`${s.id}: repeated RO number`);
  const dates = (j) => [j.vehicleInOn, j.productionStartOn, j.completeOn, j.deliveredOn];
  if (h.delivered.some((j) => dates(j).some((d, i, x) => i && d < x[i - 1]))) problems.push(`${s.id}: dates out of order`);
  console.log(`${s.id}: ${h.delivered.length} delivered, ${h.open.length} in shop, score ${b.overall} (sample ${a.overall})`);
}
if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
