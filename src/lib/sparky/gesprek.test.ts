import { describe, expect, it } from "vitest";
import { diensten, type Antwoord, type Antwoorden, type Vraag } from "./contract";
import { DIENSTEN, volgendeVraag } from "./diensten";
import { heelHuisUit } from "./diensten/storing";
import { vindGevaar } from "./gevaar";
import { doe, huidigeVraag, nieuwGesprek, type Actie } from "./gesprek";
import { herken } from "./herken";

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
  it("gaat na 'alles is donker' meteen naar de check", () => {
    expect(speel({ type: "dienst", dienst: "storing", ingevuld: heelHuisUit() }).stap).toBe(
      "check",
    );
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
