/**
 * Fictional demo shops. Every name and number here is made up for the demo
 * and must be labelled as sample data wherever it is shown.
 *
 * Each shop is built to show one story:
 *  - ridgeline:  a typical shop. Lands around Progressing; big estimating leak.
 *  - summit:     a top shop. Premier, close to Elite.
 *  - canyon:     great margins but skips scans. The safety gate caps it.
 *  - mesa:       just signed up, estimate data only. Provisional ranking.
 */
import type { ShopValues } from "./engine";

export interface SampleShop {
  id: string;
  name: string;
  city: string;
  profile: {
    monthlyROs: number;
    avgRO: number; // $ per repair order
    techs: number;
    /** Average missed $ per RO found by the estimate checker (drives the leak list). */
    missedPerRO: number;
  };
  connected: string[]; // integration ids connected
  values: ShopValues;
  /** 16 weekly overall scores, oldest first, for the earned-level vs pulse demo. */
  weekly: number[];
  /** Events on the weekly chart, by week index (0 = oldest week). */
  events?: { week: number; kind: string; note?: string }[];
}

export const SAMPLE_SHOPS: SampleShop[] = [
  {
    id: "ridgeline",
    name: "Ridgeline Collision (sample)",
    city: "Sample City, CO",
    profile: { monthlyROs: 95, avgRO: 3700, techs: 11, missedPerRO: 118 },
    connected: ["estimating", "management", "accounting", "payroll", "partsPlatforms", "googleBusiness", "listings"],
    values: {
      total_gp_pct: 37,
      net_profit_pct: 7,
      parts_gp_pct: 24,
      billing_leakage_pct: 1.8,
      dso_days: 27,
      hours_per_tech_day: 6.5,
      direct_labor_cost_pct: 23,
      labor_gp_pct: 54,
      touch_time: 2.6,
      key_to_key_days: 11,
      wip_ratio: 11.5,
      parts_accuracy_pct: 78,
      credits_over_30_pct: 4.5,
      supplement_ratio_pct: 16,
      post_production_supp_pct: 32,
      leakage_capture_pct: 66,
      close_rate_pct: 38,
      calls_answered_pct: null,
      followup_48h_pct: null,
      lead_response_min: null,
      reviews_per_100: 7,
      google_rating: 4.5,
      listing_accuracy_pct: 78,
      review_response_pct: 40,
      promise_hit_pct: 72,
      update_compliance_pct: null,
      nps: null,
      status_calls_per_ro: null,
      calibration_capture_pct: 72,
      scan_rate_pct: 88,
      comeback_rate_pct: null,
      rework_hours_pct: null,
    },
    // A slow month (weeks 9-11) dips below Progressing minus the buffer, then recovers:
    // the pulse warns and the badge shows "at risk", but there is no demotion.
    weekly: [51.2, 51.8, 52.4, 52.9, 53.1, 52.8, 53.4, 53.0, 46.4, 45.9, 46.6, 50.8, 52.1, 52.9, 53.3, 53.2],
    events: [
      { week: 8, kind: "winter_storm", note: "Closed 3 days, two techs out" },
      { week: 11, kind: "partner_added", note: "Sample dealer group sends overflow" },
    ],
  },
  {
    id: "summit",
    name: "Summit Auto Body (sample)",
    city: "Sample City, CO",
    profile: { monthlyROs: 140, avgRO: 4600, techs: 12, missedPerRO: 22 },
    connected: [
      "estimating", "management", "accounting", "payroll", "partsPlatforms", "phones", "texting",
      "googleBusiness", "listings", "survey", "scanTools", "manualLog",
    ],
    values: {
      total_gp_pct: 44,
      net_profit_pct: 15,
      parts_gp_pct: 31,
      billing_leakage_pct: 0.6,
      dso_days: 13,
      hours_per_tech_day: 9.5,
      direct_labor_cost_pct: 18.5,
      labor_gp_pct: 63,
      touch_time: 4.3,
      key_to_key_days: 6.5,
      wip_ratio: 6.5,
      parts_accuracy_pct: 93,
      credits_over_30_pct: 1.2,
      supplement_ratio_pct: 6,
      post_production_supp_pct: 11,
      leakage_capture_pct: 91,
      close_rate_pct: 55,
      calls_answered_pct: 95,
      followup_48h_pct: 90,
      lead_response_min: 8,
      reviews_per_100: 18,
      google_rating: 4.8,
      listing_accuracy_pct: 96,
      review_response_pct: 92,
      promise_hit_pct: 93,
      update_compliance_pct: 94,
      nps: 78,
      status_calls_per_ro: 0.6,
      calibration_capture_pct: 96,
      scan_rate_pct: 99,
      comeback_rate_pct: 0.9,
      rework_hours_pct: 1.4,
    },
    // Climbs across the Premier line and holds: shows a promotion after 2 checks.
    weekly: [78.4, 78.9, 79.5, 79.8, 80.4, 81.1, 81.9, 82.6, 83.2, 83.9, 84.5, 85.0, 85.6, 86.0, 86.5, 86.8],
    events: [
      { week: 3, kind: "drp_gained" },
      { week: 9, kind: "hail", note: "Busy month of hail repairs" },
    ],
  },
  {
    id: "canyon",
    name: "Canyon Creek Collision (sample)",
    city: "Sample City, CO",
    profile: { monthlyROs: 115, avgRO: 4200, techs: 9, missedPerRO: 64 },
    connected: ["estimating", "management", "accounting", "payroll", "partsPlatforms", "googleBusiness", "listings", "manualLog"],
    values: {
      total_gp_pct: 45,
      net_profit_pct: 17,
      parts_gp_pct: 33,
      billing_leakage_pct: 0.5,
      dso_days: 11,
      hours_per_tech_day: 10,
      direct_labor_cost_pct: 17.5,
      labor_gp_pct: 66,
      touch_time: 4.6,
      key_to_key_days: 5.8,
      wip_ratio: 5.8,
      parts_accuracy_pct: 94,
      credits_over_30_pct: 1,
      supplement_ratio_pct: 5,
      post_production_supp_pct: 9,
      leakage_capture_pct: 90,
      close_rate_pct: 58,
      calls_answered_pct: null,
      followup_48h_pct: null,
      lead_response_min: null,
      reviews_per_100: 15,
      google_rating: 4.7,
      listing_accuracy_pct: 95,
      review_response_pct: 85,
      promise_hit_pct: 92,
      update_compliance_pct: null,
      nps: null,
      status_calls_per_ro: null,
      calibration_capture_pct: 55,
      scan_rate_pct: 80,
      comeback_rate_pct: 2.8,
      rework_hours_pct: 3.5,
    },
    // Scores like a Premier shop, but the safety gate holds the badge at Advanced.
    weekly: [83.6, 83.9, 83.7, 84.2, 84.0, 84.5, 84.6, 84.3, 84.5, 84.8, 84.7, 85.0, 84.9, 85.2, 85.1, 85.3],
    events: [{ week: 6, kind: "drp_lost" }],
  },
  {
    id: "mesa",
    name: "Mesa Verde Auto Body (sample)",
    city: "Sample City, CO",
    profile: { monthlyROs: 55, avgRO: 3400, techs: 5, missedPerRO: 141 },
    connected: ["estimating", "management"],
    values: {
      touch_time: 2.4,
      key_to_key_days: 12.5,
      wip_ratio: 12,
      supplement_ratio_pct: 19,
      post_production_supp_pct: 38,
      leakage_capture_pct: 61,
      close_rate_pct: 34,
      promise_hit_pct: 68,
      calibration_capture_pct: 64,
      scan_rate_pct: 82,
    },
    weekly: [],
  },
];
