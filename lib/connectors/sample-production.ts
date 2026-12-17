/**
 * Sample production for the shop TV and the owner home, until the CCC
 * connector fills repair_order. Fictional and shaped like repair_order rows,
 * so the real path and this one share all the math in lib/tv/production.ts.
 * Every screen that shows these says "sample".
 */

/** Open repair orders, relative to today: value is a multiple of the shop's average RO. */
export const SAMPLE_OPEN_ROS: { vehicle: string; avgMultiple: number; dueInDays: number; status: string }[] = [
  { vehicle: "2022 Subaru Outback", avgMultiple: 1.4, dueInDays: 0, status: "In detail" },
  { vehicle: "2020 Toyota Camry", avgMultiple: 1.25, dueInDays: 0, status: "Reassembly" },
  { vehicle: "2022 Ford F-150", avgMultiple: 2.65, dueInDays: 1, status: "In paint" },
  { vehicle: "2021 Tesla Model Y", avgMultiple: 3.3, dueInDays: 2, status: "Waiting on calibration" },
  { vehicle: "2019 Chevy Silverado", avgMultiple: 2.0, dueInDays: 2, status: "In body" },
  { vehicle: "2023 Honda CR-V", avgMultiple: 1.85, dueInDays: 3, status: "Parts back-ordered" },
  { vehicle: "2021 Jeep Grand Cherokee", avgMultiple: 1.1, dueInDays: 5, status: "On the frame rack" },
  { vehicle: "2018 Nissan Rogue", avgMultiple: 0.9, dueInDays: 6, status: "Waiting on approval" },
  { vehicle: "2022 Kia Telluride", avgMultiple: 2.2, dueInDays: 8, status: "Teardown" },
  { vehicle: "2020 Honda Accord", avgMultiple: 0.8, dueInDays: 9, status: "In body" },
];

/** How far behind pace the sample month runs (0.9 = 90% of where the shop should be). */
export const SAMPLE_PACE_FACTOR = 0.9;

/** Hours produced today vs target; needs the time clock or payroll connector. */
export const SAMPLE_HOURS_TODAY = { produced: 54, target: 60 };

/** Wins shown while the shop has fewer than three of its own this week. No names: these aren't real people. */
export const SAMPLE_WINS: { text: string; by: string }[] = [
  { text: "Estimate checker caught $412 of missed operations on a 2021 Silverado", by: "Estimating" },
  { text: "Paint produced 62 hours yesterday, the best day this month", by: "Paint team" },
  { text: "Zero cars stalled on approval at this morning's meeting", by: "Production meeting" },
];
