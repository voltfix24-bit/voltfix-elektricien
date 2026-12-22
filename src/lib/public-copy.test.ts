import { isValidElement } from "react";
import { describe, expect, it } from "vitest";
import { keepTogether } from "@/components/keep-together";
import { featuredReviewKeys, featuredReviews } from "@/data/featured-reviews";
import { ratingLine, reviews } from "@/data/reviews";
import { groepenkastService } from "./booking/services/groepenkast";
import type { BookingState } from "./booking/types";

describe("reviews op de homepage", () => {
  it("komen allemaal letterlijk uit de bron", () => {
    for (const locale of ["nl", "en"] as const) {
      const shown = featuredReviews(locale);
      expect(shown).toHaveLength(featuredReviewKeys.length);
      for (const review of shown) {
        const source = reviews.find((r) => r.name === review.name && r.date === review.date);
        expect(source, review.name).toBeDefined();
        expect(review.text).toBe(source![source!.lang]);
      }
    }
  });

  it("noemen score en aantal overal hetzelfde", () => {
    expect(ratingLine("nl")).toMatch(/^\d,\d op Google \(\d+ reviews\)$/);
    expect(ratingLine("en")).toMatch(/^\d\.\d on Google \(\d+ reviews\)$/);
  });
});

describe("regel onder de prijs van de groepenkast", () => {
  const state = (over: Partial<BookingState>) =>
    ({
      packageId: "single",
      optionIds: [],
      extraGroups: 0,
      photoRoute: "photo",
      photoCount: 0,
      ...over,
    }) as BookingState;
  const note = (over: Partial<BookingState>, lang: "nl" | "en" = "nl") =>
    groepenkastService.statusNote!(state(over), lang);

  it("noemt een bedrag nooit vast voordat het gecontroleerd is", () => {
    expect(note({})).toBe("Richtprijs, vast na controle");
    expect(note({}, "en")).toBe("Guide price, fixed after our check");
    expect(note({ photoRoute: "later" })).toMatch(/^Richtprijs €\s?\d/);
    expect(note({ photoRoute: "survey" }, "en")).toMatch(/^Guide price €\d/);
  });

  it("blijft leeg als er nog geen bedrag bekend is", () => {
    for (const photoRoute of ["photo", "later", "survey"] as const) {
      expect(note({ packageId: "unknown", photoRoute })).toBe("");
    }
  });
});

describe("aanduidingen die op één regel blijven", () => {
  const joined = (text: string) =>
    ([] as unknown[])
      .concat(keepTogether(text) as unknown[])
      .map((part) =>
        isValidElement<{ children: string }>(part) ? `[${part.props.children}]` : part,
      )
      .join("");

  it("houdt telefoonnummers, 3-fase en NEN 1010 bij elkaar zonder tekst te veranderen", () => {
    expect(joined("Bel 06 83 83 06 70 voor 3-fase volgens NEN 1010.")).toBe(
      "Bel [06 83 83 06 70] voor [3-fase] volgens [NEN 1010].",
    );
    expect(joined("Bel 0800 9009.")).toBe("Bel [0800 9009].");
    expect(keepTogether("Gewone tekst")).toBe("Gewone tekst");
  });
});
