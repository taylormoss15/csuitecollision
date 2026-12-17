// Builds the browser preview into browser-preview/dist (index.html, app.js, app.css, PGlite files).
import { build } from "esbuild";
import postcss from "postcss";
import tailwind from "@tailwindcss/postcss";
import { cpSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "..");
const out = join(here, "dist");
mkdirSync(out, { recursive: true });

const shim = (f) => join(here, "shims", f);
const alias = {
  "next/link": shim("next-link.tsx"),
  "next/navigation": shim("next-navigation.ts"),
  "next/headers": shim("next-headers.ts"),
  "next/cache": shim("next-cache.ts"),
  "server-only": shim("server-only.ts"),
};

await build({
  entryPoints: [join(here, "main.tsx")],
  bundle: true,
  format: "esm",
  platform: "browser",
  target: "es2022",
  minify: true,
  outfile: join(out, "app.js"),
  jsx: "automatic",
  loader: { ".sql": "text" },
  tsconfig: join(root, "tsconfig.json"),
  define: { "process.env.NODE_ENV": '"production"' },
  banner: {
    js: `globalThis.process={env:{NODE_ENV:"production",APP_URL:"https://preview.invalid",APP_SECRET:"browser-preview",DEV_TOOLS:"1",STUB_SYNC_SECONDS:"10"}};`,
  },
  plugins: [
    {
      name: "preview-aliases",
      setup(b) {
        // Node built-ins are only used on PGlite's Node code paths; give the browser empty modules.
        b.onResolve({ filter: /^(node:)?(fs|fs\/promises|path|url|module|crypto|worker_threads|child_process|os|zlib|stream|util)$/ }, (a) => ({ path: a.path, namespace: "empty" }));
        b.onLoad({ filter: /.*/, namespace: "empty" }, () => ({ contents: "export default {};", loader: "js" }));
        b.onResolve({ filter: /^(next\/(link|navigation|headers|cache)|server-only)$/ }, (a) => ({ path: alias[a.path] }));
        // Every import of lib/db (alias or relative) gets the in-browser database.
        b.onResolve({ filter: /(^@\/lib\/db$)|(^\.{1,2}\/(\.\.\/)*db$)/ }, (a) =>
          a.path === "@/lib/db" || resolve(a.resolveDir, a.path) === join(root, "lib/db") ? { path: shim("db.ts") } : undefined,
        );
      },
    },
  ],
  logLevel: "warning",
});

// CSS: the app's Tailwind tokens, scanning the app's own source.
const font = readFileSync(join(root, "node_modules/geist/dist/fonts/geist-sans/Geist-Variable.woff2")).toString("base64");
const css = `@import "tailwindcss" source(none);
@source "../app";
@source "../components";
@source "../browser-preview/main.tsx";
${readFileSync(join(root, "app/globals.css"), "utf8").replace('@import "tailwindcss";', "")}
@font-face{font-family:"Geist";src:url(data:font/woff2;base64,${font}) format("woff2");font-weight:100 900;font-display:swap}
:root{--font-geist-sans:"Geist";--font-geist-mono:ui-monospace}`;
const result = await postcss([tailwind({ base: here })]).process(css, { from: join(here, "styles.css") });
writeFileSync(join(out, "app.css"), result.css);

const pg = join(root, "node_modules/@electric-sql/pglite/dist");
cpSync(join(pg, "pglite.wasm"), join(out, "pglite.wasm"));
cpSync(join(pg, "initdb.wasm"), join(out, "initdb.wasm"));
// Static hosts that only serve known file types get the data bundle as base64 text.
writeFileSync(join(out, "pglite-data.b64.txt"), readFileSync(join(pg, "pglite.data")).toString("base64"));

writeFileSync(
  join(out, "index.html"),
  `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>C Suite Collision app preview</title>
<meta name="claude:search" content="A clickable preview of the C Suite Collision product app for collision repair shops. Walk through the onboarding wizard (connect systems, guess where you rank, invite the team, see what the data says, start a free month, pick targets) then open the owner scorecard and the dashboard, view it as each role on the team, and open the shop-floor TV scoreboard. Runs entirely in the browser with sample data.">
<link rel="stylesheet" href="app.css"></head>
<body><div id="root"></div><script type="module" src="app.js"></script></body></html>
`,
);
console.log("Built browser-preview/dist");
