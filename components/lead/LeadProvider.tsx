"use client";

import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";
import { LeadDialog } from "./LeadDialog";

type LeadContextValue = { open: (source?: string) => void };

const LeadContext = createContext<LeadContextValue | null>(null);

export function LeadProvider({ children }: { children: ReactNode }) {
  const [isOpen, setOpen] = useState(false);
  const [source, setSource] = useState("site");
  const returnFocus = useRef<HTMLElement | null>(null);

  const open = useCallback((src = "site") => {
    returnFocus.current = document.activeElement as HTMLElement | null;
    setSource(src);
    setOpen(true);
  }, []);

  const close = useCallback(() => {
    setOpen(false);
    requestAnimationFrame(() => returnFocus.current?.focus());
  }, []);

  return (
    <LeadContext.Provider value={{ open }}>
      {children}
      <LeadDialog open={isOpen} onClose={close} source={source} />
    </LeadContext.Provider>
  );
}

export function useLead() {
  const ctx = useContext(LeadContext);
  if (!ctx) throw new Error("useLead must be used inside <LeadProvider>");
  return ctx;
}
