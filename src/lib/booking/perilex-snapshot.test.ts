import { describe, expect, it } from "vitest";
import { assessmentAmount, decisionLabel } from "@/components/admin/perilex-assessment-labels";
import {
  emptyPerilexAnswers,
  recalculatePerilexPrice,
  type PerilexAnswers,
} from "./perilex-routing";
import { perilexFollowUp, storedPerilexGross } from "./perilex-snapshot";
import { perilexService } from "./services/perilex";

function quote(answers: Partial<PerilexAnswers>, locale: "nl" | "en" = "nl") {
  const values = { ...emptyPerilexAnswers, ...answers };
  const snapshot = recalculatePerilexPrice(values);
  return {
    booking_service: "perilex",
    booking_route: snapshot.route,
    price_status: snapshot.status,
    price_total_cents: snapshot.amountExVatCents,
    price_snapshot: snapshot,
    locale,
    message: perilexService.payload({ answers: values, customerNote: "Test" }, locale).message,
  };
}

describe("Perilex · vastgelegde prijs", () => {
  it.each([
    [12000, 14520, "€145,20 incl. btw (€120 excl. btw)"],
    [14500, 17545, "€175,45 incl. btw (€145 excl. btw)"],
    [9000, 10890, "€108,90 incl. btw (€90 excl. btw)"],
    [10331, 12500, "€125 incl. btw (€103,31 excl. btw)"],
    [7438, 9000, "€90 incl. btw (€74,38 excl. btw)"],
  ] as const)("toont het bewaarde bedrag bij %i cent netto", (net, gross, label) => {
    const money = {
      currency: "EUR",
      amount_ex_vat_cents: net,
      amount_inc_vat_cents: gross,
      vat_amount_cents: gross - net,
    };
    expect(assessmentAmount({ amount_ex_vat_cents: net, price_snapshot: { money } })).toBe(label);
    expect(storedPerilexGross({ money }, net + 1)).toBeNull();
  });

  it("toont bij ontbrekende historie alleen de bewaarde netto prijs en geen tarief in het besluit", () => {
    expect(assessmentAmount({ amount_ex_vat_cents: 12000, price_snapshot: null })).toBe(
      "€120 excl. btw",
    );
    expect(assessmentAmount({ amount_ex_vat_cents: null, price_snapshot: null })).toBeNull();
    expect(Object.values(decisionLabel).join(" ")).not.toContain("€");
  });

  it("houdt een oude aanvraag op de oorspronkelijke consumentenprijs, ook met de nieuwe catalogus", () => {
    const q = quote({ intent: "connect_existing", preparation: "yes", urgency: "standard" });
    q.price_total_cents = q.price_snapshot.amountExVatCents = 12000;
    Object.assign(q.price_snapshot.money!, {
      amount_ex_vat_cents: 12000,
      amount_inc_vat_cents: 14520,
      vat_amount_cents: 2520,
    });
    expect(perilexFollowUp(q)?.message).toContain("€145,20 incl. btw");
    expect(perilexFollowUp(q)?.message).not.toMatch(/€125|excl/);
  });

  it("houdt de beschikbaarheidsvoorwaarde bij voorrang en het verrekenen bij schouw", () => {
    const priority = quote(
      { intent: "connect_existing", preparation: "yes", urgency: "priority_24h" },
      "en",
    );
    expect(perilexFollowUp(priority)?.message).toContain(
      "subject to availability · €125 incl. VAT",
    );
    const survey = quote({ intent: "unsure", reviewChoice: "site_survey" });
    expect(perilexFollowUp(survey)?.message).toContain("Schouw op locatie · €90 incl. btw");
    expect(perilexFollowUp(survey)?.message).toContain("Volledig verrekenbaar");
  });

  it("verzint geen vaste prijs bij beoordeling, andere dienst of onvolledige gegevens", () => {
    const review = quote({ intent: "unsure", reviewChoice: "photo_review" });
    expect(perilexFollowUp(review)).toBeNull();
    const q = quote({ intent: "connect_existing", preparation: "yes", urgency: "standard" });
    expect(perilexFollowUp({ ...q, price_snapshot: null })).toBeNull();
    expect(perilexFollowUp({ ...q, booking_service: "groepenkast" })).toBeNull();
    expect(perilexFollowUp({ ...q, booking_route: "fault_review" })).toBeNull();
  });
});
