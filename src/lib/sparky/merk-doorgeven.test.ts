import { describe, expect, it } from "vitest";
import { leegContact } from "./contract";
import { doorgeefBericht, MAX_BERICHT } from "./doorgeven";
import { doe, nieuwGesprek, type Actie, type Gesprek } from "./gesprek";
import { kastInvoer } from "./kast-route";
import { MERKEN } from "./merk";

const na = (...a: Actie[]): Gesprek => a.reduce(doe, nieuwGesprek());
const kast = na(
  { type: "dienst", dienst: "groepenkast", woorden: "De kast is oud" },
  { type: "kast", key: "route", waarde: "snel" },
  { type: "kast", key: "now", waarde: [] },
);
const sam = {
  ...leegContact,
  naam: "Sam Test",
  telefoon: "0600000000",
  postcode: "1000aa",
  huisnummer: "10",
  straat: "Voorbeeldstraat",
  plaats: "Amsterdam",
};

describe("merk van de groepenkast", () => {
  it("biedt alleen de vier afgesproken merken aan; ABB en AEG zijn zonder meerprijs", () => {
    expect(MERKEN.map((m) => m.naam)).toEqual(["ABB / AEG", "Eaton", "Hager"]);
    expect(MERKEN[0].meer).toBe(0);
    expect(MERKEN.slice(1).every((m) => m.meer > 0)).toBe(true);
  });
  it("een ander merk staat bij de aanvraag, het gewone merk voegt niets toe", () => {
    const met = doe(kast, { type: "merk", merk: "hager" });
    expect(kastInvoer(met.kast!, met.eigenWoorden, met.merk).opmerking).toContain("Merk: Hager");
    expect(kastInvoer(kast.kast!, "", "abb_aeg")).toEqual(kastInvoer(kast.kast!, ""));
  });
  it("ook bij een volle opmerking valt het merk niet weg", () => {
    const vol = { ...kast.kast!, opmerking: "x".repeat(3000) };
    const { opmerking } = kastInvoer(vol, "", "eaton");
    expect(opmerking).toContain("Merk: Eaton");
    expect(opmerking.length).toBeLessThanOrEqual(3000);
  });
  it("een andere klus wist het merk", () => {
    const met = doe(kast, { type: "merk", merk: "hager" });
    expect(doe(met, { type: "dienst", dienst: "perilex" }).merk).toBeUndefined();
    expect(doe(met, { type: "dienst", dienst: "groepenkast" }).merk).toBe("hager");
  });
});

describe("doorgeven aan een collega", () => {
  it("neemt de vraag en alles wat is ingevuld mee", () => {
    const g = doe(kast, { type: "merk", merk: "eaton" });
    const b = doorgeefBericht(g, "nl", sam, 1, "VoltFix", "Past dit in een smalle kast?");
    for (const deel of [
      "Hoi VoltFix",
      "Mijn vraag: Past dit in een smalle kast?",
      "Merk: Eaton",
      "In mijn woorden: De kast is oud",
      "Adres: Voorbeeldstraat 10, 1000AA Amsterdam",
      "Naam: Sam Test",
      "Telefoon: 0600000000",
      "Foto's:",
    ])
      expect(b).toContain(deel);
  });
  it("zonder klus en gegevens alleen de vraag, ook in het Engels", () => {
    expect(doorgeefBericht(nieuwGesprek(), "nl", leegContact, 0, "VoltFix", "Werkt dit?")).toBe(
      "Hoi VoltFix,\n\nMijn vraag: Werkt dit?",
    );
    expect(doorgeefBericht(nieuwGesprek(), "en", leegContact, 0, "VoltFix")).toBe(
      "Hi VoltFix,\n\nI'd like to talk this through.",
    );
  });
  it("blijft kort genoeg voor een link", () => {
    const lang = { ...kast, eigenWoorden: "a".repeat(3000) };
    const b = doorgeefBericht(lang, "nl", sam, 0, "VoltFix", "b".repeat(3000));
    expect(b.length).toBeLessThanOrEqual(MAX_BERICHT);
    expect(b).toContain("Sam Test");
  });
});
