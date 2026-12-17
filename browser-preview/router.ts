/** Tiny in-memory router for the browser preview (stands in for Next's router). */
type Listener = () => void;
const listeners = new Set<Listener>();
const KEY = "csuite-preview-path";

function initial() {
  try {
    return localStorage.getItem(KEY) || "/onboarding";
  } catch {
    return "/onboarding";
  }
}

export const nav = {
  url: initial(),
  version: 0,
  get path() {
    return nav.url.split("?")[0];
  },
  get search() {
    return new URLSearchParams(nav.url.split("?")[1] ?? "");
  },
  go(url: string) {
    const u = new URL(url, "https://preview.invalid");
    nav.url = u.pathname + u.search;
    nav.version++;
    try {
      localStorage.setItem(KEY, nav.url);
    } catch {}
    window.scrollTo(0, 0);
    emit();
  },
  refresh() {
    nav.version++;
    emit();
  },
  subscribe(l: Listener) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
};

let pending = false;
export function refreshSoon() {
  if (pending) return;
  pending = true;
  setTimeout(() => {
    pending = false;
    nav.refresh();
  }, 0);
}

function emit() {
  for (const l of listeners) l();
}
