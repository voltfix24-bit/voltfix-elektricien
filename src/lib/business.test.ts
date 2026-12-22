import { describe, expect, it } from "vitest";
import { business } from "./business";
import { aggregateRating } from "@/data/reviews";

describe("confirmed VoltFix business profile", () => {
  it("is open all seven days for the whole day", () => {
    expect(business.openingHours).toEqual([{
      days: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
      opens: "00:00", closes: "23:59",
    }]);
  });
  it("uses the active business listing rather than the street pin", () => {
    expect(business.googlePlaceId).toBe("ChIJwXV-DD_jxUcRTe3MYP9asN0");
    expect(business.hasMap).toContain(`place_id:${business.googlePlaceId}`);
  });
  it("has the corrected street address and postcode", () => {
    expect(business.streetAddress).toBe("Jacob van Lennepkade 142");
    expect(business.postalCode).toBe("1053 MV");
  });
  it("matches the freshly read Google rating and review count", () => {
    expect(aggregateRating.ratingValue).toBe(5);
    expect(aggregateRating.reviewCount).toBe(81);
  });
  it("points every review score at the verified active listing", () => {
    expect(business.googleReviewsUrl).toBe(
      "https://maps.google.com/maps?cid=15974367931170352461",
    );
    expect(business.googleReviewsUrl).toBe(business.googleMapsPlace);
  });
});
describe("één aankomstboodschap zonder minuten, op de hele site", () => {
  const MINUTES = /\d+\s*[-–]?\s*(min\b|minuten|minuut|minutes?)|PT\d+M|processingTime|binnen (het|een) uur|within (the|an) hour/i;

  it("de bron noemt 24/7 en de telefoon, geen minuten (NL en EN)", async () => {
    const b = await import("./business");
    for (const text of [b.arrivalByPhoneNl, b.arrivalByPhoneEn, b.arrivalByPhoneSentenceNl, b.arrivalByPhoneSentenceEn]) {
      expect(text).toContain("24/7");
      expect(text).toMatch(/telefoon|phone|call/i);
      expect(text).not.toMatch(MINUTES);
    }
  });

  it("er is geen oude minutenbelofte of padbeperking meer", async () => {
    const b: Record<string, unknown> = await import("./business");
    for (const name of ["responsePromiseNl", "responsePromiseEn", "responsePromiseMinutes", "isArrivalByPhonePath"]) {
      expect(b[name]).toBeUndefined();
    }
  });

  it("bedrijfsgegevens voor zoekmachines noemen de boodschap en geen minuten", async () => {
    const { localBusinessSchema } = await import("./seo");
    const b = await import("./business");
    for (const locale of ["nl", "en"] as const) {
      const json = JSON.stringify(localBusinessSchema(locale));
      expect(json).not.toMatch(MINUTES);
      expect(json).toContain(locale === "en" ? b.arrivalByPhoneEn : b.arrivalByPhoneNl);
    }
  });

  it("spoeddienst-schema heeft geen processingTime en geen minuten", async () => {
    const { serviceSchema } = await import("./seo");
    for (const locale of ["nl", "en"] as const) {
      const json = JSON.stringify(serviceSchema({ name: "Spoed", description: "x", path: "/spoed-elektricien-amsterdam", locale, emergency: true }));
      expect(json).not.toMatch(MINUTES);
    }
  });

  it("de automatische FAQ over aankomst gebruikt de boodschap, zonder minuten", async () => {
    const { faqSchema } = await import("./seo");
    const b = await import("./business");
    for (const locale of ["nl", "en"] as const) {
      const json = JSON.stringify(faqSchema([{ q: "Vraag", a: "Antwoord" }], locale));
      expect(json).not.toMatch(MINUTES);
      expect(json).toContain(locale === "en" ? b.arrivalByPhoneSentenceEn : b.arrivalByPhoneSentenceNl);
    }
  });

  it("nergens in de site staat een aankomstbelofte in minuten (scripts/check-response-promise.mjs)", async () => {
    const { execFileSync } = await import("node:child_process");
    expect(() => execFileSync("node", ["scripts/check-response-promise.mjs"], { stdio: "pipe" })).not.toThrow();
  });

  it("15 jaar actief in Amsterdam, los van de oprichtingsdatum", async () => {
    const { business } = await import("./business");
    expect(business.yearsInAmsterdam).toBe(15);
    expect(business.foundingDate).toBe("2023");
  });
});
describe("privacy van de monteurs: alleen voornamen", () => {
  it("de gegevens voor zoekmachines noemen geen profiel, foto of diploma's van een persoon", async () => {
    const { localBusinessSchema } = await import("./seo");
    for (const locale of ["nl", "en"] as const) {
      const graph = localBusinessSchema(locale)["@graph"] as Record<string, unknown>[];
      const people = graph.filter((node) => node["@type"] === "Person");
      expect(people.map((node) => node.name)).toEqual(["Hassan", "Nasser"]);
      for (const node of people)
        for (const key of ["sameAs", "image", "familyName", "alumniOf", "hasCredential"]) expect(node).not.toHaveProperty(key);
    }
  });

  it("ook in de teamgegevens en in llms.txt staat er niets van", async () => {
    const { readFileSync } = await import("node:fs");
    const text = JSON.stringify(business.team) + readFileSync("public/llms.txt", "utf8");
    expect(text).not.toMatch(/linkedin\.com\/in\/|\/images\/team\/|College|NIKTA|Stipel/i);
  });
});
