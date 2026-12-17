import { useSyncExternalStore } from "react";
import { nav } from "../router";

export class RedirectSignal extends Error {
  constructor(public url: string) {
    super("NEXT_REDIRECT");
  }
}
export class NotFoundSignal extends Error {
  constructor() {
    super("NEXT_NOT_FOUND");
  }
}
export function redirect(url: string): never {
  throw new RedirectSignal(url);
}
export function notFound(): never {
  throw new NotFoundSignal();
}
export function useRouter() {
  return {
    push: (u: string) => nav.go(u),
    replace: (u: string) => nav.go(u),
    refresh: () => nav.refresh(),
    back: () => history.back(),
    forward: () => history.forward(),
    prefetch: () => {},
  };
}
export function usePathname() {
  return useSyncExternalStore(nav.subscribe, () => nav.path);
}
export function useSearchParams() {
  const url = useSyncExternalStore(nav.subscribe, () => nav.url);
  return new URLSearchParams(url.split("?")[1] ?? "");
}
