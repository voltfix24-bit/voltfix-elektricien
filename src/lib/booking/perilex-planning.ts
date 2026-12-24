import { amsterdamToday, planningTimezone, type PlanningPreference } from "./planning";
import type { PerilexBookingRoute, PerilexUrgency } from "./perilex-routing";

export function perilexRate(route: PerilexBookingRoute | null): PerilexUrgency | null {
  if (route === "fixed_existing_standard") return "standard";
  if (route === "fixed_existing_priority") return "priority_24h";
  return null;
}

// A preference has no exact start time. Reserve dates intersecting the next
// 24 hours for priority. Add elapsed hours before converting to Amsterdam (DST).
export function perilexWindow(rate: PerilexUrgency, now = new Date()) {
  const last = new Date(now.getTime() + 24 * 60 * 60 * 1000 - 1);
  const max = amsterdamToday(last);
  if (rate === "standard") {
    // Advance the calendar key, independently of the browser's timezone.
    const first = new Date(max + "T00:00:00Z");
    first.setUTCDate(first.getUTCDate() + 1);
    return { min: first.toISOString().slice(0, 10) };
  }
  const hour = new Intl.DateTimeFormat("en-GB", {
    timeZone: planningTimezone,
    hour: "2-digit",
    hourCycle: "h23",
  }).format(last);
  return { min: amsterdamToday(now), max, morningOnly: Number(hour) < 12 ? max : undefined };
}

export function conflictsWithRate(
  rate: PerilexUrgency | null,
  planning: PlanningPreference,
  now = new Date(),
) {
  if (!rate || planning.kind !== "specific_date" || !planning.date) return false;
  const { min, max, morningOnly } = perilexWindow(rate, now);
  return (
    planning.date < min ||
    (!!max && planning.date > max) ||
    (planning.date === morningOnly && planning.daypart === "afternoon")
  );
}
