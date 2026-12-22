import { describe, expect, it } from "vitest";
import {
  amsterdamNow,
  buildDayOption,
  canStillRequest,
  closedDayParts,
  generateDayOptions,
  openSlots,
  parseKey,
  SURCHARGE_FROM_HOUR,
} from "./schedule";

const ALL_HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19];
// Dinsdag 22 december 2026, wintertijd: Amsterdam = UTC + 1.
const at = (time: string, day = "2026-12-22") => amsterdamNow(new Date(`${day}T${time}:00+01:00`));
const hours = (dayKey: string, now: Date) =>
  openSlots(buildDayOption(parseKey(dayKey), now)).map((slot) => Number(slot.id.slice(0, 2)));

describe("voorkeurstijden", () => {
  it("toont op andere dagen elke tijd, ook 10 en 16 uur op een werkdag", () => {
    expect(hours("2026-12-23", at("09:00"))).toEqual(ALL_HOURS);
  });

  it("toont in het weekend elke tijd, ook 12, 13 en 17 uur", () => {
    expect(hours("2026-12-26", at("09:00"))).toEqual(ALL_HOURS);
    expect(hours("2026-12-27", at("09:00"))).toEqual(ALL_HOURS);
  });

  it("laat vandaag alleen voorbije en te nabije tijden weg", () => {
    expect(hours("2026-12-22", at("06:30"))).toEqual(ALL_HOURS);
    expect(hours("2026-12-22", at("09:59"))).toEqual([11, 12, 13, 14, 15, 16, 17, 18, 19]);
    expect(hours("2026-12-22", at("10:00"))).toEqual([12, 13, 14, 15, 16, 17, 18, 19]);
  });

  it("noemt een dagdeel pas voorbij als het om is", () => {
    const parts = (time: string) => {
      const now = at(time);
      return closedDayParts(buildDayOption(now, now), now);
    };
    expect(parts("09:59")).toEqual([]);
    expect(parts("10:00")).toEqual([{ part: "morning", over: false }]);
    expect(parts("11:59")).toEqual([{ part: "morning", over: false }]);
    expect(parts("12:00")).toEqual([{ part: "morning", over: true }]);
    expect(parts("16:00")).toEqual([
      { part: "morning", over: true },
      { part: "afternoon", over: false },
    ]);
  });

  it("meldt over andere dagen nooit dat een dagdeel dicht is", () => {
    const now = at("17:30");
    for (const day of generateDayOptions(now).filter((d) => d.key !== "2026-12-22"))
      expect(closedDayParts(day, now)).toEqual([]);
  });

  it("laat vandaag weg zodra er geen tijd meer over is en houdt drie dagen over", () => {
    expect(generateDayOptions(at("17:59")).map((d) => d.key)).toEqual([
      "2026-12-22",
      "2026-12-23",
      "2026-12-24",
    ]);
    expect(generateDayOptions(at("18:00")).map((d) => d.key)).toEqual([
      "2026-12-23",
      "2026-12-24",
      "2026-12-25",
    ]);
  });

  it("rekent de avondtoeslag vanaf hetzelfde uur, elke dag", () => {
    for (const key of ["2026-12-23", "2026-12-26"])
      for (const slot of buildDayOption(parseKey(key), at("09:00")).slots)
        expect(slot.surcharge).toBe(Number(slot.id.slice(0, 2)) >= SURCHARGE_FROM_HOUR);
  });

  it("keurt een keuze af die over het hele uur heen is gegaan", () => {
    expect(canStillRequest("2026-12-22", "11:00-12:00", at("09:59"))).toBe(true);
    expect(canStillRequest("2026-12-22", "11:00-12:00", at("10:00"))).toBe(false);
    expect(canStillRequest("2026-12-23", "08:00-09:00", at("23:59"))).toBe(true);
    expect(canStillRequest("2026-12-22", "19:00-20:00", at("00:05", "2026-12-23"))).toBe(false);
  });
});
