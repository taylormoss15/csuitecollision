"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { LeadForm } from "./LeadForm";

export function LeadDialog({ open, onClose, source }: { open: boolean; onClose: () => void; source: string }) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      document.documentElement.style.overflow = "hidden";
    } else if (!open && dialog.open) {
      dialog.close();
    }
    if (!open) document.documentElement.style.overflow = "";
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby="lead-title"
      aria-describedby="lead-desc"
      onClose={onClose}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      className="lead-dialog m-auto w-[min(100%-1.5rem,30rem)] max-h-[calc(100dvh-1.5rem)] overflow-y-auto rounded-card bg-white p-0 text-ink shadow-[0_24px_80px_-12px_rgba(16,17,16,0.35)] backdrop:bg-ink/50"
    >
      {open && (
        <div className="relative p-6 sm:p-8">
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 inline-flex size-9 items-center justify-center rounded-control text-muted transition-colors hover:bg-mist hover:text-ink"
          >
            <X className="size-[18px]" aria-hidden="true" />
            <span className="sr-only">Close</span>
          </button>
          <LeadForm source={source} onDone={onClose} />
        </div>
      )}
    </dialog>
  );
}
