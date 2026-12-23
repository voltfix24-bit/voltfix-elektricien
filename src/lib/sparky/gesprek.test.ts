import { describe, expect, it } from "vitest";
import { diensten, type Antwoord, type Antwoorden, type Vraag } from "./contract";
import { DIENSTEN, volgendeVraag } from "./diensten";
import { heelHuisUit } from "./diensten/storing";
import { vindGevaar } from "./gevaar";
import { doe, huidigeVraag, nieuwGesprek, terugNaar, type Actie } from "./gesprek";
import { stuurBij } from "./bijsturen";
import { begrepen, herken } from "./herken";

/** Alle zinnige antwoorden op een vraag, zodat elke route wordt gelopen. */
function mogelijk(v: Vraag): Antwoord[] {
  switch (v.soort) {
    case "keuze":
      return (v.opties ?? [])
        .filter((x) => !x.gevaar)
        .map((x) => ({ soort: "keuze", code: x.code }));
    case "meer":
      return (v.opties ?? []).map((x) => ({ soort: "meer", codes: [x.code] }));
    case "aantal":
      return [
        { soort: "aantal", aantallen: {} },
        { soort: "aantal", aantallen: { eigen_groep: 1 } },
      ];
    case "tekst":
      return [{ soort: "tekst", tekst: "" }];
    case "foto":
      return [
        { soort: "foto", overgeslagen: true },
        { soort: "foto", overgeslagen: false },
      ];
    case "huis":
      return [
        { soort: "huis", alles: false, plekken: [] },
        {
          soort: "huis",
          alles: false,
          plekken: [{ kamer: "keuken", alles: false, apparaten: ["oven"], anders: "" }],
        },
        {
          soort: "huis",
          alles: false,
          plekken: [{ kamer: "meterkast", alles: false, apparaten: [], anders: "" }],
        },
        ...(v.huis?.alles ? [{ soort: "huis" as const, alles: true, plekken: [] }] : []),
      ];
  }
}

describe("alle diensten", () => {
  it.each(diensten)("%s: hoogstens vijf vragen en altijd een uitkomst", (d) => {
    const def = DIENSTEN[d];
    let routes = 0;
    const loop = (a: Antwoorden, klaar: string[]) => {
      const v = volgendeVraag(def, a, klaar);
      if (v) return mogelijk(v).forEach((x) => loop({ ...a, [v.code]: x }, [...klaar, v.code]));
      routes++;
      expect(klaar.length).toBeLessThanOrEqual(5);
      expect(def.uitkomst(a, new Date()).titel.nl).toBeTruthy();
      if (def.controle) expect(def.controle(a)?.check.en).toBeTruthy();
    };
    loop({}, []);
    expect(routes).toBeGreaterThan(1);
  });

  it("biedt bij elke keuzevraag 'Weet ik niet', behalve bij voorrang", () => {
    for (const d of diensten)
      for (const v of DIENSTEN[d].vragen.filter((x) => x.soort === "keuze" || x.soort === "meer"))
        if (v.code !== "wanneer_nodig")
          expect(
            v.opties?.some((x) => x.code === "weet_niet"),
            `${d}.${v.code}`,
          ).toBe(true);
  });
});

describe("gesprek", () => {
  const speel = (...a: Actie[]) => a.reduce(doe, nieuwGesprek());
  it("vraagt bij 'alles is donker' eerst naar de buren", () => {
    const start: Actie = { type: "dienst", dienst: "storing", ingevuld: heelHuisUit() };
    expect(speel(start).vraag).toBe("buren");
    const buren = (code: string): Actie => ({
      type: "antwoord",
      antwoord: { soort: "keuze", code },
    });
    expect(speel(start, buren("ook"))).toMatchObject({
      stap: "opgelost",
      check: { vermoeden: "straat" },
    });
    expect(speel(start, buren("wel")).vraag).toBe("foto_meterkast");
  });
  it("vraagt door bij een deel zonder stroom: plek, apparaat, foto, elektricien", () => {
    const h = herken("ik heb in een deel van mijn woning geen stroom")!;
    const g = speel({ type: "dienst", dienst: h.dienst, ingevuld: h.ingevuld });
    expect(g.vraag).toBe("waar");
    const stappen: Actie[] = [
      { type: "kamer", kamer: "keuken" },
      { type: "apparaat", apparaat: "oven" },
      { type: "verder" },
      { type: "antwoord", antwoord: { soort: "keuze", code: "niks" } },
    ];
    const na = stappen.reduce(doe, g);
    expect(na.vraag).toBe("foto_meterkast");
    expect(
      doe(na, { type: "antwoord", antwoord: { soort: "foto", overgeslagen: false } }).stap,
    ).toBe("check");
  });
  it("neemt gedeelde antwoorden mee naar een andere dienst", () => {
    const g = speel(
      {
        type: "dienst",
        dienst: "groepenkast",
        ingevuld: { fasen: { soort: "keuze", code: "drie" } },
      },
      { type: "dienst", dienst: "laadpaal" },
    );
    expect(g.antwoorden["fasen"]).toEqual({ soort: "keuze", code: "drie" });
    expect(huidigeVraag(g)?.code).toBe("plek");
  });
  it("begint na gevaar opnieuw", () => {
    expect(
      speel(
        { type: "dienst", dienst: "keuring" },
        { type: "naar", stap: "gevaar" },
        { type: "terug" },
      ),
    ).toEqual(nieuwGesprek());
  });
});

describe("eigen woorden", () => {
  it.each([
    "Er komt rook uit het stopcontact",
    "Ik kreeg een schok",
    "De meterkast is heet",
    "I smell burning",
    "water in de meterkast",
  ])("stopt bij: %s", (q) => expect(vindGevaar(q)).not.toBeNull());
  it.each([
    "De vaatwasser doet niks",
    "Ik wil een Quooker met kokend water",
    "What does a new fuse box cost?",
    "rookmelder ophangen",
  ])("gaat door bij: %s", (q) => expect(vindGevaar(q)).toBeNull());
  it("herkent dienst en plek", () => {
    expect(herken("de vaatwasser doet niks")?.ingevuld["waar"]).toMatchObject({
      plekken: [{ kamer: "keuken", apparaten: ["vaatwasser"] }],
    });
    expect(herken("ik wil een laadpaal laten plaatsen")?.dienst).toBe("laadpaal");
    expect(herken("hallo daar")).toBeNull();
  });
});

describe("bijsturen met eigen woorden", () => {
  const start = (q: string) => {
    const h = herken(q)!;
    return doe(nieuwGesprek(), { type: "dienst", dienst: h.dienst, ingevuld: h.ingevuld });
  };
  const zeg = (g: ReturnType<typeof nieuwGesprek>, q: string) => {
    const a = stuurBij(g, q);
    return a ? doe(g, a) : null;
  };
  const vaatwasser = start("de vaatwasser doet niks");
  it("vervangt het apparaat en houdt de rest", () => {
    const g = zeg(vaatwasser, "nee, het is de oven");
    expect(g?.antwoorden["waar"]).toMatchObject({ plekken: [{ apparaten: ["oven"] }] });
    expect(g?.antwoorden["merkt"]).toEqual({ soort: "keuze", code: "niks" });
  });
  it("voegt iets toe bij 'ook'", () =>
    expect(zeg(vaatwasser, "de oven ook")?.antwoorden["waar"]).toMatchObject({
      plekken: [{ kamer: "keuken", apparaten: ["vaatwasser", "oven"] }],
    }));
  it("verhuist een lamp naar een ander vertrek", () =>
    expect(
      zeg(start("het licht in de badkamer doet het niet"), "nee, de slaapkamer")?.antwoorden[
        "waar"
      ],
    ).toMatchObject({ plekken: [{ kamer: "slaapkamer", apparaten: ["licht"] }] }));
  it("opent het vertrek als het apparaat daar niet past", () =>
    expect(zeg(vaatwasser, "nee, de slaapkamer")).toMatchObject({
      stap: "vraag",
      vraag: "waar",
      kamer: "slaapkamer",
    }));
  it("laat vragen en andere klussen met rust", () => {
    expect(stuurBij(vaatwasser, "wat kost dit?")).toBeNull();
    expect(stuurBij(vaatwasser, "ik wil een laadpaal laten plaatsen")).toBeNull();
  });
  it("neemt een voorkeur over bij de prijs", () =>
    expect(zeg({ ...vaatwasser, stap: "uitkomst" }, "liever morgen")).toMatchObject({
      stap: "adres",
      voorkeur: { soort: "morgen" },
    }));
  it("wijst aan wat hij begrijpt", () => {
    const q = "De vaatwasser doet niks";
    expect(begrepen(q).map(([a, b]) => q.slice(a, b))).toEqual(["vaatwasser", "doet niks"]);
  });
});

describe("een eerder antwoord wijzigen", () => {
  const met = (zin: string, actie: Actie): Actie => ({ type: "met", zin, actie });
  const keuze = (code: string): Actie => ({ type: "antwoord", antwoord: { soort: "keuze", code } });
  const gesprek = [
    met("Storing", { type: "dienst", dienst: "storing" }),
    met("Keuken", { type: "kamer", kamer: "keuken" }),
    { type: "apparaat", apparaat: "oven" } as Actie,
    met("Oven", { type: "verder" }),
    met("Doet helemaal niks", keuze("niks")),
    met("Foto", { type: "antwoord", antwoord: { soort: "foto", overgeslagen: false } }),
  ].reduce(doe, nieuwGesprek());

  it("vult het oude antwoord in en houdt de latere antwoorden", () => {
    expect(gesprek.stap).toBe("check");
    const terug = terugNaar(gesprek, 3);
    expect(terug).toMatchObject({ kamer: "keuken", vraag: "waar" });
    expect(terug.antwoorden["waar"]).toMatchObject({ plekken: [{ apparaten: ["oven"] }] });
    const bewerk = { oud: gesprek, beurt: 3, code: "waar" };
    const nieuw = [
      { type: "apparaat", apparaat: "oven" } as Actie,
      { type: "apparaat", apparaat: "koelkast" } as Actie,
      { ...met("Koelkast", { type: "verder" }), bewerk } as Actie,
    ].reduce(doe, terug);
    expect(nieuw.stap).toBe("check");
    expect(nieuw.antwoorden["waar"]).toMatchObject({ plekken: [{ apparaten: ["koelkast"] }] });
    expect([...nieuw.pad, nieuw].map((x) => x.zin)).toEqual([
      "",
      "Storing",
      "Keuken",
      "Koelkast",
      "Doet helemaal niks",
      "Foto",
    ]);
  });
  it("kiest een ander vertrek zonder het oude mee te nemen", () => {
    const terug = terugNaar(gesprek, 2);
    const bewerk = { oud: gesprek, beurt: 2, code: "waar" };
    const n = doe(terug, {
      ...met("Badkamer", { type: "kamer", kamer: "badkamer" }),
      bewerk,
    } as Actie);
    expect(n).toMatchObject({ stap: "vraag", vraag: "waar", kamer: "badkamer" });
    expect(n.antwoorden["waar"]).toMatchObject({ plekken: [] });
  });
  it("gaat na een vraag tussendoor verder waar de klant was", () => {
    const n = [
      { type: "naar", stap: "antwoord", tekst: "Ja" } as Actie,
      { type: "hervat" } as Actie,
    ].reduce(doe, gesprek);
    expect(n.stap).toBe("check");
    expect(n.pad.length).toBe(gesprek.pad.length + 2);
  });
});
