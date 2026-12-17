/**
 * Who can see and do what in the dashboard. Client-safe (no server imports).
 *
 * Each role starts with a default set of capabilities. The owner can switch on
 * extras for one person on the Team page (stored in membership.grants), e.g.
 * show a manager the P&L. Change the defaults here; components only ask `can()`.
 */

export type Cap =
  | "all_locations" // every location in the organization, and the roll-up
  | "shop_dollars" // leak dollars, production dollars, target values
  | "financials" // net profit, P&L metrics, A/R, short-pays
  | "team_numbers" // other people's numbers, lessons and activity
  | "team_manage" // invite people, change roles and access
  | "plan_edit" // set targets, tick steps, assign lessons
  | "insights" // weekly findings and score trend
  | "connections" // add and fix data connections
  | "billing"; // plan, card, cancel

export type MemberRole =
  | "owner"
  | "regional"
  | "manager"
  | "bookkeeper"
  | "estimator"
  | "parts"
  | "front_desk"
  | "painter"
  | "tech"
  | "partner_viewer";

export const CAP_LABEL: Record<Cap, string> = {
  all_locations: "All locations and the roll-up",
  shop_dollars: "Dollars: leaks, production, target values",
  financials: "Financials: net profit, P&L, A/R",
  team_numbers: "Everyone's numbers and lessons",
  team_manage: "Invite people and change access",
  plan_edit: "Edit the action plan",
  insights: "Weekly insights",
  connections: "Data connections",
  billing: "Plan and billing",
};

const ALL: Cap[] = Object.keys(CAP_LABEL) as Cap[];

export const ROLE_DEFAULTS: Record<MemberRole, Cap[]> = {
  owner: ALL,
  regional: ["all_locations", "shop_dollars", "team_numbers", "plan_edit", "insights"],
  manager: ["shop_dollars", "team_numbers", "plan_edit", "insights"],
  bookkeeper: ["financials", "shop_dollars", "connections"],
  estimator: [],
  parts: [],
  front_desk: [],
  painter: [],
  tech: [],
  partner_viewer: [],
};

/** Extras the owner may switch on for one person. Owner-only powers stay with owners. */
export const GRANTABLE: Cap[] = ["financials", "shop_dollars", "team_numbers", "plan_edit", "insights", "connections", "billing"];

export const ROLE_NAME: Record<MemberRole, string> = {
  owner: "Owner / partner",
  regional: "MSO regional manager",
  manager: "Manager",
  bookkeeper: "Bookkeeper / office",
  estimator: "Estimator",
  parts: "Parts",
  front_desk: "Front desk",
  painter: "Painter",
  tech: "Tech",
  partner_viewer: "Partner (view only)",
};

/** One line per role for the "Who sees what" page. */
export const ROLE_SUMMARY: Record<MemberRole, { sees: string; does: string }> = {
  owner: { sees: "Everything, for every location they own", does: "Plan, billing, connections, invites and access" },
  regional: { sees: "Their locations ranked, and each shop's dashboard", does: "Set targets across shops" },
  manager: { sees: "All metrics and people, stalled cars, targets", does: "Run the morning meeting, set targets" },
  bookkeeper: { sees: "Financials, A/R, short-pays, the books connection", does: "Fix the books and chase billing" },
  estimator: { sees: "Estimating numbers vs top shops, the estimate checker", does: "Fix estimates before they're locked" },
  parts: { sees: "Parts numbers, open credits, parts holds", does: "Chase credits, cut holds" },
  front_desk: { sees: "Updates due, follow-ups, reviews", does: "Send updates, reply to reviews" },
  painter: { sees: "Their own hours against target", does: "Nothing to manage" },
  tech: { sees: "Their own hours against target", does: "Nothing to manage" },
  partner_viewer: { sees: "Scores only", does: "Nothing to manage" },
};

export const isRole = (r: string): r is MemberRole => r in ROLE_DEFAULTS;

export function capsOf(role: string, grants: readonly string[] = []): Set<Cap> {
  const base = isRole(role) ? ROLE_DEFAULTS[role] : [];
  const extra = grants.filter((g): g is Cap => (GRANTABLE as string[]).includes(g));
  return new Set([...base, ...extra]);
}
