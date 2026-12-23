import type {
  Antwoord,
  Antwoorden,
  Apparaat,
  Dienst,
  Kamer,
  Plek,
  Vermoeden,
  Voorkeur,
  Vraag,
} from "./contract";
import { DIENSTEN, volgendeVraag } from "./diensten";
import type { Herkend } from "./herken";
import { KAMERS } from "./huis";

export type Stap =
  | "begin"
  | "diensten"
  | "vraag"
  | "check"
  | "opgelost"
  | "uitkomst"
  | "wanneer"
  | "adres"
  | "klaar"
  | "antwoord"
  | "nagevraagd"
  | "kantoorvraag"
  | "gevaar";

export type Stand = {
  stap: Stap;
  dienst: Dienst | null;
  vraag: string | null;
  /** Het vertrek dat in het huis openstaat. */
  kamer: Kamer | null;
  antwoorden: Antwoorden;
  klaar: string[];
  check: { vermoeden: Vermoeden; antwoord: 0 | 1 } | null;
  extras: string[];
  voorkeur: Voorkeur | null;
  eigenWoorden: string;
  antwoordTekst: string;
  /** Wat de klant het laatst zei of aantikte. Staat boven het antwoord. */
  zin: string;
};
export type Gesprek = Stand & { pad: Stand[] };

const leeg: Stand = {
  stap: "begin",
  dienst: null,
  vraag: null,
  kamer: null,
  antwoorden: {},
  klaar: [],
  check: null,
  extras: [],
  voorkeur: null,
  eigenWoorden: "",
  antwoordTekst: "",
  zin: "",
};
export const nieuwGesprek = (): Gesprek => ({ ...leeg, pad: [] });

export type Actie =
  | { type: "opnieuw" }
  /** Een stap met de woorden van de klant erbij. */
  | { type: "met"; zin: string; actie: Actie }
  | { type: "naar"; stap: Stap; tekst?: string }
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
  | { type: "extra"; code: string }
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
  ...nieuw,
  pad: [...g.pad, bewaar(g)],
});

/** Eerst de vragen, dan de check, dan de uitkomst. */
function door(g: Stand): Partial<Stand> {
  if (!g.dienst) return { stap: "begin" };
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

export function doe(g: Gesprek, a: Actie): Gesprek {
  switch (a.type) {
    case "met":
      return { ...doe(g, a.actie), zin: a.zin };
    case "opnieuw":
      return nieuwGesprek();
    case "naar":
      return zet(g, {
        stap: a.stap,
        zin: "",
        ...(a.tekst === undefined ? {} : { antwoordTekst: a.tekst }),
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
      return {
        ...g,
        kamer: null,
        pad: g.pad.at(-1)?.vraag === g.vraag ? g.pad.slice(0, -1) : g.pad,
      };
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
    case "extra":
      return {
        ...g,
        extras: g.extras.includes(a.code)
          ? g.extras.filter((x) => x !== a.code)
          : [...g.extras, a.code],
      };
    case "voorkeur":
      return zet(g, { voorkeur: a.voorkeur, stap: "adres" });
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
      // Na gevaar begint het gesprek altijd opnieuw.
      if (!vorige || (g.stap === "gevaar" && a.type === "terug")) return nieuwGesprek();
      return { ...vorige, pad: g.pad.slice(0, -1) };
    }
  }
}

export const herkendNaarActie = (h: Herkend, woorden: string): Actie => ({
  type: "dienst",
  dienst: h.dienst,
  ingevuld: h.ingevuld,
  kamer: h.kamer,
  woorden,
});
