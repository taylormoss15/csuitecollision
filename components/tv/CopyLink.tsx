"use client";
import { useState } from "react";
import { buttonClass } from "@/components/ui/Button";

/** The TV link in a read-only box with a copy button. */
export function CopyLink({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <label htmlFor="tv-link" className="sr-only">
        TV link
      </label>
      <input
        id="tv-link"
        readOnly
        value={url}
        onFocus={(e) => e.currentTarget.select()}
        className="min-h-11 min-w-0 flex-1 rounded-control border border-line bg-mist px-3 font-mono text-sm"
      />
      <button
        type="button"
        className={buttonClass({ variant: "secondary" })}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url);
            setCopied(true);
            setTimeout(() => setCopied(false), 2500);
          } catch {}
        }}
      >
        {copied ? "Copied" : "Copy link"}
      </button>
      <span className="sr-only" aria-live="polite">
        {copied ? "Link copied" : ""}
      </span>
    </div>
  );
}
