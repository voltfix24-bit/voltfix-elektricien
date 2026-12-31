import { expect, it } from "vitest";
import { plannerUrl } from "./planner-url";

const planner = "https://booking.voltfix.nl/online-boeken";
it.each(["en", "nl"])("geeft alleen de gekozen taal %s door", (lang) => {
  expect(plannerUrl(lang)).toBe(planner + "?lang=" + lang);
});
it.each([null, "en&test=1", "//example.test"])("houdt de vaste bestemming bij %s", (lang) => {
  expect(plannerUrl(lang)).toBe(planner);
});
