import { gevaarBlokken } from "./gevaar";
import bestand from "../../../docs/sparky/KENNISBANK.md?raw";
import { ratingLine } from "@/data/reviews";
import { perilexConsumerAmount } from "@/lib/perilex-content";
import { lianderTariffs, prices } from "@/lib/pricing";
import type { Taal } from "./contract";
import { bedrag } from "./tarief";

/**
 * De antwoorden van Sparky. De tekst staat in KENNISBANK.md en GEVAAR.md, de bedragen
 * alleen in de prijsbestanden. Hier komt dat samen.
 */
export * from "./kennis-zoek";
import type { Kennis } from "./kennis-zoek";

/**
 * Alleen de eigenaar keurt goed. Zet hier de ID's van goedgekeurde antwoorden neer. Wijzigt een
 * tekst daarna, haal het ID dan weg tot de eigenaar de nieuwe tekst heeft gelezen.
 * Goedgekeurd op 28-12-2026.
 */
export const GOEDGEKEURD: readonly string[] = [
  "gevaar-rook",
  "gevaar-warm",
  "gevaar-tinteling",
  "gevaar-water",
  "gevaar-gas",
  "storing-geen-stroom",
  "storing-aardlek",
  "storing-ketel",
  "spoed-snelheid",
  "prijs-uur",
  "prijs-voorrijden",
  "prijs-schouw",
  "prijs-vast",
  "betalen",
  "garantie",
  "werkgebied",
  "keuring",
  "gk-prijs",
  "gk-duurder",
  "gk-duur",
  "gk-verouderd",
  "gk-uitbreiden",
  "gk-past",
  "gk-merk",
  "gk-schakelt-uit",
  "gk-huur-vve",
  "aarding-ontbreekt",
  "aarding-weg",
  "aarding-prijs",
  "bedrading",
  "kleuren",
  "fase-welke",
  "fase-nodig",
  "verzwaren-volgorde",
  "verzwaren-kosten",
  "verzwaren-schakelaar",
  "verzwaren-duur",
  "stijgleiding",
  "perilex-prijs",
  "perilex-fase",
  "laadpaal-prijs",
  "laadpaal-vve",
  "wie-is-sparky",
  "over-voltfix",
  "foto-hoe",
  "weet-ik-niet",
];

export function leesKennisbank(md: string, goedgekeurd: readonly string[] = GOEDGEKEURD): Kennis[] {
  return md.split(/^## /m).flatMap((deel) => {
    const [onderwerp, ...rest] = deel.split("\n");
    return rest
      .join("\n")
      .split(/^### /m)
      .slice(1)
      .map((blok) => {
        const id = /^`([a-z0-9-]+)`/.exec(blok)?.[1] ?? "";
        const veld = (naam: string) =>
          new RegExp(`^- \\*\\*${naam}:\\*\\* (.+)$`, "m").exec(blok)?.[1].trim() ?? "";
        const [nl, en, vragen] = [veld("NL"), veld("EN"), veld("Vragen")];
        if (!id || !nl || !en || !vragen)
          throw Error(`KENNISBANK.md: antwoord "${id || blok.slice(0, 30)}" is niet compleet`);
        return {
          id,
          onderwerp: onderwerp.trim(),
          // Tussen haakjes staat uitleg, geen vraag van een klant.
          vragen: vragen.split(" · ").filter((v) => !v.startsWith("(")),
          nl,
          en,
          daarna: veld("Daarna"),
          bron: veld("Bron").replaceAll("`", ""),
          akkoord: goedgekeurd.includes(id),
        };
      });
  });
}
export const KENNISBANK = leesKennisbank(
  bestand.replace(/^## Gevaar en storing$/m, (kop) => kop + "\n\n" + gevaarBlokken),
);

/* ---------- Prijzen invullen ---------- */
const heeft = <O extends object>(o: O, k: string): k is Extract<keyof O, string> =>
  Object.hasOwn(o, k);

function prijsVan(code: string, taal: Taal): string | null {
  const [groep, sleutel, ...meer] = code.split(".");
  if (meer.length) return null;
  if (sleutel === undefined)
    return heeft(prices, groep) ? bedrag(Math.round(prices[groep] * 100), taal) : null;
  if (groep === "liander") {
    if (!heeft(lianderTariffs, sleutel)) return null;
    const n = lianderTariffs[sleutel];
    return sleutel === "year" ? String(n) : bedrag(Math.round(n * 100), taal);
  }
  if (groep === "perilex")
    try {
      return perilexConsumerAmount(sleutel as Parameters<typeof perilexConsumerAmount>[0], taal);
    } catch {
      return null;
    }
  return null;
}
/** Deze zin in de kennisbank zegt waar de score vandaan komt. De klant krijgt de score zelf. */
const SCORE = /[^.]*`src\/data\/reviews\.ts`\./;
const score = (taal: Taal) =>
  taal === "nl"
    ? ` Klanten geven ons ${ratingLine("nl")}.`
    : ` Customers rate us ${ratingLine("en")}.`;
/** De enige aankomsttijd die Sparky mag noemen, en alleen bij spoed. */
const VASTE_TIJD = /binnen 1 uur ter plaatse|on site within 1 hour/gi;
const ANDERE_TIJD =
  /\b(binnen|within|in)\s+(\S+\s+)?(minuten|minuut|uur|kwartier|minutes?|hours?)\b/i;

export type Ingevuld = { tekst: string; fout: null } | { tekst: null; fout: string };

/** De tekst zoals de klant hem ziet. Klopt er iets niet, dan is er geen tekst. */
export function vulIn(tekst: string, taal: Taal): Ingevuld {
  const niet = (fout: string): Ingevuld => ({ tekst: null, fout });
  if (!tekst.trim()) return niet("Er is geen tekst in deze taal.");
  if (/€|\beuro\b/i.test(tekst)) return niet("Gebruik een prijscode in plaats van een bedrag.");
  if (ANDERE_TIJD.test(tekst.replace(VASTE_TIJD, "")))
    return niet("Er staat een andere aankomsttijd in dan de vaste zin voor spoed.");
  let onbekend = "";
  const uit = tekst
    .replace(SCORE, () => score(taal))
    .replace(/\{([^{}]*)\}/g, (heel, code: string) => {
      const p = prijsVan(code, taal);
      if (p === null) onbekend ||= heel;
      return p ?? heel;
    });
  if (onbekend) return niet(`Onbekende prijscode: ${onbekend}`);
  if (/[{}`]/.test(uit)) return niet("Er staat nog uitleg voor de bouwer in.");
  return { tekst: uit.trim(), fout: null };
}
/** Alleen een goedgekeurd antwoord dat in deze taal helemaal klopt. */
export const zegt = (k: Kennis | undefined, taal: Taal): string | null =>
  k?.akkoord ? vulIn(k[taal], taal).tekst : null;
