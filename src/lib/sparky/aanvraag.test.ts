import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { counterpartPath } from "@/lib/i18n";
import { prices } from "@/lib/pricing";
import { bevestigVia, keurVeld } from "./adres";
import { pogingVoor, teBewarenPoging, zendingVan } from "./bewaar";
import { leegContact, type Werkbon } from "./contract";
import { DIENSTEN } from "./diensten";
import { heelHuisUit } from "./diensten/storing";
import { beurtVan, doe, nieuwGesprek, terugNaar, type Actie, type Gesprek } from "./gesprek";
import { KENNISBANK } from "./kennisbank";
import { doorNaar } from "./meting";
import { overDagen } from "./moment";
import { maakProefdienst } from "./proefdienst";
import { TARIEVEN, vraagtTarieven } from "./tarieven";

const met = (zin: string, actie: Actie): Actie => ({ type: "met", zin, actie });
const tot = (a: Actie[]) => a.reduce(doe, nieuwGesprek());

describe("één aanvraag, ook na een fout", () => {
  let n = 0;
  const sleutel = () => `sleutel-${++n}`;
  const bon = { versie: 1, dienst: "storing" } as Werkbon;
  it("houdt dezelfde sleutel zolang er niets verandert", () => {
    const een = pogingVoor(null, bon, leegContact, [], sleutel);
    expect(pogingVoor(een, bon, leegContact, [], sleutel).sleutel).toBe(een.sleutel);
  });
  it("neemt een nieuwe sleutel als de klant iets wijzigde", () => {
    const een = pogingVoor(null, bon, leegContact, [], sleutel);
    const twee = pogingVoor(een, bon, { ...leegContact, naam: "Sam" }, [], sleutel);
    expect(twee.sleutel).not.toBe(een.sleutel);
  });
  it("stuurt bij twijfel precies dezelfde aanvraag nog eens", () => {
    const een = { ...pogingVoor(null, bon, leegContact, [], sleutel), onbekend: true };
    expect(pogingVoor(een, { ...bon, taal: "en" }, leegContact, ["f"], sleutel)).toBe(een);
  });
  it("levert één aanvraag op als het antwoord onderweg kwijtraakt", async () => {
    const proef = maakProefdienst();
    const a = { werkbon: bon, contact: leegContact, fotos: [], idempotencyKey: "zelfde-sleutel" };
    proef.laatMislukken("geen_antwoord");
    await expect(proef.dienst.verstuur(a)).rejects.toThrow();
    const r = await proef.dienst.verstuur(a);
    expect(r.ok && r.aanvraagId).toBeTruthy();
    expect(proef.lees().aanvragen).toHaveLength(1);
  });
});

describe("bevestiging", () => {
  it("volgt wat de klant invulde", () => {
    const via = (x: Partial<typeof leegContact>) => bevestigVia({ ...leegContact, ...x }).nl;
    expect(via({})).toBe("Telefoon");
    expect(via({ whatsapp: true })).toBe("WhatsApp");
    expect(via({ email: "a@b.nl" })).toBe("E-mail");
    expect(via({ whatsapp: true, email: "a@b.nl" })).toBe("WhatsApp en e-mail");
  });
  it("vraagt geen e-mail, maar keurt een foute wel af", () => {
    expect(keurVeld("email", leegContact)).toBeNull();
    expect(keurVeld("email", { ...leegContact, email: "a@b.nl" })).toBeNull();
    expect(keurVeld("email", { ...leegContact, email: "sam@" })).not.toBeNull();
  });
});

describe("wijzigen vanuit het overzicht", () => {
  const datum = overDagen(9);
  const g = tot([
    met("Elektra bij verbouwing", { type: "dienst", dienst: "storing", ingevuld: heelHuisUit() }),
    met("Nee, alleen wij", { type: "antwoord", antwoord: { soort: "keuze", code: "alleen_wij" } }),
    met("Ik laat iemand komen", { type: "naar", stap: "uitkomst" }),
    met("Ik wil een afspraak", { type: "verder" }),
    met("Andere dag", { type: "naar", stap: "dag" }),
    met("Die dag", { type: "dag", datum }),
    met("10 tot 12", { type: "voorkeur", voorkeur: { soort: "datum", datum, blok: "10-12" } }),
  ]);
  const wijzig = (oud: Gesprek, i: number, actie: Actie) => {
    const terug = terugNaar(oud, i);
    const code = terug.stap === "vraag" ? terug.vraag : null;
    return doe(terug, { type: "met", zin: "anders", actie, bewerk: { oud, beurt: i, code } });
  };
  it("vindt de beurt van elk onderdeel", () => {
    expect(g.stap).toBe("adres");
    const wanneer = beurtVan(g, "wanneer");
    expect(terugNaar(g, wanneer).stap).toBe("wanneer");
    expect(terugNaar(g, beurtVan(g, "dienst")).stap).toBe("begin");
    expect(beurtVan(g, "kast")).toBe(0);
  });
  it("brengt de klant na een ander moment terug bij het overzicht", () => {
    const n = wijzig(g, beurtVan(g, "wanneer"), { type: "voorkeur", voorkeur: { soort: "zsm" } });
    expect(n.stap).toBe("adres");
    expect(n.voorkeur).toEqual({ soort: "zsm" });
  });
  it("houdt het moment vast als de klant een antwoord wijzigt", () => {
    const klus = tot([met("Laadpaal", { type: "dienst", dienst: "laadpaal" })]);
    expect(klus.dienst).toBe("laadpaal");
    const v = klus.vraag!;
    // Alle vragen langs met steeds de eerste keuze of zonder foto.
    let h = klus;
    for (let i = 0; h.stap === "vraag" && i < 20; i++) h = doe(h, volgend(h));
    expect(h.stap).toBe("uitkomst");
    h = [
      met("Ik wil een afspraak", { type: "verder" }),
      met("Later", { type: "voorkeur", voorkeur: { soort: "later" } } as Actie),
    ].reduce(doe, h);
    const i = beurtVan(h, { vraag: v });
    expect(terugNaar(h, i).vraag).toBe(v);
    const n = wijzig(h, i, volgend(terugNaar(h, i)));
    expect(n.stap).toBe("adres");
    expect(n.voorkeur).toEqual({ soort: "later" });
  });
});
function volgend(g: Gesprek): Actie {
  const v = DIENSTEN[g.dienst!].vragen.find((x) => x.code === g.vraag)!;
  const eerste = v.opties?.[0]?.code ?? "";
  const antwoord =
    v.soort === "foto"
      ? { soort: "foto" as const, overgeslagen: true }
      : v.soort === "meer"
        ? { soort: "meer" as const, codes: [eerste] }
        : v.soort === "tekst"
          ? { soort: "tekst" as const, tekst: "x" }
          : { soort: "keuze" as const, code: eerste };
  return met("ja", { type: "antwoord", antwoord });
}

describe("tarieven en links", () => {
  it("haalt elk bedrag uit de prijslijst", () => {
    const b = TARIEVEN.blok;
    if (b.soort !== "prijzen") throw Error("geen prijzen");
    const bekend = new Set<number>(Object.values(prices));
    b.regels.forEach((r) => expect(bekend.has(r.euro)).toBe(true));
  });
  it("herkent wie alleen de tarieven wil", () => {
    expect(vraagtTarieven("Tarieven?")).toBe(true);
    expect(vraagtTarieven("jullie prijzen")).toBe(true);
    expect(vraagtTarieven("Wat zijn de tarieven voor een groepenkast")).toBe(false);
  });
  it("linkt alleen naar pagina's die bestaan", () => {
    const paginas = [TARIEVEN.pagina, ...KENNISBANK.map((k) => k.bron)].filter(
      (p) => p.startsWith("/") && counterpartPath(p) !== null,
    );
    expect(paginas.length).toBeGreaterThan(3);
    for (const p of paginas)
      for (const x of [p, counterpartPath(p)!])
        expect(existsSync(`src/routes/${x.slice(1).replace("/", ".")}.tsx`), x).toBe(true);
  });
  it("meet alleen waarheen iemand ging, niet het nummer", () => {
    expect(doorNaar("tel:112")).toBe("112");
    expect(doorNaar("tel:08009009")).toBe("netbeheerder");
    expect(doorNaar("tel:+31201234567")).toBe("bellen");
  });
});

describe("dezelfde sleutel, dezelfde inhoud", () => {
  const bon = { versie: 1, dienst: "storing" } as Werkbon;
  const [a, b] = [{ id: "a" }, { id: "b" }];
  const sam = { ...leegContact, naam: "Sam" };
  const eerste = pogingVoor(null, bon, sam, ["a"], () => "s1");
  const onderweg = { ...eerste, onbekend: true };
  it("bewaart de poging die onderweg is, wat het scherm intussen ook doet", () => {
    expect(teBewarenPoging(onderweg, null)).toBe(onderweg);
    expect(teBewarenPoging(onderweg, eerste)).toBe(onderweg);
    expect(teBewarenPoging(null, eerste)).toBe(eerste);
    expect(teBewarenPoging(null, null)).toBeNull();
  });
  it("stuurt na twijfel de gegevens en foto's van toen, ook als er iets veranderde", () => {
    const p = pogingVoor(
      onderweg,
      { ...bon, taal: "en" },
      { ...sam, naam: "Kim" },
      ["a", "b"],
      () => "s2",
    );
    expect(p.sleutel).toBe("s1");
    expect(zendingVan(p, [b, a])).toEqual({ werkbon: bon, contact: sam, fotos: [a] });
  });
  it("neemt een foto die later kwam niet mee als er toen geen was", () => {
    const zonder = { ...pogingVoor(null, bon, sam, [], () => "s"), onbekend: true };
    expect(zendingVan(zonder, [a])?.fotos).toEqual([]);
  });
  it("blokkeert ontbrekende of vervangen foto's zonder opgeslagen selectie", () => {
    expect(zendingVan(onderweg, [b])).toBeNull();
    expect(zendingVan(onderweg, [])).toBeNull();
  });
  it("stuurt na mislukken en wijzigen een nieuwe sleutel met de nieuwe inhoud", () => {
    const p = pogingVoor(eerste, bon, { ...sam, naam: "Kim" }, ["a"], () => "s2");
    expect(p.sleutel).toBe("s2");
    expect(zendingVan(p, [a])?.contact.naam).toBe("Kim");
  });
});
