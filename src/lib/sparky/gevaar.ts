import gevaarBlokken from "../../../docs/sparky/GEVAAR.md?raw";
import type { GevaarSoort, Taal } from "./contract";

/**
 * Vaste gevaarregel, zonder netwerk en zonder AI. Bij twijfel is het gevaar:
 * een keer te vaak waarschuwen is beter dan een keer te weinig.
 */
const ELEKTRA =
  "(meterkast|groepenkast|stoppenkast|stopcontact(?:en)?|stekkers?|stekkerdoos|kabels?|snoer|schakelaar|bedrading|leiding|laadpaal|lamp|smelt(?:zekering(?:en)?|patro(?:on|nen)|veilighe(?:id|den))|elektra|perilex|outlets?|sockets?|plugs?|fuse ?box|wiring|wires?|switch|charger|electric\\w*)";
const bij = (woorden: string) =>
  new RegExp(`${ELEKTRA}[^.!?]{0,60}(?:${woorden})|(?:${woorden})[^.!?]{0,60}${ELEKTRA}`);

const REGELS: [GevaarSoort, RegExp][] = [
  // Gas gaat voor: dan mag je ook geen schakelaar aanraken.
  [
    "gas",
    /gas(lucht|lek|geur)|\bgas leak|(ruik|stink|smell)[^.!?]{0,30}\bgas\b|\bgas\b[^.!?]{0,30}(ruik|stink|smell|lekt)/,
  ],
  [
    "schok",
    /schok|elektrocut|onder stroom gestaan|stroomstoot|\btintel|electric shock|\bshocked\b|\bgot a shock|\btingl/,
  ],
  ["vonken", /vonk|knetter|steekvlam|\bknal|ontplof|\bspark(s|ed|ing)?\b|crackl|\bbang\b|explo/],
  [
    "brandlucht",
    /schroei|brandlucht|verbrand|\bruik|\bstink|(smell|stench)|burn(ing|t)|gesmolten|smelt(?!zekering|patro|veilig)|melt(ed|ing)/,
  ],
  [
    "rook",
    /\brook\b|rookt|smeul|\bvlam|\bin brand\b|\bbrand(je)?\b(?!\s*(nieuw|meld|schoon|stof))|\bhet brandt\b(?! niet)|\bsmoke\b(?! (alarm|detector))|\bsmoking\b|\bfire\b(?! ?(alarm|place))|\bflames?\b/,
  ],
  [
    "hitte",
    bij(
      "\\bheet\\b|\\bhete\\b|\\bhot\\b|\\bwarm(?:e|er)?\\b|hitte|gloei|oververhit|overheat|verkleur|zoem|\\bbromt?\\b|buzz|discolou?r",
    ),
  ],
  // Bruin of zwart geworden. Een zwart stopcontact kopen is geen gevaar.
  [
    "hitte",
    /(stopcontact(en)?|stekkers?|stekkerdoos|schakelaar|smelt(?:zekering(?:en)?|patro(?:on|nen)|veilighe(?:id|den))|outlets?|sockets?|plugs?)\b[^.!?]{0,20}\b(is|zijn|wordt|worden|werd|ziet|zien|are|has|have|looks?|turned|turning)\b[^.!?]{0,20}\b(bruin|zwart|brown|black)\b/,
  ],
  [
    "overig",
    /blank(e)? (metaal|metalen|draad|draden|koper)|(open|bloot)liggende? (draad|draden|bedrading)|(bare|exposed) (metal|wires?|copper)/,
  ],
  [
    "water",
    bij(
      "\\bwater\\b|\\blekt\\b|lekkage|\\bnat\\b|\\bnatte\\b|\\bvocht(?:ig)?\\b|\\bwet\\b|\\bleak(?:s|ing)?\\b|flood|overstroom",
    ),
  ],
];
/** Gewone apparaten en eigenschappen waarin 'heet' of 'water' niets zegt. */
const GEWOON =
  /kokend[ -]?water\w*|waterkoker|water heater|hot ?water|warm ?water|hot ?tub|warmtepomp|heat pump|waterdicht\w*|waterproof|vloerverwarming|koudwater/g;

export function vindGevaar(tekst: string): GevaarSoort | null {
  const t = tekst
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .replace(GEWOON, " ");
  return REGELS.find(([, regel]) => regel.test(t))?.[0] ?? null;
}

/** De vaste tekst die bij een soort gevaar hoort, op ID in de kennisbank. */
export const GEVAAR_ID: Partial<Record<GevaarSoort, string>> = {
  gas: "gevaar-gas",
  rook: "gevaar-rook",
  vonken: "gevaar-rook",
  brandlucht: "gevaar-rook",
  hitte: "gevaar-warm",
  schok: "gevaar-tinteling",
  water: "gevaar-water",
};

// Alleen deze vijf blokken gaan mee naar de browser.
export { gevaarBlokken };
const teksten = new Map(
  gevaarBlokken
    .split(/^### /m)
    .slice(1)
    .map((blok) => {
      const id = /^`([a-z0-9-]+)`/.exec(blok)?.[1];
      const nl = /^- \*\*NL:\*\* (.+)$/m.exec(blok)?.[1];
      const en = /^- \*\*EN:\*\* (.+)$/m.exec(blok)?.[1];
      return [id, { nl, en }] as const;
    }),
);
export const gevaarTekst = (id: string, taal: Taal) => teksten.get(id)?.[taal] ?? null;
