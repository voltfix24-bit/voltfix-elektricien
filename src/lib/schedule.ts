// Slot generator voor de planningstool.
// Genereert concrete 1-uurs aankomstslots (bijv. 14:00-15:00) in plaats van
// ruime dagdelen, zodat de klant weet binnen welk uur de elektricien arriveert.
// De website kent de agenda niet: elke tijd is een voorkeur. Toon daarom nooit
// dat iets vol zit; alleen vandaag vallen tijden af, omdat ze voorbij of te dichtbij zijn.

export type Lang = "nl" | "en";
export type SlotId = string; // bijv. "14:00-15:00"

export interface SlotOption {
  id: SlotId;
  label: string; // "14:00 – 15:00"
  time: string; // "Aankomst in dit uur" / "Arrival within this hour"
  surcharge?: boolean;
  /** Vandaag al voorbij, of te dichtbij om nog aan te vragen. */
  closed?: boolean;
}

export type DayPart = "morning" | "afternoon" | "evening";

export interface DayOption {
  key: string; // YYYY-MM-DD
  label: string; // Vandaag / Today / …
  dayName: string; // ma / mon
  dateLabel: string; // 12 nov / 12 Nov
  slots: SlotOption[];
}

const DAY_NAMES: Record<Lang, string[]> = {
  nl: ["zo", "ma", "di", "wo", "do", "vr", "za"],
  en: ["sun", "mon", "tue", "wed", "thu", "fri", "sat"],
};
const MONTHS: Record<Lang, string[]> = {
  nl: ["jan", "feb", "mrt", "apr", "mei", "jun", "jul", "aug", "sep", "okt", "nov", "dec"],
  en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
};

const RELATIVE: Record<Lang, { today: string; tomorrow: string; dayAfter: string; onDate: string }> = {
  nl: { today: "Vandaag", tomorrow: "Morgen", dayAfter: "Overmorgen", onDate: "Op datum" },
  en: { today: "Today", tomorrow: "Tomorrow", dayAfter: "Day after", onDate: "On date" },
};

// 1-uurs aankomstslots van 08:00 tot 20:00.
const SLOT_START_HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19];
export const SURCHARGE_FROM_HOUR = 18; // 18:00-20:00 = avondtoeslag

const DAY_PARTS: { part: DayPart; from: number; to: number }[] = [
  { part: "morning", from: 0, to: 12 },
  { part: "afternoon", from: 12, to: SURCHARGE_FROM_HOUR },
  { part: "evening", from: SURCHARGE_FROM_HOUR, to: 24 },
];

function fmtKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function fmtHour(h: number) {
  return `${String(h).padStart(2, "0")}:00`;
}

function slotLabel(start: number) {
  return `${fmtHour(start)} – ${fmtHour(start + 1)}`;
}

function slotArrivalText(lang: Lang) {
  return lang === "nl" ? "Aankomst in dit uur" : "Arrival within this hour";
}

function slotsForDay(isToday: boolean, lang: Lang, now: Date): SlotOption[] {
  const currentHour = now.getHours();

  return SLOT_START_HOURS.map((start) => ({
    id: `${fmtHour(start)}-${fmtHour(start + 1)}`,
    label: slotLabel(start),
    time: slotArrivalText(lang),
    surcharge: start >= SURCHARGE_FROM_HOUR,
    closed: isToday && currentHour >= start - 1,
  }));
}

export function openSlots(day: DayOption | undefined): SlotOption[] {
  return (day?.slots ?? []).filter((slot) => !slot.closed);
}

/**
 * De dagdelen van vandaag waarvoor niets meer te kiezen is. `over` is pas waar als het
 * dagdeel echt om is: om 10 uur kan er voor vanochtend niets meer bij, maar voorbij is die niet.
 */
export function closedDayParts(day: DayOption, now: Date): { part: DayPart; over: boolean }[] {
  if (day.key !== fmtKey(now)) return [];
  return DAY_PARTS.filter(({ from, to }) => {
    const slots = day.slots.filter((slot) => {
      const start = Number(slot.id.slice(0, 2));
      return start >= from && start < to;
    });
    return slots.length > 0 && slots.every((slot) => slot.closed);
  }).map(({ part, to }) => ({ part, over: now.getHours() >= to }));
}

export function buildDayOption(date: Date, now: Date = new Date(), lang: Lang = "nl"): DayOption {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const diff = Math.round((d.getTime() - today.getTime()) / 86_400_000);
  const isToday = diff === 0;
  const R = RELATIVE[lang];
  const label = diff === 0 ? R.today : diff === 1 ? R.tomorrow : diff === 2 ? R.dayAfter : R.onDate;
  return {
    key: fmtKey(d),
    label,
    dayName: DAY_NAMES[lang][d.getDay()],
    dateLabel: `${d.getDate()} ${MONTHS[lang][d.getMonth()]}`,
    slots: slotsForDay(isToday, lang, now),
  };
}

export function generateDayOptions(now: Date = new Date(), lang: Lang = "nl"): DayOption[] {
  const days: DayOption[] = [];

  for (let offset = 0; offset < 5 && days.length < 3; offset++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
    const day = buildDayOption(d, now, lang);
    // Vandaag valt weg zodra er geen tijd meer te kiezen is.
    if (openSlots(day).length > 0) days.push(day);
  }
  return days;
}

/**
 * "Nu" volgens de wandklok in Europe/Amsterdam, ongeacht de tijdzone van de
 * server (UTC) of de browser. Voorkomt SSR/hydration-mismatch op dagovergangen.
 */
export function amsterdamNow(base: Date = new Date()): Date {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Amsterdam",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).formatToParts(base);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  return new Date(
    get("year"),
    get("month") - 1,
    get("day"),
    get("hour") % 24,
    get("minute"),
    get("second"),
  );
}

export function parseKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

/** Kan deze voorkeur op dit moment nog aangevraagd worden? `now` = `amsterdamNow()`. */
export function canStillRequest(dayKey: string, slotId: SlotId, now: Date): boolean {
  if (dayKey < fmtKey(now)) return false;
  return openSlots(buildDayOption(parseKey(dayKey), now)).some((slot) => slot.id === slotId);
}
