import { describe, expect, it } from "vitest";
import { diensten, leegContact, type Antwoord, type Antwoorden, type Vraag } from "./contract";
import { DIENSTEN, volgendeVraag } from "./diensten";
import { heelHuisUit } from "./diensten/storing";
import { vindGevaar } from "./gevaar";
import {
  doe,
  huidigeVraag,
  metKastFoto,
  metKastKeuze,
  nieuwGesprek,
  terugNaar,
  type Actie,
  type Stand,
} from "./gesprek";
import { momentUit, stuurBij } from "./bijsturen";
import { bewaar, lees, metGeldigMoment } from "./bewaar";
import { keurContact, keurVeld } from "./adres";
import { begrepen, herken, isAlgemeen } from "./herken";
import { antwoord as kastAntwoord, begin as kastBegin } from "./kast";
import { kastInvoer, kastRegels } from "./kast-route";
import {
  andereDagen,
  dagUit,
  eersteDagen,
  leesBlok,
  maanden,
  overDagen,
  tariefOp,
  tijdblokken,
} from "./moment";
import { metingen, type Meting } from "./meting";
import { startVan } from "./start";
import { leesVoorkeur } from "./werkbon";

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
  it("houdt na een waarschuwing wat de klant al invulde", () => {
    expect(
      speel(
        { type: "dienst", dienst: "laadpaal" },
        { type: "naar", stap: "gevaar", gevaar: "gas" },
        { type: "terug" },
      ),
    ).toEqual(speel({ type: "dienst", dienst: "laadpaal" }));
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
  it("neemt een dag over bij de prijs en vraagt dan de tijd", () =>
    expect(zeg({ ...vaatwasser, stap: "uitkomst" }, "liever morgen")).toMatchObject({
      stap: "tijd",
      datum: overDagen(1),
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

describe("een moment kiezen", () => {
  // Woensdag 23 december 2026, 14:30 in Amsterdam.
  const nu = new Date("2026-12-23T13:30:00Z");
  const klaar: Stand = { ...nieuwGesprek(), dienst: "storing", stap: "uitkomst" };

  it("vraagt eerst de dag, dan de tijd, dan het adres", () => {
    let g = doe(
      { ...nieuwGesprek(), dienst: "storing", stap: "wanneer" },
      { type: "naar", stap: "dag" },
    );
    g = doe(g, { type: "dag", datum: "2026-12-29" });
    expect(g).toMatchObject({ stap: "tijd", datum: "2026-12-29" });
    g = doe(g, {
      type: "voorkeur",
      voorkeur: { soort: "datum", datum: "2026-12-29", blok: "10-12" },
    });
    expect(g.stap).toBe("adres");
    expect(leesVoorkeur(g.voorkeur!, "nl")).toBe("dinsdag 29 december, tussen 10:00 en 12:00");
    // Wijzigen van de dag laat de oude dag en tijd aangevinkt staan.
    expect(terugNaar(g, 2)).toMatchObject({
      stap: "dag",
      datum: "2026-12-29",
      voorkeur: { blok: "10-12" },
    });
  });
  it("toont vandaag alleen wat nog kan", () => {
    expect(tijdblokken("storing", "2026-12-23", nu)).toEqual(["16-18", "18-20"]);
    expect(tijdblokken("storing", "2026-12-22", nu)).toEqual([]);
    expect(tijdblokken("storing", "2026-12-23", new Date("2026-12-23T17:30:00Z"))).toEqual([]);
  });
  it("plant ander werk op werkdagen overdag", () => {
    expect(tijdblokken("laadpaal", "2026-12-23", nu)).toEqual([]);
    expect(tijdblokken("laadpaal", "2026-12-25", nu)).toEqual([]); // Eerste Kerstdag
    expect(tijdblokken("laadpaal", "2026-12-27", nu)).toEqual([]); // zondag
    expect(tijdblokken("laadpaal", "2026-12-28", nu)).not.toContain("18-20");
  });
  it("rekent het tarief van het gekozen moment", () => {
    expect(tariefOp("2026-12-24", "10-12")).toBe("emergencyFirstHour");
    expect(tariefOp("2026-12-24", "18-20")).toBe("offHoursFirstHour");
    expect(tariefOp("2026-12-25", "10-12")).toBe("offHoursFirstHour");
    expect(tariefOp("2026-12-27", "overdag")).toBe("offHoursFirstHour");
  });
  it("laat alleen schuiven door dagen die kunnen, vanaf overmorgen", () => {
    expect(andereDagen("storing", nu)).toHaveLength(56);
    expect(andereDagen("storing", nu)[0]).toBe("2026-12-25");
    // Kerst, het weekend en nieuwjaar vallen weg bij gepland werk.
    expect(andereDagen("laadpaal", nu).slice(0, 5)).toEqual([
      "2026-12-28",
      "2026-12-29",
      "2026-12-30",
      "2026-12-31",
      "2027-01-04",
    ]);
  });
  it.each([
    ["liever vrijdag", "2026-12-25"],
    ["woensdag", "2026-12-30"],
    ["overmorgen graag", "2026-12-25"],
    ["4 januari", "2027-01-04"],
    ["tomorrow", "2026-12-24"],
    ["goedemorgen", null],
    ["31 februari", null],
  ])("leest de dag uit: %s", (q, dag) => expect(dagUit(q, nu)).toBe(dag));
  it("begrijpt dag en tijd in één zin", () => {
    expect(momentUit(klaar, "morgen om 3 uur", nu)).toEqual({
      type: "voorkeur",
      voorkeur: { soort: "datum", datum: "2026-12-24", blok: "14-16" },
    });
    expect(
      momentUit({ ...klaar, stap: "tijd", datum: "2026-12-24" }, "rond 10 uur", nu),
    ).toMatchObject({ voorkeur: { datum: "2026-12-24", blok: "10-12" } });
    expect(momentUit({ ...klaar, dienst: "laadpaal" }, "zondag", nu)).toEqual({
      type: "naar",
      stap: "dag",
    });
    expect(momentUit(klaar, "wat kost het morgen?", nu)).toBeNull();
  });
  it("leest een tijdvak voor", () =>
    expect(leesBlok("08-10", "en")).toBe("Between 08:00 and 10:00"));
});

describe("een foto vanaf de prijskaart", () => {
  it("start een groepenkast en vraagt niet meer naar fasen of foto", () => {
    const g = doe(nieuwGesprek(), metKastFoto(nieuwGesprek()));
    expect(g.dienst).toBe("groepenkast");
    expect(g.stap).toBe("kast");
    expect(g.klaar).toEqual(expect.arrayContaining(["fasen", "foto_meterkast"]));
  });
  it("vervangt 'zonder foto' en laat eerdere antwoorden staan", () => {
    const bezig = doe(nieuwGesprek(), {
      type: "dienst",
      dienst: "groepenkast",
      ingevuld: {
        reden: { soort: "keuze", code: "keuring" },
        fasen: { soort: "keuze", code: "drie" },
        foto_meterkast: { soort: "foto", overgeslagen: true },
      },
    });
    const g = doe(bezig, metKastFoto(bezig));
    expect(g.antwoorden["foto_meterkast"]).toEqual({ soort: "foto", overgeslagen: false });
    expect(g.antwoorden["fasen"]).toEqual({ soort: "keuze", code: "drie" });
    expect(g.antwoorden["reden"]).toEqual({ soort: "keuze", code: "keuring" });
  });
});

describe("kloppende vragen en prijzen", () => {
  const keuze = (code: string): Antwoord => ({ soort: "keuze", code });
  const vragenBij = (wat: string[]) => {
    const def = DIENSTEN.stopcontact_verlichting;
    const a: Antwoorden = {
      wat: { soort: "aantal", aantallen: Object.fromEntries(wat.map((x) => [x, 1])) },
    };
    return def.vragen.filter((v) => v.tonenAls?.(a) ?? true).map((v) => v.code);
  };
  it("vraagt bij een lamp of dimmer niet naar kabel of stroom", () => {
    expect(vragenBij(["lamp", "dimmer"])).toEqual(["wat", "vertrek", "foto_plek"]);
    expect(vragenBij(["eigen_groep"])).toEqual(["wat", "vertrek", "afwerking", "foto_meterkast"]);
    expect(vragenBij(["stopcontact"])).toContain("stroom");
  });
  it("noemt bij een laadpaal de prijs van een extra groep", () => {
    const tekst = DIENSTEN.laadpaal
      .uitkomst({ fasen: keuze("een") }, new Date())
      .letOp.map((x) => x.nl)
      .join(" ");
    expect(tekst).toContain("vrije groep");
    expect(tekst).toContain("€\u00a0275");
  });
  it("noemt de prijs met 3 fasen als de klant het niet weet", () => {
    const tekst = DIENSTEN.groepenkast
      .uitkomst({ fasen: keuze("weet_niet") }, new Date())
      .letOp.map((x) => x.nl)
      .join(" ");
    expect(tekst).toContain("€\u00a0845");
  });
  it("biedt geen losse keuring aan", () => {
    expect(Object.keys(DIENSTEN)).not.toContain("keuring");
    expect(herken("ik wil een keuring")).toBeNull();
  });
  it.each([
    ["/spoed-elektricien-amsterdam", "storing"],
    ["/en-gb/fuse-box-amsterdam", "groepenkast"],
    ["/perilex-amsterdam", "perilex"],
    ["/laadpaal-amsterdam", "laadpaal"],
  ])("begint vanaf %s bij %s", (pad, dienst) =>
    expect(startVan(pad)).toEqual([{ type: "dienst", dienst }]),
  );
  it("begint vanaf een andere pagina gewoon bij het begin", () =>
    expect(startVan("/over-ons")).toBeUndefined());
});

describe("vooruit plannen", () => {
  // Woensdag 23 december 2026, 14:30 in Amsterdam.
  const nu = new Date("2026-12-23T13:30:00Z");
  it("plant nooit vandaag of morgen, en groot werk pas na twee werkdagen", () => {
    expect(tijdblokken("groepenkast", "2026-12-24", nu)).toEqual([]);
    expect(tijdblokken("groepenkast", "2026-12-28", nu).length).toBeGreaterThan(0);
    // Dinsdag 29 december: overmorgen is oudejaarsdag.
    const di = new Date("2026-12-29T10:00:00Z");
    for (const d of ["perilex", "stopcontact_verlichting", "groepenkast"] as const) {
      expect(tijdblokken(d, "2026-12-29", di, true)).toEqual([]);
      expect(tijdblokken(d, "2026-12-30", di, true)).toEqual([]);
      expect(andereDagen(d, di, true)[0]).toBe("2026-12-31");
    }
  });
  it("laat een storing wel morgen toe", () => {
    expect(tijdblokken("storing", "2026-12-24", nu).length).toBeGreaterThan(0);
  });
  it("laat bij zo snel mogelijk de eerste dagen met hun tijden zien", () => {
    const klus = { ...nieuwGesprek(), dienst: "laadpaal", stap: "wanneer" } as const;
    for (const q of ["zo snel mogelijk", "morgen", "vandaag nog"])
      expect(momentUit(klus, q, nu)).toEqual({ type: "naar", stap: "wanneer" });
    expect(momentUit(klus, "geen haast", nu)).toEqual({ type: "naar", stap: "dag" });
    expect(momentUit({ ...klus, dienst: "storing" }, "zo snel mogelijk", nu)).toEqual({
      type: "voorkeur",
      voorkeur: { soort: "zsm" },
    });
  });
  it("zet de dagen in hele weken, per maand", () => {
    const bladen = maanden(andereDagen("laadpaal", nu), false);
    // December heeft nog maar één week, dus januari staat er meteen onder.
    expect(bladen[0].van).toBe("2026-12-28");
    expect(bladen[0].tot).toBe("2027-01-29");
    expect(bladen[0].weken.length).toBeGreaterThanOrEqual(3);
    expect(bladen[0].weken[0].map((x) => x.kan)).toEqual([true, true, true, true, false]);
    // Elke dag staat precies één keer als keuze in de kalender.
    for (const d of ["laadpaal", "storing"] as const) {
      const dagen = andereDagen(d, nu);
      const vakken = maanden(dagen, d === "storing").flatMap((m) => m.weken.flat());
      expect(vakken.filter((x) => x.kan).map((x) => x.datum)).toEqual(dagen);
    }
  });
  it("neemt de gekozen kast mee", () => {
    const g = doe(nieuwGesprek(), metKastKeuze(nieuwGesprek(), "drie"));
    expect(g).toMatchObject({ dienst: "groepenkast", antwoorden: { fasen: { code: "drie" } } });
    expect(metKastFoto(nieuwGesprek(), "een")).toMatchObject({
      ingevuld: { fasen: { code: "een" } },
    });
  });
});

describe("meten per stap", () => {
  it("meldt elke stap één keer en nooit wat de klant zei", () => {
    const gezien = new Set<string>();
    const uit: Meting[] = [];
    let g = nieuwGesprek();
    const stappen: Actie[] = [
      { type: "dienst", dienst: "perilex", woorden: "Geheim adres" },
      { type: "naar", stap: "antwoord", tekst: "Tussendoor" },
      { type: "hervat" },
      { type: "antwoord", antwoord: { soort: "keuze", code: "new_installation" } },
      { type: "antwoord", antwoord: { soort: "tekst", tekst: "Geheim merk" } },
    ];
    for (const a of stappen) uit.push(...metingen((g = doe(g, a)), gezien));
    uit.push(
      ...metingen({ ...g, stap: "klaar" }, gezien),
      ...metingen({ ...g, stap: "klaar" }, gezien),
    );
    expect(uit.map((m) => `${m.soort}:${m.stap}`)).toEqual([
      "gestart:vraag_situatie",
      "stap:vraag_situatie",
      "stap:vraag_apparaat",
      "stap:vraag_foto_aansluiting",
      "verzonden:klaar",
    ]);
    expect(JSON.stringify(uit)).not.toContain("Geheim");
  });
});

describe("schouw", () => {
  it("kost bij elke dienst € 90 inclusief btw", () => {
    const geen = { soort: "foto", overgeslagen: true } as const;
    const k = (code: string) => ({ soort: "keuze", code }) as const;
    const gevallen: [keyof typeof DIENSTEN, Antwoorden][] = [
      ["groepenkast", { foto_meterkast: geen }],
      ["perilex", { situatie: k("new_installation"), foto_aansluiting: geen }],
      ["laadpaal", { plek: k("vve") }],
      ["keuken", { tekening: geen, foto_meterkast: geen }],
      ["renovatie", {}],
    ];
    for (const [dienst, a] of gevallen) {
      const u = DIENSTEN[dienst].uitkomst(a, new Date());
      expect([dienst, u.route, u.schouwprijs?.totaalCenten]).toEqual([dienst, "schouw", 9000]);
    }
  });
});

describe("een aanvraag zonder doodlopende weg", () => {
  it("herkent gewone zinnen over stroomuitval", () => {
    for (const q of [
      "Mijn stroom is uitgevallen",
      "De stroom is uitgevallen in de keuken",
      "De stoppen slaan steeds door",
      "Mijn aardlek springt eruit",
      "De groepen vallen er steeds uit",
      "Stroomuitval in huis",
      "De stroom is weg",
      "Ik zit zonder stroom",
      "Er is een stop gesprongen",
      "The power is out",
      "I have no electricity",
    ])
      expect([q, herken(q)?.dienst]).toEqual([q, "storing"]);
  });
  it("ziet gewoon werk niet voor een storing aan", () => {
    for (const [q, dienst] of [
      ["Ik wil een lamp ophangen", "stopcontact_verlichting"],
      ["Ik wil een laadpaal", "laadpaal"],
      ["Ik wil mijn meterkast uitbreiden", "groepenkast"],
      ["Install an outlet with more power outside", "stopcontact_verlichting"],
    ])
      expect([q, herken(q)?.dienst]).toEqual([q, dienst]);
  });
  it("vraagt door als iemand alleen een elektricien zoekt", () => {
    for (const q of ["Ik zoek een elektricien", "I need an electrician"])
      expect(isAlgemeen(q)).toBe(true);
    expect(isAlgemeen("Doen jullie ook keuringen")).toBe(false);
  });
  it("laat zonder foto pas iemand meekijken als de klant dat kiest", () => {
    const g = [
      {
        type: "dienst",
        dienst: "storing",
        ingevuld: {
          waar: { soort: "huis", alles: false, plekken: [] },
          merkt: { soort: "keuze", code: "niks" },
          foto_meterkast: { soort: "foto", overgeslagen: true },
        },
      },
    ].reduce((s, a) => doe(s, a as Actie), nieuwGesprek());
    expect([g.stap, g.meekijken]).toEqual(["check", false]);
    expect(doe(g, { type: "meekijken" })).toMatchObject({ stap: "check", meekijken: true });
  });
});

describe("eerste dagen", () => {
  const nu = new Date("2026-12-23T10:00:00+01:00");
  it("geeft drie dagen, gepland werk nooit vandaag of morgen", () => {
    expect(eersteDagen("storing", nu)).toEqual(["2026-12-23", "2026-12-24", "2026-12-25"]);
    const werk = eersteDagen("stopcontact_verlichting", nu);
    expect(werk).toHaveLength(3);
    expect(werk[0] >= "2026-12-25").toBe(true);
    expect(werk).toEqual(andereDagen("stopcontact_verlichting", nu).slice(0, 3));
  });
});

describe("gegevens controleren", () => {
  it("noemt per veld wat er mis is", () => {
    expect(Object.keys(keurContact(leegContact))).toEqual([
      "postcode",
      "huisnummer",
      "straat",
      "plaats",
      "naam",
      "telefoon",
    ]);
    const c = {
      ...leegContact,
      postcode: "1053mv",
      huisnummer: "12-A",
      straat: "Teststraat",
      plaats: "Amsterdam",
      naam: "Test",
      telefoon: "+31 6 12345678",
    };
    expect(keurContact(c)).toEqual({});
    expect(keurVeld("telefoon", { ...c, telefoon: "06123" })?.nl).toContain("10 cijfers");
  });
});

describe("gesprek bewaren", () => {
  const nu = new Date("2026-12-23T10:00:00+01:00");
  const tot = (a: Actie[]) => a.reduce(doe, nieuwGesprek());
  const adres = tot([
    { type: "dienst", dienst: "storing", ingevuld: heelHuisUit() },
    { type: "naar", stap: "uitkomst" },
    { type: "verder" },
    { type: "voorkeur", voorkeur: { soort: "datum", datum: "2026-12-24", blok: "10-12" } },
  ]);
  it("zet het gesprek precies terug en vergeet het na een dag", () => {
    const doos = new Map<string, string>();
    Object.assign(globalThis, {
      sessionStorage: {
        getItem: (k: string) => doos.get(k) ?? null,
        setItem: (k: string, v: string) => void doos.set(k, v),
        removeItem: (k: string) => void doos.delete(k),
      },
    });
    const x = {
      id: "a",
      taal: "nl",
      gesprek: adres,
      bewerk: null,
      contact: leegContact,
      controle: false,
      poging: {
        sleutel: "s",
        inhoud: "",
        werkbon: {} as import("./contract").Werkbon,
        onbekend: true,
      },
      mijn: [],
      gelezen: [],
      fotos: [],
    } as const;
    bewaar({ ...x, mijn: [], gelezen: [], fotos: [] });
    expect(lees()?.gesprek).toEqual(JSON.parse(JSON.stringify(adres)));
    expect(lees()?.poging?.sleutel).toBe("s");
    expect(lees(Date.now() + 25 * 60 * 60_000)).toBeNull();
    expect(doos.size).toBe(0);
    doos.set("sparky:gesprek", "{kapot");
    expect(lees()).toBeNull();
  });
  it("vraagt alleen het moment opnieuw als dat voorbij is", () => {
    expect(adres.stap).toBe("adres");
    expect(metGeldigMoment(adres, nu)).toBe(adres);
    const later = metGeldigMoment(adres, new Date("2026-12-24T15:00:00+01:00"));
    expect(later.stap).toBe("wanneer");
    expect(later.antwoorden).toEqual(adres.antwoorden);
  });
});

describe("overzicht van de groepenkast", () => {
  it("toont de klant alleen wat is gevraagd, en kantoor alles", () => {
    const k = kastAntwoord(kastAntwoord(kastBegin(), "route", "snel"), "now", ["ev"]);
    const i = kastInvoer(k, "Graag voor de zomer");
    const klant = kastRegels(i, "nl", true);
    expect(klant).toEqual([
      ["Nu erbij", "Laadpaal"],
      ["Opmerking", '"Graag voor de zomer"'],
    ]);
    expect(kastRegels(i).map(([n]) => n)).toEqual([
      "Groepen",
      "Behouden",
      "Nu erbij",
      "Later",
      "Opmerking",
    ]);
  });
});
