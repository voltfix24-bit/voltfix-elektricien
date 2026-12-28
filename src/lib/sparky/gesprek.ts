import type {
  Advies,
  Antwoord,
  Antwoorden,
  Apparaat,
  Blok,
  Dienst,
  GevaarSoort,
  Kamer,
  Plek,
  Vermoeden,
  Voorkeur,
  Vraag,
} from "./contract";
import { DIENSTEN, isSchouw, volgendeVraag } from "./diensten";
import type { Herkend } from "./herken";
import { KAMERS } from "./huis";
import { tijdblokken } from "./moment";

import { begin, vraag as kastVraag, antwoord as kastAntwoord, type Concept } from "./kast";
import { kastAan } from "./kast-route";
import type { Merk } from "./merk";
export type Stap =
  | "kast"
  | "begin"
  | "diensten"
  | "vraag"
  | "check"
  | "opgelost"
  | "uitkomst"
  | "wanneer"
  | "dag"
  | "tijd"
  | "adres"
  | "klaar"
  /** Bij kantoor, maar nog zonder aanvraagnummer. */
  | "bewaard"
  | "antwoord"
  | "nagevraagd"
  | "kantoorvraag"
  | "gevaar";

export type Stand = {
  kast?: Concept;
  kastKeuze?: { key: string; waarde: unknown };
  /** Het merk van de nieuwe kast. Leeg is het gewone merk. */
  merk?: Merk;
  stap: Stap;
  dienst: Dienst | null;
  vraag: string | null;
  /** Het vertrek dat in het huis openstaat. */
  kamer: Kamer | null;
  antwoorden: Antwoorden;
  klaar: string[];
  check: { vermoeden: Vermoeden; antwoord: 0 | 1 } | null;
  /** Zonder foto kijkt er pas iemand mee als de klant dat zelf kiest. */
  meekijken: boolean;
  extras: string[];
  voorkeur: Voorkeur | null;
  /** De gekozen dag, zolang de tijd nog gevraagd wordt. */
  datum: string | null;
  eigenWoorden: string;
  antwoordTekst: string;
  /** Wat de klant het laatst zei of aantikte. Staat boven het antwoord. */
  zin: string;
  /** De klant typte dit zelf. */
  getypt: boolean;
  /** De klus gaat hier verder na een vraag tussendoor. */
  hervat: boolean;
  /** Dit was een correctie. */
  aangepast: boolean;
  /** Wat er bij dit antwoord hoort. */
  blok: Blok | null;
  voorstel: Dienst | null;
  /** De pagina op de site waar dit antwoord staat. */
  pagina: string | null;
  advies: Advies | null;
  /** Wat er gevaarlijk is, als dat bekend is. */
  gevaar: GevaarSoort | null;
};
export type Gesprek = Stand & { pad: Stand[] };

const leeg: Stand = {
  kast: undefined,
  merk: undefined,
  stap: "begin",
  dienst: null,
  vraag: null,
  kamer: null,
  antwoorden: {},
  klaar: [],
  check: null,
  meekijken: false,
  extras: [],
  voorkeur: null,
  datum: null,
  eigenWoorden: "",
  antwoordTekst: "",
  zin: "",
  getypt: false,
  hervat: false,
  aangepast: false,
  blok: null,
  voorstel: null,
  pagina: null,
  advies: null,
  gevaar: null,
};
export const nieuwGesprek = (): Gesprek => ({ ...leeg, pad: [] });

export type Actie =
  | { type: "kast"; key: string; waarde: unknown }
  | { type: "opnieuw" }
  /** Een stap met de woorden van de klant erbij. */
  | {
      type: "met";
      zin: string;
      actie: Actie;
      getypt?: boolean;
      aangepast?: boolean;
      bewerk?: Bewerk | null;
    }
  | { type: "herstel"; gesprek: Gesprek }
  | { type: "advies"; advies: Advies }
  /** Na een vraag tussendoor weer verder met de klus. */
  | { type: "hervat" }
  | {
      type: "naar";
      stap: Stap;
      tekst?: string;
      blok?: Blok | null;
      voorstel?: Dienst | null;
      pagina?: string | null;
      gevaar?: GevaarSoort | null;
    }
  | {
      type: "dienst";
      dienst: Dienst;
      ingevuld?: Antwoorden;
      kamer?: Kamer | null;
      woorden?: string;
    }
  | { type: "antwoord"; antwoord: Antwoord; open?: boolean }
  | { type: "kamer"; kamer: Kamer }
  | { type: "huis" }
  | { type: "apparaat"; apparaat: Apparaat }
  | { type: "alles_hier" }
  | { type: "anders"; tekst: string | null }
  | { type: "alles" }
  | { type: "verder" }
  | { type: "check"; vermoeden: Vermoeden; antwoord: 0 | 1; klaar: boolean }
  | { type: "meekijken" }
  | { type: "extra"; code: string }
  | { type: "merk"; merk: Merk }
  | { type: "dag"; datum: string }
  | { type: "voorkeur"; voorkeur: Voorkeur }
  | { type: "woorden"; tekst: string }
  | { type: "wijzig"; code: string }
  /** Iets bijstellen met eigen woorden. Met kamer gaat het huis daar open. */
  | { type: "bijwerken"; antwoorden: Antwoorden; kamer?: Kamer }
  | { type: "terug" }
  | { type: "stop" };

export const huidigeVraag = (g: Stand): Vraag | null =>
  g.dienst && g.vraag ? (DIENSTEN[g.dienst].vragen.find((v) => v.code === g.vraag) ?? null) : null;
export const huisVan = (g: Stand, code = g.vraag): Extract<Antwoord, { soort: "huis" }> => {
  const a = code ? g.antwoorden[code] : undefined;
  return a?.soort === "huis" ? a : { soort: "huis", alles: false, plekken: [] };
};
export const plekVan = (g: Stand, kamer: Kamer | null): Plek | undefined =>
  huisVan(g).plekken.find((p) => p.kamer === kamer);

const bewaar = ({ pad: _pad, ...stand }: Gesprek): Stand => stand;
const zet = (g: Gesprek, nieuw: Partial<Stand>): Gesprek => ({
  ...g,
  kastKeuze: undefined,
  // Dit hoort bij één beurt en gaat niet mee naar de volgende.
  zin: "",
  getypt: false,
  hervat: false,
  aangepast: false,
  blok: null,
  voorstel: null,
  pagina: null,
  advies: null,
  gevaar: null,
  ...nieuw,
  pad: [...g.pad, bewaar(g)],
});

/** Is de foto er al, dan is dat de snelle route en vragen we alleen nog wat erbij moet. */
const beginKast = (a: Antwoorden): Concept => {
  const foto = a["foto_meterkast"];
  return foto?.soort === "foto" && !foto.overgeslagen
    ? kastAntwoord(begin(), "route", "snel")
    : begin();
};

/** Eerst de vragen, dan de check, dan de uitkomst. */
function door(g: Stand): Partial<Stand> {
  if (!g.dienst) return { stap: "begin" };
  if (g.kast && g.dienst === "groepenkast") {
    if (kastVraag(g.kast).soort !== "overdracht") return { stap: "kast", vraag: null };
    return g.klaar.includes("foto_meterkast")
      ? { stap: "uitkomst", vraag: null }
      : { stap: "vraag", vraag: "foto_meterkast" };
  }
  const def = DIENSTEN[g.dienst];
  const v = volgendeVraag(def, g.antwoorden, g.klaar);
  if (v)
    return {
      stap: "vraag",
      vraag: v.code,
      kamer: v.huis?.apparaten && v.huis.kamers.length === 1 ? v.huis.kamers[0] : null,
    };
  // Zit de hele straat zonder stroom, dan is er geen elektricien nodig.
  const buren = g.antwoorden["buren"];
  if (g.dienst === "storing" && buren?.soort === "keuze" && buren.code === "ook")
    return {
      stap: "opgelost",
      vraag: null,
      kamer: null,
      check: { vermoeden: "straat", antwoord: 0 },
    };
  if (def.controle && !g.check) return { stap: "check", vraag: null, kamer: null };
  return { stap: "uitkomst", vraag: null, kamer: null };
}
const vooruit = (g: Gesprek, nieuw: Partial<Stand>): Gesprek => {
  const s = { ...bewaar(g), ...nieuw };
  return zet(g, { ...nieuw, ...door(s) });
};
const klaarMet = (g: Stand, code: string) =>
  g.klaar.includes(code) ? g.klaar : [...g.klaar, code];
const metHuis = (g: Gesprek, plekken: Plek[], alles = false): Gesprek =>
  g.vraag
    ? { ...g, antwoorden: { ...g.antwoorden, [g.vraag]: { soort: "huis", alles, plekken } } }
    : g;

function wijzigPlek(g: Gesprek, doe: (p: Plek) => Plek): Gesprek {
  if (!g.kamer) return g;
  const oud = plekVan(g, g.kamer) ?? { kamer: g.kamer, alles: false, apparaten: [], anders: "" };
  const p = doe(oud);
  const alle = KAMERS[g.kamer].apparaten;
  const nieuw = { ...p, alles: alle.length > 0 && alle.every((a) => p.apparaten.includes(a)) };
  const rest = huisVan(g).plekken.filter((x) => x.kamer !== g.kamer);
  return metHuis(g, nieuw.apparaten.length || nieuw.anders ? [...rest, nieuw] : rest);
}

/* ---------- Een eerder antwoord wijzigen ---------- */
const TUSSENDOOR: Stap[] = ["antwoord", "nagevraagd", "kantoorvraag", "gevaar"];
const MOMENT: Stap[] = ["wanneer", "dag", "tijd"];
export type Bewerk = { oud: Gesprek; beurt: number; code: string | null };

/** Zet het gesprek terug naar de vraag vóór beurt i, met het oude antwoord ingevuld. */
export function terugNaar(g: Gesprek, i: number): Gesprek {
  const alle: Stand[] = [...g.pad, bewaar(g)];
  const s = alle[i - 1];
  const oud = s.vraag ? g.antwoorden[s.vraag] : undefined;
  // In het huis kiest de klant opnieuw een vertrek, dus dat begint leeg.
  const vullen = s.vraag && oud && (oud.soort !== "huis" || s.kamer);
  return {
    ...s,
    voorkeur: MOMENT.includes(s.stap) ? g.voorkeur : s.voorkeur,
    datum: ["wanneer", "dag"].includes(s.stap) ? g.datum : s.datum,
    antwoorden: vullen ? { ...s.antwoorden, [s.vraag!]: oud } : s.antwoorden,
    pad: alle.slice(0, i - 1),
  };
}

/** Na een wijziging blijven de latere antwoorden staan, zolang die vraag nog aan de beurt komt. */
function maakAf(g: Gesprek, b: Bewerk | null | undefined): Gesprek {
  if (!isKlaar(g, b)) return g;
  const alle: Stand[] = [...b.oud.pad, bewaar(b.oud)];
  const bewaard = new Map<string, Stand & { antwoord: Antwoord }>();
  for (let i = b.beurt + 1; i < alle.length; i++) {
    const code = alle[i - 1].stap === "vraag" ? alle[i - 1].vraag : null;
    const antwoord = code ? alle[i].antwoorden[code] : undefined;
    if (code && code !== b.code && antwoord && alle[i].klaar.includes(code) && alle[i].zin)
      bewaard.set(code, { ...alle[i], antwoord });
  }
  let n = g;
  // Speel alleen nog passende antwoorden terug. Een fase hoort bij één apparaat.
  for (const oud of alle.slice(b.beurt + 1)) {
    if (n.stap !== "kast" || !n.kast) break;
    const q = kastVraag(n.kast);
    const keuze = oud.kastKeuze;
    if (!keuze || keuze.key !== q.key) continue;
    if (q.key.startsWith("fase.")) {
      const [, periode, index] = q.key.split(".") as [string, "existing" | "now" | "later", string];
      if (oud.kast?.[periode]?.[+index]?.type !== n.kast[periode]?.[+index]?.type) break;
    }
    n = { ...doe(n, { type: "kast", ...keuze }), zin: oud.zin };
  }
  while (n.stap === "vraag" && n.vraag && n.dienst === b.oud.dienst) {
    const oud = bewaard.get(n.vraag);
    if (!oud) break;
    bewaard.delete(n.vraag);
    n = { ...doe(n, { type: "antwoord", antwoord: oud.antwoord }), zin: oud.zin };
  }
  if (n.dienst !== b.oud.dienst) return n;
  return naarOverzicht({ ...n, extras: b.oud.extras, merk: b.oud.merk }, alle.slice(b.beurt));
}
/** Stond de klant al bij het overzicht, dan komt hij daar na een wijziging meteen weer terug. */
function naarOverzicht(g: Gesprek, oud: Stand[]): Gesprek {
  const doel = oud.at(-1);
  if (doel?.stap !== "adres" || !doel.voorkeur) return g;
  let n = g;
  for (let i = 1; i < oud.length && n.stap !== "adres"; i++) {
    const [van, s] = [oud[i - 1], oud[i]];
    if (van.stap !== n.stap) continue;
    const actie: Actie | null =
      n.stap === "uitkomst" && s.stap === "wanneer"
        ? { type: "verder" }
        : n.stap === "wanneer" && s.stap === "dag"
          ? { type: "naar", stap: "dag" }
          : s.stap === "tijd" && s.datum && kanOp(n, s.datum)
            ? { type: "dag", datum: s.datum }
            : s.stap === "adres" && s.voorkeur && kanOp(n, s.voorkeur)
              ? { type: "voorkeur", voorkeur: s.voorkeur }
              : null;
    if (actie) n = { ...doe(n, actie), zin: s.zin };
  }
  return n;
}
/** Past dit moment nog bij de klus? Een schouw heeft andere tijden dan een monteur. */
function kanOp(g: Stand, m: string | Voorkeur, nu = new Date()): boolean {
  if (!g.dienst) return false;
  if (typeof m === "string") return tijdblokken(g.dienst, m, nu, isSchouw(g)).length > 0;
  return m.soort !== "datum" || tijdblokken(g.dienst, m.datum, nu, isSchouw(g)).includes(m.blok);
}
/** Bij welke beurt de klant dit antwoord gaf, zodat het overzicht daarheen kan. 0: nergens. */
export function beurtVan(g: Gesprek, wat: "dienst" | "wanneer" | "kast" | { vraag: string }) {
  const alle: Stand[] = [...g.pad, g];
  const i =
    wat === "dienst"
      ? alle.findIndex((s) => s.dienst === g.dienst)
      : wat === "wanneer"
        ? alle.map((s) => s.stap).lastIndexOf("wanneer") + 1
        : wat === "kast"
          ? alle.findIndex((_, i) => i > 0 && alle[i - 1].stap === "kast")
          : alle.findIndex((s) => s.dienst === g.dienst && s.klaar.includes(wat.vraag));
  return Math.max(0, i);
}
/** Is de gewijzigde vraag beantwoord? Een vraag tussendoor telt niet. */
export const isKlaar = (g: Stand, b: Bewerk | null | undefined): b is Bewerk =>
  Boolean(b) &&
  !TUSSENDOOR.includes(g.stap) &&
  !(b!.code !== null && g.stap === "vraag" && g.vraag === b!.code);

export function doe(g: Gesprek, a: Actie): Gesprek {
  switch (a.type) {
    case "met":
      return maakAf(
        {
          ...doe(g, a.actie),
          zin: a.zin,
          getypt: a.getypt ?? false,
          aangepast: a.aangepast ?? false,
        },
        a.bewerk,
      );
    case "herstel":
      return a.gesprek;
    case "advies":
      return g.stap === "check" ? { ...g, advies: a.advies } : g;
    case "hervat": {
      const s = [...g.pad].reverse().find((x) => !TUSSENDOOR.includes(x.stap));
      return s ? zet(g, { ...s, zin: "", getypt: false, aangepast: false, hervat: true }) : g;
    }
    case "opnieuw":
      return nieuwGesprek();
    case "naar":
      return zet(g, {
        stap: a.stap,
        blok: a.blok ?? null,
        voorstel: a.voorstel ?? null,
        pagina: a.pagina ?? null,
        gevaar: a.gevaar ?? null,
        ...(a.tekst === undefined ? {} : { antwoordTekst: a.tekst }),
      });
    case "kast":
      if (g.stap !== "kast" || !g.kast || kastVraag(g.kast).key !== a.key) return g;
      return vooruit(g, {
        kast: kastAntwoord(g.kast, a.key, a.waarde),
        kastKeuze: { key: a.key, waarde: a.waarde },
      });
    case "dienst": {
      const def = DIENSTEN[a.dienst];
      const codes = new Set(def.vragen.map((v) => v.code));
      // Wat bij beide diensten hetzelfde betekent blijft staan, de rest vervalt.
      const oud = Object.fromEntries(
        Object.entries(g.antwoorden).filter(
          ([c]) => codes.has(c) && (g.dienst === a.dienst || c !== "tekening"),
        ),
      );
      const antwoorden = { ...a.ingevuld, ...oud };
      const s: Stand = {
        ...leeg,
        dienst: a.dienst,
        kast: kastAan && a.dienst === "groepenkast" ? (g.kast ?? beginKast(antwoorden)) : undefined,
        merk: a.dienst === "groepenkast" ? g.merk : undefined,
        antwoorden,
        eigenWoorden: a.woorden ?? g.eigenWoorden,
        klaar: Object.keys(antwoorden).filter((c) => codes.has(c)),
      };
      const n = zet(g, { ...s, ...door(s) });
      return a.kamer && huidigeVraag(n)?.huis?.apparaten ? { ...n, kamer: a.kamer } : n;
    }
    case "antwoord": {
      if (!g.vraag) return g;
      const antwoorden = { ...g.antwoorden, [g.vraag]: a.antwoord };
      if (a.open) return { ...g, antwoorden };
      return vooruit(g, { antwoorden, klaar: klaarMet(g, g.vraag) });
    }
    case "kamer": {
      const huis = huidigeVraag(g)?.huis;
      if (!huis) return g;
      const plekken = huisVan(g).plekken;
      const bestaat = plekken.some((p) => p.kamer === a.kamer);
      const kaal: Plek = { kamer: a.kamer, alles: false, apparaten: [], anders: "" };
      if (!huis.apparaten)
        return metHuis(
          g,
          bestaat ? plekken.filter((p) => p.kamer !== a.kamer) : [...plekken, kaal],
        );
      if (a.kamer === "meterkast" && g.vraag) {
        const m = metHuis(g, bestaat ? plekken : [...plekken, kaal]);
        return vooruit(g, { antwoorden: m.antwoorden, klaar: klaarMet(g, g.vraag) });
      }
      return { ...zet(metHuis(g, plekken), { kamer: a.kamer }) };
    }
    case "huis":
      return zet(g, { kamer: null });
    case "apparaat":
      return wijzigPlek(g, (p) => ({
        ...p,
        apparaten: p.apparaten.includes(a.apparaat)
          ? p.apparaten.filter((x) => x !== a.apparaat)
          : [...p.apparaten, a.apparaat],
      }));
    case "alles_hier":
      return wijzigPlek(g, (p) => ({
        ...p,
        anders: "",
        apparaten: p.alles ? [] : [...KAMERS[p.kamer].apparaten],
      }));
    case "anders":
      return wijzigPlek(g, (p) => ({ ...p, anders: a.tekst === null ? "" : a.tekst.slice(0, 80) }));
    case "alles":
      return metHuis(g, [], !huisVan(g).alles);
    case "verder":
      return g.stap === "vraag" && g.vraag
        ? vooruit(g, { klaar: klaarMet(g, g.vraag) })
        : g.stap === "uitkomst"
          ? zet(g, { stap: "wanneer" })
          : vooruit(g, {});
    case "check": {
      const check = { vermoeden: a.vermoeden, antwoord: a.antwoord };
      return zet(g, { check, stap: a.klaar ? "opgelost" : "uitkomst" });
    }
    case "meekijken":
      return zet(g, { meekijken: true });
    case "extra":
      return {
        ...g,
        extras: g.extras.includes(a.code)
          ? g.extras.filter((x) => x !== a.code)
          : [...g.extras, a.code],
      };
    case "merk":
      return g.kast ? { ...g, merk: a.merk } : g;
    case "dag":
      return zet(g, { datum: a.datum, stap: "tijd" });
    case "voorkeur":
      return zet(g, {
        voorkeur: a.voorkeur,
        datum: a.voorkeur.soort === "datum" ? a.voorkeur.datum : null,
        stap: "adres",
      });
    case "woorden":
      return {
        ...g,
        eigenWoorden: (g.eigenWoorden ? `${g.eigenWoorden}. ${a.tekst}` : a.tekst).slice(0, 1000),
      };
    case "wijzig": {
      const s: Partial<Stand> = { klaar: g.klaar.filter((c) => c !== a.code), check: null };
      const v = g.dienst ? DIENSTEN[g.dienst].vragen.find((x) => x.code === a.code) : null;
      return zet(g, {
        ...s,
        stap: "vraag",
        vraag: a.code,
        kamer: v?.huis?.apparaten && v.huis.kamers.length === 1 ? v.huis.kamers[0] : null,
      });
    }
    case "bijwerken": {
      const antwoorden = { ...g.antwoorden, ...a.antwoorden };
      const klaar = [...new Set([...g.klaar, ...Object.keys(a.antwoorden)])];
      if (a.kamer)
        return zet(g, {
          antwoorden,
          klaar: klaar.filter((c) => c !== "waar"),
          check: null,
          stap: "vraag",
          vraag: "waar",
          kamer: a.kamer,
        });
      return vooruit(g, { antwoorden, klaar, check: null });
    }
    case "stop":
    case "terug": {
      const vorige = g.pad.at(-1);
      // Ook na een waarschuwing: wat de klant al invulde blijft staan, de gevaarlijke zin niet.
      if (!vorige) return nieuwGesprek();
      return { ...vorige, pad: g.pad.slice(0, -1) };
    }
  }
}

/** Een foto vanaf de prijskaart. Wij kijken zelf of het 1 of 3 fasen is, dus dat vragen we niet meer. */
export const metKastFoto = (g: Stand, fase?: Fase | null): Actie =>
  naarKast(g, {
    fasen: fase
      ? { soort: "keuze", code: fase }
      : (g.antwoorden["fasen"] ?? { soort: "keuze", code: "weet_niet" }),
    foto_meterkast: { soort: "foto", overgeslagen: false },
  });
export type Fase = "een" | "drie";
/** De klant koos een kast op de prijskaart. */
export const metKastKeuze = (g: Stand, fase: Fase): Actie =>
  naarKast(g, { fasen: { soort: "keuze", code: fase } });
const naarKast = (g: Stand, antwoorden: Antwoorden): Actie =>
  g.dienst === "groepenkast"
    ? { type: "bijwerken", antwoorden }
    : { type: "dienst", dienst: "groepenkast", ingevuld: antwoorden };

export const herkendNaarActie = (h: Herkend, woorden: string): Actie => ({
  type: "dienst",
  dienst: h.dienst,
  ingevuld: h.ingevuld,
  kamer: h.kamer,
  woorden,
});
