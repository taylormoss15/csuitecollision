/**
 * Shop events that explain a bump or dip on the weekly chart (hail, a lost DRP,
 * a new dealer partner). Editable list: add kinds here, nowhere else.
 * Stored in `location_event` (db/migrations/0003_location_event.sql).
 */
export type EventTone = "good" | "bad" | "neutral";

export interface EventKind {
  id: string;
  label: string;
  tone: EventTone;
}

export const EVENT_KINDS: EventKind[] = [
  { id: "hail", label: "Hail storm", tone: "neutral" },
  { id: "winter_storm", label: "Bad winter storm", tone: "bad" },
  { id: "drp_gained", label: "Gained a DRP", tone: "good" },
  { id: "drp_lost", label: "Lost a DRP", tone: "bad" },
  { id: "partner_added", label: "Added a dealership partner", tone: "good" },
  { id: "partner_lost", label: "Lost a dealership partner", tone: "bad" },
  { id: "staff_added", label: "Key hire", tone: "good" },
  { id: "staff_lost", label: "Key person left", tone: "bad" },
  { id: "facility", label: "Shop closed or remodeled", tone: "bad" },
  { id: "system_change", label: "Changed systems", tone: "neutral" },
  { id: "other", label: "Something else", tone: "neutral" },
];

export const eventKind = (id: string) => EVENT_KINDS.find((k) => k.id === id) ?? EVENT_KINDS.at(-1)!;

export interface ShopEvent {
  id?: string;
  /** ISO date (yyyy-mm-dd). */
  on: string;
  kind: string;
  /** Short words the owner typed, e.g. "Closed 3 days". */
  note?: string | null;
}
