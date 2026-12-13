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
describe("home- en spoedpagina's zonder 60-minutenbelofte", () => {
  it("geldt voor de vier gekoppelde routes en niet voor andere pagina's", async () => {
    const { isArrivalByPhonePath } = await import("./business");
    for (const p of ["/", "/en-gb", "/spoed-elektricien-amsterdam", "/en-gb/spoed-elektricien-amsterdam"]) {
      expect(isArrivalByPhonePath(p)).toBe(true);
    }
    expect(isArrivalByPhonePath("/groepenkast-amsterdam")).toBe(false);
  });

  it("bedrijfsgegevens voor zoekmachines noemen daar geen 60 minuten", async () => {
    const { localBusinessSchema } = await import("./seo");
    for (const locale of ["nl", "en"] as const) {
      const json = JSON.stringify(localBusinessSchema(locale, { arrivalByPhone: true }));
      expect(json).not.toMatch(/60\s*(min|minuten|minutes)|PT60M/i);
    }
  });

  it("15 jaar actief in Amsterdam, los van de oprichtingsdatum", async () => {
    const { business } = await import("./business");
    expect(business.yearsInAmsterdam).toBe(15);
    expect(business.foundingDate).toBe("2023");
  });
});
