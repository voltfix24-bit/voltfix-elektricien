import { prices } from "@/lib/pricing";
import { T, type BerichtAntwoord, type Blok, type Dienst, type Taal } from "./contract";
import { DIENSTEN } from "./diensten";
import { KENNISBANK, vraagtNaarWet, zegt, zoek, type Kennis } from "./kennisbank";
import { bedrag } from "./tarief";

type Kaartje = [RegExp, (t: Taal) => string, Blok];
const e = (n: number, t: Taal) => bedrag(n * 100, t);
/**
 * Prijskaarten en het werkgebied, met bedragen uit de prijslijst. De naam is het ID uit de
 * kennisbank: is dat antwoord goedgekeurd, dan staat die tekst bij de kaart. Al het andere
 * zegt Sparky pas na akkoord.
 */
const KAARTEN: Record<string, Kaartje> = {
  "gk-prijs": [
    /groepenkast|meterkast|fuse ?box/i,
    (t) =>
      t === "nl"
        ? `Met 3 fasen zitten er 9 groepen in. Een extra groep kost vanaf ${e(prices.groepenkastExtraGroup, t)}, afhankelijk van het type. Je hoeft zelf niet te kiezen: stuur een foto voor een vaste prijs.`
        : `With 3 phases, 9 circuits are included. An extra circuit costs from ${e(prices.groepenkastExtraGroup, t)}, depending on the type. No need to choose yourself: send a photo for a fixed price.`,
    {
      soort: "prijskaart",
      dienst: "groepenkast",
      kop: T("Inclusief materiaal, montage en btw.", "Materials, fitting and VAT included."),
      kolommen: [
        {
          naam: T("1 fase", "1 phase"),
          euro: prices.groepenkast1Phase,
          vanaf: true,
          tekening: "een_fase",
        },
        {
          naam: T("3 fasen", "3 phases"),
          euro: prices.groepenkast3Phase,
          vanaf: true,
          tekening: "drie_fasen",
        },
      ],
    },
  ],
  "laadpaal-prijs": [
    /laadpaal|charger/i,
    (t) =>
      t === "nl"
        ? `Met btw, als er een vrije groep is. Anders komt er vanaf ${e(prices.laadpaalExtraGroupFrom, t)} bij. De laadpaal zelf zit er niet bij.`
        : `VAT included, if there is a free circuit. Otherwise add from ${e(prices.laadpaalExtraGroupFrom, t)}. The charger itself is not included.`,
    {
      soort: "prijzen",
      regels: [
        {
          naam: T("1 fase", "1 phase"),
          euro: prices.laadpaal1PhaseFrom,
          vanaf: true,
          tekening: "een_fase",
        },
        {
          naam: T("3 fasen", "3 phases"),
          euro: prices.laadpaal3PhaseFrom,
          vanaf: true,
          tekening: "drie_fasen",
        },
      ],
    },
  ],
  werkgebied: [
    /waar werk|werkgebied|kom(en|t) .*in|which area|where do you/i,
    (t) =>
      t === "nl"
        ? "Woon je daarbuiten? Vraag het gerust, dan kijkt kantoor of we kunnen komen."
        : "Live elsewhere? Just ask and the office will check.",
    { soort: "gebied", plaatsen: ["Amsterdam", "Amstelveen", "Diemen", "Ouder-Amstel", "Zaandam"] },
  ],
  "prijs-uur": [
    // Alleen een vraag over de komst zelf. Een ander bedrag zou voor die klus verkeerd zijn.
    /(?=.*(kost|prijs|tarief|cost|price|rate|how much))(?=.*(\buur|tarief|elektricien|monteur|langs|storing|hour|rate|electrician|call-?out|\b(dit|het|jullie|this|it|you)\b))/i,
    (t) =>
      t === "nl"
        ? "Dit is het eerste uur, met voorrijden en btw. Je hoort de prijs altijd vooraf."
        : "This is the first hour, with call-out and VAT. You always hear the price upfront.",
    { soort: "tijden", overdag: prices.emergencyFirstHour, daarbuiten: prices.offHoursFirstHour },
  ],
};
/** Een vraag met een merknaam gaat over de merkkeuze, behalve bij garantie. */
const MERKNAAM = /\b(hager|eaton|abb|aeg|schneider|siemens|gewiss|emat|attema)\b/i;
const OVER_MERK =
  /kost|prijs|krijg|plaats|lever|gebruik|liever|kiez|possible|install|\buse\b|cost|price|prefer/i;
const merkVraag = (kennis: readonly Kennis[], q: string) =>
  MERKNAAM.test(q) && OVER_MERK.test(q) && !/garantie|warranty|guarantee/i.test(q)
    ? kennis.find((k) => k.id === "gk-merk")
    : undefined;
const RECLAME =
  /\bseo\b|backlink|marketingbureau|leads kopen|webdesign|samenwerking|guest ?post|promot/i;
/** De pagina op de site waar een antwoord staat. Een bron die geen pagina is, laten we weg. */
const paginaBij = (id: string, kennis: readonly Kennis[]): { pagina?: string } => {
  const bron = kennis.find((k) => k.id === id)?.bron ?? "";
  return /^\/[a-z0-9-]+$/.test(bron) ? { pagina: bron } : {};
};

/** Het antwoord op een vraag, of null als Sparky het niet zeker weet. Dan verzint hij niets. */
export function antwoordOp(
  kennis: readonly Kennis[],
  tekst: string,
  taal: Taal,
  klus?: Dienst,
): BerichtAntwoord | null {
  if (RECLAME.test(tekst)) return { soort: "reclame" };
  if (!vraagtNaarWet(tekst)) {
    const k = zoek(kennis, tekst) ?? merkVraag(kennis, tekst);
    const goed = zegt(k, taal);
    const kaart = k && Object.hasOwn(KAARTEN, k.id) ? KAARTEN[k.id] : undefined;
    if (goed)
      return {
        soort: "antwoord",
        tekst: goed,
        ...(kaart ? { blok: kaart[2] } : {}),
        ...paginaBij(k!.id, kennis),
      };
    // Een voorstel zonder prijskaart wacht op akkoord. Dan vraagt Sparky het na.
    const over = klus && /kost|cost/i.test(tekst) ? `${tekst} ${DIENSTEN[klus].naam.nl}` : tekst;
    const id = kaart
      ? k!.id
      : k
        ? undefined
        : Object.keys(KAARTEN).find((x) => KAARTEN[x][0].test(over));
    if (id)
      return {
        soort: "antwoord",
        tekst: KAARTEN[id][1](taal),
        blok: KAARTEN[id][2],
        ...paginaBij(id, kennis),
      };
  }
  return null;
}

/** Een goedgekeurd antwoord zoals de klant het ziet. Meer gaat er niet naar de browser. */
export type Goedgekeurd = { id: string; vragen: string[]; nl: string | null; en: string | null };
export const goedgekeurd = (kennis: readonly Kennis[] = KENNISBANK): Goedgekeurd[] =>
  kennis
    .filter((k) => k.akkoord)
    .map((k) => ({ id: k.id, vragen: k.vragen, nl: zegt(k, "nl"), en: zegt(k, "en") }));
