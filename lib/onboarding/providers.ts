/**
 * Connector catalogue for onboarding: "What does your shop use?"
 *
 * EDIT FREELY: Taylor owns this list. Order within a category is display
 * order. `connect` says how the shop links the system:
 *  - "oauth":    shop signs in right on our page (popup), we never see a password
 *  - "approve":  shop approves us inside the vendor's own app or marketplace
 *  - "file":     shop exports a file (or a small desktop agent sends it)
 *  - "ours":     our own product, switched on, nothing to connect
 *  - "manual":   no integration yet; we collect it by hand or set it up with them
 * `verify: true` = method still needs confirming with the vendor.
 */
import type { IntegrationId } from "@/lib/scoring/config";

export type ConnectMethod = "oauth" | "approve" | "file" | "ours" | "manual";

export interface Provider {
  id: string;
  name: string;
  connect: ConnectMethod;
  verify?: boolean;
  note?: string;
  /** Data feeds this provider gives us, when different from its category's `feeds`. */
  feeds?: IntegrationId[];
}

export interface ProviderCategory {
  id: string;
  name: string;
  question: string;
  feeds: IntegrationId[];
  required: boolean; // required for a non-provisional score
  /** Shop can connect more than one provider in this category. */
  multi?: boolean;
  /** Provider ids switched on by default. */
  defaultOn?: string[];
  providers: Provider[];
}

export const PROVIDER_CATEGORIES: ProviderCategory[] = [
  {
    id: "finance",
    name: "Finances",
    question: "What do you keep your books in?",
    feeds: ["accounting"],
    required: true,
    providers: [
      { id: "qbo", name: "QuickBooks Online", connect: "oauth" },
      { id: "qbd", name: "QuickBooks Desktop", connect: "file", note: "Web Connector or a small desktop agent" },
      { id: "xero", name: "Xero", connect: "oauth" },
      { id: "sage", name: "Sage Intacct", connect: "approve", verify: true },
      { id: "netsuite", name: "NetSuite", connect: "approve", verify: true, note: "Mostly MSOs" },
      { id: "cpa", name: "My bookkeeper / CPA handles it", connect: "manual", note: "We invite them to connect" },
    ],
  },
  {
    id: "management",
    name: "Management system",
    question: "What runs your shop floor and repair orders?",
    feeds: ["management"],
    required: true,
    providers: [
      { id: "ccc_one", name: "CCC ONE Repair Workflow", connect: "approve", note: "Approved inside CCC ONE (CCC Secure Share)" },
      { id: "mitchell_rc", name: "Mitchell RepairCenter / Mitchell Manage", connect: "approve", verify: true },
      { id: "rome", name: "Rome Technologies", connect: "approve", verify: true },
      { id: "shopmonkey", name: "Shopmonkey", connect: "oauth", verify: true },
      { id: "tekmetric", name: "Tekmetric", connect: "approve", verify: true },
      { id: "shopware", name: "Shop-Ware", connect: "approve", verify: true },
      { id: "booster", name: "BodyShop Booster", connect: "approve", verify: true },
      { id: "other_ms", name: "Something else / whiteboard and spreadsheets", connect: "manual" },
    ],
  },
  {
    id: "estimating",
    name: "Estimating",
    question: "What do you write estimates in?",
    feeds: ["estimating"],
    required: true,
    providers: [
      { id: "ccc_est", name: "CCC ONE Estimating", connect: "approve", note: "CCC Secure Share" },
      { id: "mitchell_est", name: "Mitchell Cloud Estimating", connect: "approve", verify: true },
      { id: "qapter", name: "Solera Qapter (Audatex)", connect: "approve", verify: true },
      { id: "bms", name: "Other: upload estimate files (CIECA BMS/EMS)", connect: "file" },
    ],
  },
  {
    id: "hr",
    name: "HR and payroll",
    question: "How do you pay your people?",
    feeds: ["payroll"],
    required: false,
    providers: [
      { id: "gusto", name: "Gusto", connect: "oauth" },
      { id: "adp", name: "ADP (RUN / Workforce Now)", connect: "approve", note: "ADP Marketplace" },
      { id: "paychex", name: "Paychex", connect: "approve", verify: true },
      { id: "bamboo", name: "BambooHR", connect: "oauth", verify: true },
      { id: "qbpayroll", name: "QuickBooks Payroll", connect: "oauth", note: "Comes with the QuickBooks connection", feeds: ["payroll", "accounting"] },
      { id: "paylocity", name: "Paylocity", connect: "approve", verify: true },
      { id: "paycom", name: "Paycom", connect: "approve", verify: true },
      { id: "rippling", name: "Rippling", connect: "oauth", verify: true },
      { id: "ukg", name: "UKG", connect: "approve", verify: true },
    ],
  },
  {
    id: "parts",
    name: "Parts ordering",
    question: "Where do you order parts?",
    feeds: ["partsPlatforms"],
    required: false,
    providers: [
      { id: "partstrader", name: "PartsTrader", connect: "approve", verify: true },
      { id: "oec", name: "OEC CollisionLink", connect: "approve", verify: true },
      { id: "ccc_parts", name: "CCC Parts", connect: "approve", verify: true },
      { id: "phone_parts", name: "Phone / vendor portals", connect: "manual", note: "We use vendor statements" },
    ],
  },
  {
    id: "phones",
    name: "Phones",
    question: "What phone systems do you use? Pick all that apply.",
    feeds: ["phones"],
    required: false,
    multi: true,
    providers: [
      { id: "csuite_front", name: "C Suite front desk (ours)", connect: "ours" },
      { id: "goto", name: "GoTo Connect", connect: "oauth", verify: true },
      { id: "podium_phones", name: "Podium Phones", connect: "oauth", verify: true },
      { id: "heylily", name: "Hey Lily", connect: "approve", verify: true },
      { id: "weave", name: "Weave", connect: "approve", verify: true },
      { id: "ringcentral", name: "RingCentral", connect: "oauth" },
      { id: "nextiva", name: "Nextiva", connect: "approve", verify: true },
      { id: "dialpad", name: "Dialpad", connect: "oauth", verify: true },
      { id: "landline", name: "Landline / basic carrier", connect: "manual" },
    ],
  },
  {
    id: "texting",
    name: "Customer texting and reviews",
    question: "How do you text customers and ask for reviews?",
    feeds: ["texting", "googleBusiness"],
    required: false,
    multi: true,
    providers: [
      { id: "csuite_text", name: "C Suite texting (ours)", connect: "ours", feeds: ["texting", "googleBusiness", "survey"] },
      { id: "google", name: "Google Business Profile", connect: "oauth", feeds: ["googleBusiness"] },
      { id: "podium", name: "Podium", connect: "oauth", verify: true },
      { id: "kenect", name: "Kenect", connect: "approve", verify: true },
      { id: "broadly", name: "Broadly", connect: "approve", verify: true },
      { id: "ccc_engage", name: "Texting inside CCC ONE", connect: "approve", verify: true, feeds: ["texting"] },
    ],
  },
  {
    id: "scans",
    name: "Scans and calibrations",
    question: "Who does your scans and ADAS calibrations?",
    feeds: ["scanTools"],
    required: false,
    providers: [
      { id: "astech", name: "asTech", connect: "approve", verify: true },
      { id: "repairify", name: "Repairify", connect: "approve", verify: true },
      { id: "airpro", name: "AirPro Diagnostics", connect: "approve", verify: true },
      { id: "oem_tools", name: "OEM scan tools in-house", connect: "file", note: "Upload scan reports" },
      { id: "sublet", name: "Sublet to a calibration shop", connect: "manual" },
    ],
  },
  {
    id: "training",
    name: "Training",
    question: "Where does your team's training live?",
    feeds: [],
    required: false,
    multi: true,
    defaultOn: ["csuite_lms"],
    providers: [
      { id: "csuite_lms", name: "C Suite Collision LMS (on by default)", connect: "ours" },
      { id: "collision_advice", name: "Collision Advice", connect: "approve", verify: true },
      { id: "icar", name: "I-CAR (training records, Gold Class status)", connect: "manual", verify: true },
    ],
  },
];

/** Display order on the Connect step: slowest-to-tabulate first (Taylor, Dec 15). */
export const CONNECT_ORDER = ["estimating", "management", "finance", "hr", "parts", "phones", "texting", "scans", "training"];

/** Categories we start crunching first because they take longest to tabulate. */
export const START_FIRST = ["estimating", "management"];

const ALL = PROVIDER_CATEGORIES.flatMap((c) => c.providers.map((p) => ({ ...p, category: c.id })));
export const findProvider = (id: string) => ALL.find((p) => p.id === id);
export const findCategory = (id: string) => PROVIDER_CATEGORIES.find((c) => c.id === id);
export const feedsOf = (providerId: string): IntegrationId[] => {
  const p = ALL.find((x) => x.id === providerId);
  if (!p) return [];
  return p.feeds ?? findCategory(p.category)!.feeds;
};
