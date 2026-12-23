/**
 * Browser preview of the real app. The real pages, components, server actions
 * and SQL run inside this tab: Next's server pieces are swapped for small
 * shims (shims/), and the database is PGlite in IndexedDB. Build: npm run preview:build.
 */
import { Component, cloneElement, createElement, isValidElement, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { nav } from "./router";
import { NotFoundSignal, RedirectSignal } from "./shims/next-navigation";
import { provideAssets, resetDb } from "./shims/db";

import OnboardingLayout from "@/app/onboarding/layout";
import OnboardingIndex from "@/app/onboarding/page";
import StepPage from "@/app/onboarding/[step]/page";
import SignIn from "@/app/signin/page";
import Verify from "@/app/auth/verify/page";
import Account from "@/app/account/page";
import Welcome from "@/app/welcome/page";
import Consent from "@/app/connect/consent/page";
import ConnectOne from "@/app/connect/[category]/page";
import Outbox from "@/app/dev/outbox/page";
import Scorecard from "@/app/scorecard/page";
import DemoShop from "@/app/demo/[shop]/page";
import DemoYear from "@/app/demo/[shop]/year/page";
import DemoToday from "@/app/demo/[shop]/today/page";
import DashboardLayout from "@/app/dashboard/layout";
import DashHome from "@/app/dashboard/page";
import DashScores from "@/app/dashboard/scores/page";
import DashPlan from "@/app/dashboard/plan/page";
import DashInsights from "@/app/dashboard/insights/page";
import DashTeam from "@/app/dashboard/team/page";
import DashLessons from "@/app/dashboard/lessons/page";
import DashConnections from "@/app/dashboard/connections/page";
import DashLocations from "@/app/dashboard/locations/page";
import DashAccess from "@/app/dashboard/access/page";
import DevTeam from "@/app/dev/team/page";
import DashTv from "@/app/dashboard/tv/page";
import ShopTv from "@/app/tv/[token]/page";

type Page = (p: { params: Promise<Record<string, string>>; searchParams: Promise<Record<string, string>> }) => unknown;

function route(path: string): { page: Page; params: Record<string, string>; layout?: (p: { children: ReactNode }) => unknown } | null {
  const seg = path.replace(/\/+$/, "").split("/").filter(Boolean);
  const [a, b] = seg;
  if (!a || (a === "onboarding" && !b)) return { page: OnboardingIndex as unknown as Page, params: {} };
  if (a === "onboarding") return { page: StepPage as unknown as Page, params: { step: b }, layout: OnboardingLayout as never };
  if (a === "signin") return { page: SignIn as unknown as Page, params: {} };
  if (a === "auth" && b === "verify") return { page: Verify as unknown as Page, params: {} };
  if (a === "account") return { page: Account as unknown as Page, params: {} };
  if (a === "welcome") return { page: Welcome as unknown as Page, params: {} };
  if (a === "connect" && b === "consent") return { page: Consent as unknown as Page, params: {} };
  if (a === "connect" && b) return { page: ConnectOne as unknown as Page, params: { category: b } };
  if (a === "dev" && b === "outbox") return { page: Outbox as unknown as Page, params: {} };
  if (a === "scorecard") return { page: Scorecard as unknown as Page, params: {} };
  if (a === "dashboard") {
    const pages: Record<string, unknown> = { "": DashHome, scores: DashScores, plan: DashPlan, insights: DashInsights, team: DashTeam, lessons: DashLessons, connections: DashConnections, locations: DashLocations, access: DashAccess, tv: DashTv };
    const pg = pages[b ?? ""];
    return pg ? { page: pg as Page, params: {}, layout: DashboardLayout as never } : null;
  }
  if (a === "tv" && b) return { page: ShopTv as unknown as Page, params: { token: b } };
  if (a === "dev" && b === "team") return { page: DevTeam as unknown as Page, params: {} };
  if (a === "demo") return { page: (seg[2] === "year" ? DemoYear : seg[2] === "today" ? DemoToday : DemoShop) as unknown as Page, params: { shop: b ?? "ridgeline" } };
  return null;
}

const isAsync = (f: unknown) => typeof f === "function" && f.constructor?.name === "AsyncFunction";

/** Awaits async (server) components anywhere in the tree, like a tiny RSC renderer. */
async function resolve(node: unknown): Promise<ReactNode> {
  if (Array.isArray(node)) return Promise.all(node.map(resolve)) as Promise<ReactNode>;
  if (node instanceof Promise) return resolve(await node);
  if (!isValidElement(node)) return node as ReactNode;
  const el = node as React.ReactElement<Record<string, unknown>>;
  if (isAsync(el.type)) {
    const out = await resolve(await (el.type as (p: unknown) => Promise<unknown>)(el.props));
    return isValidElement(out) && el.key != null ? cloneElement(out, { key: el.key }) : (out as ReactNode);
  }
  const props: Record<string, unknown> = { ...el.props };
  let changed = false;
  for (const [k, v] of Object.entries(props)) {
    if (k === "children" || isValidElement(v) || (Array.isArray(v) && v.some(isValidElement))) {
      props[k] = await resolve(v);
      changed = true;
    }
  }
  return changed ? createElement(el.type as never, { ...props, key: el.key }) : el;
}

async function render(url: string): Promise<ReactNode> {
  const [path, qs] = url.split("?");
  const r = route(path);
  if (!r) return <Missing />;
  const sp = Object.fromEntries(new URLSearchParams(qs ?? ""));
  let tree: unknown = createElement(r.page as never, { params: Promise.resolve(r.params), searchParams: Promise.resolve(sp) });
  if (r.layout) tree = createElement(r.layout as never, null, tree as ReactNode);
  return resolve(tree);
}

function Missing() {
  return <p className="p-8">That page isn&apos;t in the preview.</p>;
}

class Boundary extends Component<{ children: ReactNode }, { error: unknown }> {
  state = { error: null as unknown };
  static getDerivedStateFromError(error: unknown) {
    return { error };
  }
  componentDidCatch(error: unknown) {
    if (error instanceof RedirectSignal) setTimeout(() => nav.go(error.url));
  }
  render() {
    const e = this.state.error;
    if (!e) return this.props.children;
    if (e instanceof RedirectSignal) return null;
    return <ErrorBox error={e} />;
  }
}

function ErrorBox({ error }: { error: unknown }) {
  return (
    <div className="m-6 rounded-card border border-alert/40 bg-[#fbe9e3] p-4">
      <b className="text-alert">Something broke in the preview.</b>
      <pre className="mt-2 whitespace-pre-wrap text-sm">{String((error as Error)?.message ?? error)}</pre>
      <button className="mt-3 underline" onClick={() => nav.refresh()}>
        Try again
      </button>
    </div>
  );
}

function App() {
  const version = useSyncExternalStore(nav.subscribe, () => nav.version);
  const [view, setView] = useState<{ v: number; node: ReactNode; url: string } | null>(null);
  useEffect(() => {
    let live = true;
    const url = nav.url;
    render(url)
      .then((node) => live && setView({ v: version, node, url }))
      .catch((e) => {
        if (!live) return;
        if (e instanceof RedirectSignal) return nav.go(e.url);
        if (e instanceof NotFoundSignal) return setView({ v: version, node: <Missing />, url });
        setView({ v: version, node: <ErrorBox error={e} />, url });
      });
    return () => {
      live = false;
    };
  }, [version]);
  return (
    <>
      <PreviewBar />
      {view ? <Boundary key={view.url}>{view.node}</Boundary> : <Loading text="Opening…" pct={null} />}
    </>
  );
}

function PreviewBar() {
  const path = useSyncExternalStore(nav.subscribe, () => nav.path);
  const link = (href: string, text: string) => (
    <button className={path.startsWith(href) ? "font-medium text-ink" : "hover:text-ink"} onClick={() => nav.go(href)}>
      {text}
    </button>
  );
  return (
    <div className="border-b border-line bg-green-soft text-sm text-muted">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2">
        <b className="text-green-dark">Preview</b>
        {link("/onboarding", "Wizard")}
        {link("/scorecard", "My scorecard")}
        {link("/dashboard", "Dashboard")}
        {link("/dev/team", "View as role")}
        {link("/dashboard/tv", "Shop TV")}
        {link("/demo", "Sample scorecards")}
        {link("/dev/outbox", "Emails")}
        <button
          className="ml-auto underline underline-offset-2"
          onClick={async () => {
            try {
              localStorage.clear();
            } catch {}
            await resetDb();
            location.reload();
          }}
        >
          Start over
        </button>
      </div>
    </div>
  );
}

function Loading({ text, pct }: { text: string; pct: number | null }) {
  return (
    <div className="mx-auto max-w-md px-4 py-24 text-center">
      <p className="text-lg font-medium">{text}</p>
      {pct != null && (
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-mist">
          <div className="h-full bg-green" style={{ width: `${pct}%` }} />
        </div>
      )}
      <p className="mt-3 text-sm text-muted">The whole app, with its own database, runs inside this page. Nothing is sent anywhere.</p>
    </div>
  );
}

/* Links inside emails point at preview.invalid; open them inside the preview. */
document.addEventListener(
  "click",
  (e) => {
    const a = (e.target as HTMLElement).closest?.("a");
    if (!a || e.defaultPrevented) return;
    const raw = a.getAttribute("href") ?? "";
    let u: URL;
    try {
      u = new URL(raw, "https://preview.invalid");
    } catch {
      return;
    }
    if (raw.startsWith("/") || u.host === "preview.invalid") {
      e.preventDefault();
      nav.go(u.pathname + u.search);
    }
  },
  true,
);

async function fetchAll(files: string[], onProgress: (pct: number) => void) {
  const sizes: Record<string, number> = { "pglite.wasm": 9465583, "initdb.wasm": 299102, "pglite-data.b64.txt": 8397392 };
  const total = files.reduce((s, f) => s + (sizes[f] ?? 1), 0);
  let got = 0;
  return Promise.all(
    files.map(async (f) => {
      const res = await fetch(f);
      if (!res.ok || !res.body) throw new Error(`Could not load ${f}`);
      const reader = res.body.getReader();
      const parts: Uint8Array[] = [];
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        parts.push(value);
        got += value.length;
        onProgress(Math.min(100, (got / total) * 100));
      }
      return new Blob(parts as BlobPart[]);
    }),
  );
}

const root = createRoot(document.getElementById("root")!, {
  // Redirects are thrown like in Next; they're navigation, not errors.
  onCaughtError: (e) => {
    if (!(e instanceof RedirectSignal)) console.error(e);
  },
});
root.render(<Loading text="Loading the app (16 MB, first visit only)…" pct={0} />);
fetchAll(["pglite.wasm", "initdb.wasm", "pglite-data.b64.txt"], (pct) => root.render(<Loading text="Loading the app (16 MB, first visit only)…" pct={pct} />))
  .then(async ([wasm, initdb, data]) => {
    provideAssets({
      wasm: await WebAssembly.compile(await wasm.arrayBuffer()),
      initdb: await WebAssembly.compile(await initdb.arrayBuffer()),
      data: new Blob([Uint8Array.from(atob(await data.text()), (c) => c.charCodeAt(0))]),
    });
    root.render(<App />);
  })
  .catch((e) => root.render(<Loading text={`Couldn't start the preview: ${e?.message ?? e}`} pct={null} />));
