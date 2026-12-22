import { describe, expect, it } from "vitest";
import { contactAddressKey, contactAddressLine, isAddressAnswer } from "./contact-address";

const gevonden = {
  key: contactAddressKey("1000 aa", "12A")!,
  street: "Voorbeeldstraat",
  city: "Amsterdam",
};

describe("adres in het contactformulier", () => {
  it("gebruikt het gevonden adres bij dezelfde invoer, met de toevoeging van de klant", () => {
    expect(contactAddressLine(gevonden, "1000AA", "12A")).toBe(
      "Voorbeeldstraat 12A, 1000 AA Amsterdam",
    );
    expect(contactAddressLine(gevonden, " 1000 aa ", " 12a ")).toBe(
      "Voorbeeldstraat 12a, 1000 AA Amsterdam",
    );
  });

  it("stuurt nooit het adres van een vorige invoer mee", () => {
    expect(contactAddressLine(gevonden, "1000AA", "12B")).toBe("1000AA 12B");
    expect(contactAddressLine(gevonden, "1001AA", "12A")).toBe("1001AA 12A");
    expect(contactAddressLine(gevonden, "", "")).toBe("");
  });

  it("houdt de invoer van de klant als er niets is gevonden", () => {
    expect(contactAddressLine(null, "1000AA", "12-2")).toBe("1000AA 12-2");
    expect(contactAddressLine(null, "1000AA", undefined)).toBe("1000AA");
  });

  it("herkent een adres pas als postcode en huisnummer compleet zijn", () => {
    expect(contactAddressKey("1000", "1")).toBeNull();
    expect(contactAddressKey("1000AA", "")).toBeNull();
    expect(contactAddressKey("1000AA", "bis")).toBeNull();
    expect(contactAddressKey("1000 aa", " 1h ")).toBe("1000AA|1H");
  });

  it("gebruikt alleen een antwoord dat bij de vraag hoort", () => {
    const antwoord = { postcode: "1000AA", huisnummer: 12 };
    expect(isAddressAnswer(antwoord, "1000 aa", "12")).toBe(true);
    expect(isAddressAnswer(antwoord, "1000AA", "12B")).toBe(true);
    expect(isAddressAnswer(antwoord, "1000AA", "13")).toBe(false);
    expect(isAddressAnswer(antwoord, "1000AB", "12")).toBe(false);
    expect(isAddressAnswer({}, "1000AA", "12")).toBe(false);
    expect(isAddressAnswer(undefined, "1000AA", "12")).toBe(false);
  });
});
