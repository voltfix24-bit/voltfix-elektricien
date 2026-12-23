import type { GevaarSoort } from "./contract";

/**
 * Vaste gevaarregel, zonder netwerk en zonder AI. Bij twijfel is het gevaar:
 * een keer te vaak waarschuwen is beter dan een keer te weinig.
 */
const ELEKTRA =
  "(meterkast|groepenkast|stoppenkast|stopcontact(?:en)?|stekkers?|stekkerdoos|kabels?|snoer|schakelaar|bedrading|leiding|laadpaal|lamp|elektra|perilex|outlets?|sockets?|plugs?|fuse ?box|wiring|wires?|switch|charger|electric\\w*)";
const bij = (woorden: string) =>
  new RegExp(`${ELEKTRA}[^.!?]{0,60}(?:${woorden})|(?:${woorden})[^.!?]{0,60}${ELEKTRA}`);

const REGELS: [GevaarSoort, RegExp][] = [
  [
    "schok",
    /schok|elektrocut|onder stroom gestaan|stroomstoot|\btintel|electric shock|\bshocked\b|\bgot a shock|\btingl/,
  ],
  ["vonken", /vonk|knetter|steekvlam|\bknal|ontplof|\bspark(s|ed|ing)?\b|crackl|\bbang\b|explo/],
  [
    "brandlucht",
    /schroei|brandlucht|verbrand|\bruik|\bstink|(smell|stench)|burn(ing|t)|gesmolten|smelt|melt(ed|ing)/,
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
