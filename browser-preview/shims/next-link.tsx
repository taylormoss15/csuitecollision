import type { AnchorHTMLAttributes } from "react";
import { nav } from "../router";

export default function Link({ href, onClick, ...p }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; prefetch?: boolean }) {
  const { prefetch: _ignored, ...rest } = p as typeof p & { prefetch?: boolean };
  return (
    <a
      href={href}
      {...rest}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented || e.metaKey || e.ctrlKey || !href.startsWith("/")) return;
        e.preventDefault();
        nav.go(href);
      }}
    />
  );
}
