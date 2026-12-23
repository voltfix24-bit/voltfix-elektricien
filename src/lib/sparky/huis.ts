import { T, type Apparaat, type Kamer, type Tekst } from "./contract";

/** Soort: a stekker, v vast, s stopcontact, m meer stopcontacten, l licht, b buiten, c cv, z zonnepanelen. */
export type ApparaatSoort = "a" | "v" | "s" | "m" | "l" | "b" | "c" | "z";
type A = { naam: Tekst; soort: ApparaatSoort; herken: RegExp };
const a = (nl: string, en: string, soort: ApparaatSoort, herken: RegExp): A => ({
  naam: T(nl, en),
  soort,
  herken,
});

export const APPARATEN: Record<Apparaat, A> = {
  kookplaat: a("Kookplaat", "Hob", "v", /kookplaat|inductie|\bhob\b|cooker|stove/i),
  oven: a("Oven", "Oven", "a", /\boven\b/i),
  vaatwasser: a("Vaatwasser", "Dishwasher", "a", /vaatwas|dishwasher/i),
  quooker: a("Quooker", "Boiling-water tap", "a", /quooker|kokend/i),
  afzuigkap: a("Afzuigkap", "Extractor hood", "a", /afzuig|extractor/i),
  koelkast: a("Koelkast", "Fridge", "a", /koelkast|vriezer|fridge|freezer/i),
  wasmachine: a("Wasmachine", "Washing machine", "a", /wasmachine|washing/i),
  droger: a("Droger", "Dryer", "a", /droger|dryer/i),
  boiler: a("Boiler", "Water heater", "v", /boiler|water heater/i),
  vloer: a("Vloerverwarming", "Underfloor heating", "v", /vloerverwarming|underfloor/i),
  handdoek: a("Handdoekradiator", "Towel radiator", "v", /handdoek|towel/i),
  ventilator: a("Ventilatie", "Ventilation", "v", /ventilat/i),
  tv: a("Tv en internet", "TV and internet", "a", /\btv\b|internet|wifi|router/i),
  dimmer: a("Dimmer", "Dimmer", "l", /dimmer/i),
  airco: a("Airco", "Air conditioning", "v", /airco|air con/i),
  cv: a("Cv-ketel", "Central heating", "c", /\bcv\b|ketel|heating/i),
  zon: a("Zonnepanelen", "Solar panels", "z", /zonnepan|omvormer|solar/i),
  tuinhuis: a("Tuinhuis of schuur", "Shed", "b", /tuinhuis|schuur|\bshed\b/i),
  buitenlicht: a("Buitenlamp", "Outdoor light", "b", /buitenlamp|buitenverlicht|outdoor light/i),
  buitenstop: a("Buitenstopcontact", "Outdoor outlet", "b", /buitenstop|outdoor (outlet|socket)/i),
  laadpaal: a("Laadpaal", "EV charger", "b", /laadpaal|laadpunt|charger/i),
  deurbel: a("Deurbel", "Doorbell", "b", /deurbel|doorbell/i),
  licht: a("Verlichting", "Lights", "l", /licht|lamp|\blights?\b/i),
  stop: a("Eén stopcontact", "One outlet", "s", /stopcontact\b|\b(outlet|socket)\b/i),
  stops: a("Meer stopcontacten", "Several outlets", "m", /stopcontacten|outlets|sockets/i),
};

type K = { naam: Tekst; apparaten: Apparaat[]; herken: RegExp };
export const KAMERS: Record<Kamer, K> = {
  zolder: {
    naam: T("Zolder", "Attic"),
    apparaten: ["licht", "stop", "cv", "zon", "ventilator"],
    herken: /zolder|attic/i,
  },
  slaapkamer: {
    naam: T("Slaapkamers", "Bedrooms"),
    apparaten: ["licht", "stop", "stops", "airco"],
    herken: /slaapkamer|bedroom/i,
  },
  badkamer: {
    naam: T("Badkamer", "Bathroom"),
    apparaten: ["licht", "stop", "ventilator", "handdoek", "vloer", "boiler"],
    herken: /badkamer|bathroom/i,
  },
  woonkamer: {
    naam: T("Woonkamer", "Living room"),
    apparaten: ["licht", "dimmer", "stop", "stops", "tv", "airco"],
    herken: /woonkamer|living/i,
  },
  keuken: {
    naam: T("Keuken", "Kitchen"),
    apparaten: [
      "kookplaat",
      "oven",
      "vaatwasser",
      "quooker",
      "afzuigkap",
      "koelkast",
      "stop",
      "stops",
      "licht",
    ],
    herken: /keuken|kitchen/i,
  },
  washok: {
    naam: T("Washok", "Laundry"),
    apparaten: ["wasmachine", "droger", "boiler", "cv", "stop", "licht"],
    herken: /washok|bijkeuken|laundry|utility/i,
  },
  meterkast: {
    naam: T("Meterkast", "Fuse box"),
    apparaten: [],
    herken: /meterkast|groepenkast|stoppenkast|fuse ?box|breaker/i,
  },
  buiten: {
    naam: T("Buiten", "Outside"),
    apparaten: ["buitenlicht", "buitenstop", "tuinhuis", "laadpaal", "deurbel"],
    herken: /buiten|tuin|garden|outside/i,
  },
};
