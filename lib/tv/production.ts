/**
 * Month-to-date production for one location: dollars and cars delivered
 * against the month's target, pace, and the open cars that close the gap.
 * Used by the shop TV and the owner home so both always agree. Server only.
 *
 * Sources, in order:
 *  - target: production_target for the month, else monthly ROs × average RO
 *    from the shop profile (the same guess the owner home has always used);
 *  - work days: production_target.work_days, else Monday–Friday;
 *  - delivered and open cars: repair_order rows once a management system
 *    connector fills them, else lib/connectors/sample-production.ts (sample: true).
 * All dates are the location's own calendar (location.time_zone).
 */
import "server-only";
import type { Db } from "@/lib/db";
import type { ShopProfile } from "@/lib/scoring/leaks";
import { SAMPLE_OPEN_ROS, SAMPLE_PACE_FACTOR } from "@/lib/connectors/sample-production";

export interface GapCar {
  vehicle: string;
  value: number;
  status: string;
  /** Something outside the shop's hands holds the car (parts, approval, calibration, sublet). */
  blocked: boolean;
  dueOn: string | null;
}

export interface Production {
  /** e.g. "December" */
  monthName: string;
  today: string;
  workDay: number;
  workDays: number;
  target: number | null;
  carsTarget: number | null;
  delivered: number;
  deliveredCars: number;
  deliveredToday: number;
  /** Projected month-end dollars at today's pace; null before the first work day ends. */
  pace: number | null;
  /** Target minus pace; negative means ahead. */
  gap: number | null;
  /** Open cars due this month, ranked to cover the gap (or the next cars out when ahead). */
  cars: GapCar[];
  carsTotal: number;
  sample: boolean;
}

const BLOCKERS = /(parts|hold|back.?order|wait|approv|calibrat|sublet|supplement)/i;

/** YYYY-MM-DD for "now" on the location's calendar. */
export function localDay(timeZone: string, now = new Date()): string {
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  } catch {
    return now.toISOString().slice(0, 10);
  }
}

const addDays = (day: string, n: number) => {
  const d = new Date(day + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

/** Monday–Friday of the month that holds `day`. */
export function weekdaysOf(day: string): string[] {
  const first = day.slice(0, 8) + "01";
  const out: string[] = [];
  for (let d = first; d.slice(0, 7) === day.slice(0, 7); d = addDays(d, 1)) {
    const wd = new Date(d + "T12:00:00Z").getUTCDay();
    if (wd !== 0 && wd !== 6) out.push(d);
  }
  return out;
}

export async function productionFor(db: Db, locationId: string, profile: ShopProfile | null, now = new Date()): Promise<Production> {
  const [loc] = await db.query<{ time_zone: string }>("select time_zone from location where id = $1", [locationId]);
  const today = localDay(loc?.time_zone ?? "America/Denver", now);
  const month = today.slice(0, 8) + "01";
  const monthName = new Date(month + "T12:00:00Z").toLocaleDateString("en-US", { month: "long", timeZone: "UTC" });

  const [pt] = await db.query<{ sales: string; cars: number | null; days: string[] | null }>(
    "select sales_target_cents::text as sales, cars_target as cars, work_days::text[] as days from production_target where location_id = $1 and month = $2",
    [locationId, month],
  );
  const days = pt?.days?.length ? [...pt.days].sort() : weekdaysOf(today);
  const workDays = days.length;
  const workDay = days.filter((d) => d <= today).length;
  const lastDay = days[days.length - 1] ?? addDays(month, 27);
  const target = pt ? Number(pt.sales) / 100 : profile ? profile.monthlyROs * profile.avgRO : null;
  const carsTarget = pt?.cars ?? profile?.monthlyROs ?? null;

  const [{ n }] = await db.query<{ n: number }>("select count(*)::int as n from repair_order where location_id = $1", [locationId]);
  const sample = n === 0;

  let delivered: number, deliveredCars: number, deliveredToday: number, open: GapCar[];
  if (!sample) {
    const tz = loc?.time_zone ?? "America/Denver";
    const [d] = await db.query<{ dollars: string | null; cars: number; today: number }>(
      `select sum(total_cents)::text as dollars, count(*)::int as cars,
              count(*) filter (where (delivered_at at time zone $3)::date = $4::date)::int as today
         from repair_order
        where location_id = $1 and not coalesce(is_total_loss, false)
          and (delivered_at at time zone $3)::date >= $2::date and (delivered_at at time zone $3)::date <= $4::date`,
      [locationId, month, tz, today],
    );
    delivered = Number(d?.dollars ?? 0) / 100;
    deliveredCars = d?.cars ?? 0;
    deliveredToday = d?.today ?? 0;
    const rows = await db.query<{ vehicle: string | null; total: string | null; status: string | null; due: string | null }>(
      `select nullif(concat_ws(' ', v.year, v.make, v.model), '') as vehicle, ro.total_cents::text as total, ro.status, ro.promise_date::text as due
         from repair_order ro left join vehicle v on v.id = ro.vehicle_id
        where ro.location_id = $1 and ro.delivered_at is null and not coalesce(ro.is_total_loss, false)
          and ro.vehicle_in_at is not null and (ro.promise_date is null or ro.promise_date <= $2::date)`,
      [locationId, lastDay],
    );
    open = rows.map((r) => ({
      vehicle: r.vehicle ?? "Vehicle",
      value: Number(r.total ?? 0) / 100,
      status: r.status ?? "In progress",
      blocked: BLOCKERS.test(r.status ?? ""),
      dueOn: r.due,
    }));
  } else {
    const share = workDays ? workDay / workDays : 0;
    const avg = profile?.avgRO ?? 3500;
    delivered = target ? Math.round((target * share * SAMPLE_PACE_FACTOR) / 100) * 100 : 0;
    deliveredCars = carsTarget ? Math.round(carsTarget * share * SAMPLE_PACE_FACTOR) : 0;
    deliveredToday = days.includes(today) && carsTarget && workDays ? Math.max(1, Math.round(carsTarget / workDays)) : 0;
    open = SAMPLE_OPEN_ROS.map((c) => {
      const due = addDays(today, c.dueInDays);
      return {
        vehicle: c.vehicle,
        value: Math.round((avg * c.avgMultiple) / 10) * 10,
        status: c.status,
        blocked: BLOCKERS.test(c.status),
        dueOn: due > lastDay ? lastDay : due,
      };
    });
  }

  const pace = workDay > 0 ? Math.round(((delivered / workDay) * workDays) / 100) * 100 : null;
  const gap = pace != null && target != null ? target - pace : null;

  // Soonest due first, bigger tickets first on the same day; stop once the gap is covered.
  const ranked = [...open].sort((a, b) => (a.dueOn ?? "9999").localeCompare(b.dueOn ?? "9999") || b.value - a.value);
  const cars: GapCar[] = [];
  let sum = 0;
  for (const c of ranked) {
    if (cars.length >= 7) break;
    if (gap != null && gap > 0 && sum >= gap) break;
    if ((gap == null || gap <= 0) && cars.length >= 5) break;
    cars.push(c);
    sum += c.value;
  }

  return { monthName, today, workDay, workDays, target, carsTarget, delivered, deliveredCars, deliveredToday, pace, gap, cars, carsTotal: sum, sample };
}
