import type { Dienst } from "./contract";
import type { Stand } from "./gesprek";
import { vraag as kastVraag } from "./kast";

/**
 * Bij welke stap een klant is, om te zien waar mensen afhaken. Alleen vaste codes:
 * nooit antwoorden, woorden of contactgegevens. Op de site gaat dit door trackBooking,
 * niet door een tweede meetsysteem.
 */
export type Meting = {
  soort: "geopend" | "gestart" | "stap" | "verzonden" | "doorverwezen" | "fout";
  /** Leeg zolang de klant nog geen klus koos. */
  dienst: Dienst | null;
  /** Een vaste code: de stap, waarheen de klant ging, of wat er misging. */
  stap: string;
};
/** Waar een link heen gaat, als vaste code. Het nummer zelf meten we niet. */
export const doorNaar = (href: string): string =>
  href === "tel:112" ? "112" : /08009009/.test(href) ? "netbeheerder" : "bellen";

/** "bewaard" heeft nog geen aanvraagnummer en telt dus nergens mee, ook niet als verzonden. */
const NIET: Stand["stap"][] = [
  "begin",
  "diensten",
  "antwoord",
  "nagevraagd",
  "kantoorvraag",
  "bewaard",
];
export function stapCode(g: Stand): string | null {
  if (!g.dienst || NIET.includes(g.stap)) return null;
  if (g.stap === "vraag") return g.vraag ? `vraag_${g.vraag}` : null;
  // De fasevragen tellen als één stap, hoeveel apparaten het ook zijn.
  if (g.stap === "kast") return g.kast ? `kast_${kastVraag(g.kast).key.split(".")[0]}` : null;
  return g.stap;
}
/** Wat er nieuw te melden is. `gezien` houdt bij wat dit gesprek al gemeld heeft. */
export function metingen(g: Stand, gezien: Set<string>): Meting[] {
  const stap = stapCode(g);
  if (!stap || !g.dienst) return [];
  const uit: Meting[] = [];
  const meld = (soort: Meting["soort"], sleutel: string) => {
    if (gezien.has(sleutel)) return;
    gezien.add(sleutel);
    uit.push({ soort, dienst: g.dienst, stap });
  };
  meld("gestart", `gestart:${g.dienst}`);
  if (stap === "klaar") meld("verzonden", "verzonden");
  else meld("stap", `${g.dienst}:${stap}`);
  return uit;
}
