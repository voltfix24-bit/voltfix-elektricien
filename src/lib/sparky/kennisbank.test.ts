import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { arrivalByPhoneSentenceEn, arrivalByPhoneSentenceNl } from "@/lib/business";
import { maakEchteDienst } from "./echte-dienst";
import { GEVAAR_ID, vindGevaar } from "./gevaar";
import { GOEDGEKEURD, KENNISBANK, vraagtNaarWet, vulIn, zegt, zoek } from "./kennisbank";
import { maakProefdienst } from "./proefdienst";

/** Elke voorbeeldvraag uit docs/sparky/KENNISBANK.md is een testvraag. */
const VRAGEN = KENNISBANK.flatMap((k) => k.vragen.map((vraag) => ({ id: k.id, vraag })));
const gevaar = VRAGEN.filter((x) => x.id.startsWith("gevaar-"));
const gewoon = VRAGEN.filter((x) => !x.id.startsWith("gevaar-"));
const talen = ["nl", "en"] as const;

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());
const vraag = async (proef: ReturnType<typeof maakProefdienst>, tekst: string) => {
  const r = proef.dienst.bericht({ berichtId: "proef", tekst, taal: "nl" });
  await vi.runAllTimersAsync();
  return r;
};
/** Zet alles eerst op voorstel, zodat de test blijft kloppen als er iets is goedgekeurd. */
const proefMet = (akkoord: boolean) => {
  const proef = maakProefdienst();
  for (const k of proef.lees().kennis) proef.kennis(k.id, { akkoord });
  return proef;
};

describe("het bestand", () => {
  it("is helemaal gelezen", () => {
    expect(KENNISBANK).toHaveLength(46);
    expect(new Set(KENNISBANK.map((k) => k.id)).size).toBe(46);
    expect(GOEDGEKEURD.filter((id) => !KENNISBANK.some((k) => k.id === id))).toEqual([]);
  });
  it("begint als voorstel, behalve wat is goedgekeurd", () => {
    expect(KENNISBANK.filter((k) => k.akkoord).map((k) => k.id)).toEqual(
      KENNISBANK.map((k) => k.id).filter((id) => GOEDGEKEURD.includes(id)),
    );
  });
  it.each(KENNISBANK.map((k) => k.id))("vult alles in: %s", (id) => {
    const k = KENNISBANK.find((x) => x.id === id)!;
    for (const taal of talen) {
      const r = vulIn(k[taal], taal);
      expect(r.fout).toBeNull();
      expect(r.tekst).not.toMatch(/[{}`]|undefined|NaN|src\//);
    }
  });
});

describe("prijzen", () => {
  it("komen uit de prijslijst", () => {
    const nl = (id: string) =>
      vulIn(KENNISBANK.find((k) => k.id === id)!.nl, "nl").tekst!.replaceAll("\u00a0", " ");
    expect(nl("prijs-uur")).toMatch(/€ 90 per uur.*€ 120.*€ 145/);
    expect(nl("verzwaren-kosten")).toMatch(/€ 390,36.*\(2027\)/);
    expect(nl("verzwaren-schakelaar")).toContain("€ 225");
    expect(nl("perilex-prijs")).toContain("125 incl. btw");
  });
  it.each([
    "{bestaatNiet}",
    "{toString}",
    "{liander.x}",
    "{perilex.x}",
    "{hourly.x}",
    "{ hourly }",
    "€ 95",
    "95 euro",
  ])("toont niets bij: %s", (x) => {
    const k = { ...KENNISBANK[0], nl: `Dat kost ${x}.`, akkoord: true };
    expect(vulIn(k.nl, "nl").tekst).toBeNull();
    expect(zegt(k, "nl")).toBeNull();
  });
  it("laat geen andere aankomsttijd door", () => {
    expect(vulIn("We zijn er binnen 30 minuten.", "nl").tekst).toBeNull();
    expect(vulIn("We are there within an hour.", "en").tekst).toBeNull();
  });
});

describe("spoed", () => {
  it("noemt dezelfde tijd als business.ts", () => {
    const k = KENNISBANK.find((x) => x.id === "spoed-snelheid")!;
    const nl = "binnen 1 uur ter plaatse in Amsterdam en omgeving";
    const en = "on site within 1 hour in and around Amsterdam";
    expect([k.nl, arrivalByPhoneSentenceNl].every((x) => x.includes(nl))).toBe(true);
    expect([k.en, arrivalByPhoneSentenceEn].every((x) => x.includes(en))).toBe(true);
  });
});

describe("gevaar", () => {
  it("geeft zonder verbinding alle vaste teksten in beide talen", () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(Error("offline")));
    try {
      const echt = maakEchteDienst({ controle: async () => "test" });
      const proef = proefMet(false).dienst;
      for (const id of new Set(Object.values(GEVAAR_ID))) {
        const k = KENNISBANK.find((k) => k.id === id)!;
        for (const taal of talen) {
          expect(echt.vast!(id, taal)).toBe(k[taal]);
          expect(proef.vast!(id, taal)).toBe(k[taal]);
        }
      }
    } finally {
      vi.unstubAllGlobals();
    }
  });
  it.each(gevaar)("$vraag", ({ id, vraag }) => {
    expect(GEVAAR_ID[vindGevaar(vraag)!]).toBe(id);
  });
  it.each(["Ik wil een zwart stopcontact", "Mijn draden zijn bruin", "Ik wil van het gas af"])(
    "geen gevaar: %s",
    (q) => expect(vindGevaar(q)).toBeNull(),
  );
  it("heeft de vaste tekst ook zonder akkoord", () => {
    expect(proefMet(false).dienst.vast!("gevaar-gas", "nl")).toContain("0800 9009");
    expect(proefMet(true).dienst.vast!("gevaar-gas", "nl")).toContain("0800 9009");
  });
});

describe("testvragen", () => {
  it.each(gewoon)("geen gevaar en het goede antwoord: $vraag", async ({ id, vraag: q }) => {
    expect(vindGevaar(q)).toBeNull();
    const k = zoek(KENNISBANK, q)!;
    expect(k.id).toBe(id);
    const r = await vraag(proefMet(true), q);
    if (vraagtNaarWet(q)) return expect(r.soort).toBe("nagevraagd");
    expect(r).toMatchObject({ soort: "antwoord", tekst: vulIn(k.nl, "nl").tekst });
  });
  it.each(gewoon)("zegt het voorstel nog niet: $vraag", async ({ id, vraag: q }) => {
    const proef = proefMet(false);
    expect(proef.dienst.kent!(q, "nl")).toBe(false);
    const r = await vraag(proef, q);
    const k = KENNISBANK.find((x) => x.id === id)!;
    if (r.soort === "antwoord") {
      // Alleen de prijskaarten en het werkgebied mogen er al zijn.
      expect(["gk-prijs", "laadpaal-prijs", "werkgebied", "prijs-uur"]).toContain(id);
      expect(r.tekst).not.toBe(vulIn(k.nl, "nl").tekst);
    } else expect(r.soort).toBe("nagevraagd");
  });
  it("begrijpt een kleine variatie, maar gokt niet", () => {
    expect(zoek(KENNISBANK, "Is 3-fase altijd nodig?")?.id).toBe("fase-nodig");
    expect(zoek(KENNISBANK, "Wat kost een laadpaal?")?.id).toBe("laadpaal-prijs");
    expect(zoek(KENNISBANK, "Wat kost een kroonluchter?")).toBeUndefined();
    expect(zoek(KENNISBANK, "Heb ik 1-fase nodig?")).toBeUndefined();
  });
});
