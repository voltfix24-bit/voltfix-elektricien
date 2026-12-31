import { prices } from "@/lib/pricing";
import { T, type BerichtAntwoord, type Blok, type Dienst, type Taal } from "./contract";
import { DIENSTEN } from "./diensten";
import { KENNISBANK, vraagtNaarWet, zegt, zoek, type Kennis } from "./kennisbank";
import { bedrag } from "./tarief";

type Kaartje = [Pick<RegExp, "test">, (t: Taal) => string, Blok];
const woorden = (x: string) => new Set(x.trim().split(/\s+/));
const inWoorden = (q: string) => q.toLowerCase().match(/[\p{L}\d]+/gu) ?? [];
/** Woorden die niets over de klus zeggen. */
const GEWOON = `wat hoeveel is zijn het de een er als dat dit wordt ik je jij jullie we van voor bij in om aan
  te ook nog wel graag dan of en eigenlijk ongeveer jouw jullie kan kun kunnen kunt mag wil willen
  what how much is are the a an it if you your i we for of in to at do does can could would like also`;
const PRIJS = `kost kosten prijs prijzen tarief tarieven reken rekenen berekenen betaal vraagt vragen
  cost costs price prices rate rates charge charges pay`;
const TARIEF = woorden(
  `${GEWOON} ${PRIJS} uur uurtarief uurloon uurprijs per elektricien monteur langskomt langskomen komt
  komen storing avond weekend nacht s hour hourly electrician visit come comes out callout evening night`,
);
/**
 * Alleen als elk woord bij het uurtarief past. Staat er iets anders in, dan gaat de vraag over een
 * klus en zou dit bedrag verkeerd zijn. Dan helpt een collega.
 */
function overUurtarief(q: string): boolean {
  const w = inWoorden(q);
  return (
    w.every((x) => TARIEF.has(x)) &&
    w.some((x) => /^(uur.*|elektricien|monteur|storing|hour|hourly|electrician)$/.test(x)) &&
    w.some((x) => woorden(PRIJS).has(x) || /^(uur.+|hourly)$/.test(x))
  );
}
const e = (n: number, t: Taal) => bedrag(n * 100, t);
const NIEUW = /^(nieuwe?|new|vervang\w*|replac\w*|aanleg\w*|install\w*|plaats\w*)$/;
const vraagtPrijsVan = (kern: RegExp, lijst: Set<string>) => (q: string) => {
  const w = inWoorden(q);
  return (
    w.some((x) => kern.test(x)) &&
    w.some((x) => woorden(PRIJS).has(x) || NIEUW.test(x)) &&
    w.every((x) => lijst.has(x) || kern.test(x) || NIEUW.test(x))
  );
};
const FASE =
  "1 2 3 fase fasen phase phases single three met with inclusief including btw vat totaal total";
const kastPrijsVraag = vraagtPrijsVan(
  /^(groepenkast(en)?|meterkast(en)?|fuse|fusebox)$/,
  woorden(
    `${GEWOON} ${PRIJS} ${FASE} 6 7 8 9 10 11 12 groep groepen circuit circuits box boxes extra`,
  ),
);
/** Eén zekering of een groep ín de kast is geen nieuwe kast. */
const overNieuweKast = (q: string) =>
  kastPrijsVraag(q) &&
  !/\bfuses?\b(?! ?box)|\b(in|into) .*(kast|fuse ?box)|\bgroep(en)? (vervang|plaats|aanleg)/i.test(
    q,
  );
const overLaadpaal = vraagtPrijsVan(
  /^(laadpaal|laadpalen|charger|chargers)$/,
  woorden(`${GEWOON} ${PRIJS} ${FASE} ev car auto thuis home aansluiten`),
);
/**
 * Prijskaarten en het werkgebied, met bedragen uit de prijslijst. De naam is het ID uit de
 * kennisbank: is dat antwoord goedgekeurd, dan staat die tekst bij de kaart. Al het andere
 * zegt Sparky pas na akkoord.
 */
const KAARTEN: Record<string, Kaartje> = {
  "gk-prijs": [
    { test: overNieuweKast },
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
    { test: overLaadpaal },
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
    /waar werk|werkgebied|kom(en|t) (jullie|je) (ook )?in (?!de|het|een|week)|which area|where do you work/i,
    (t) =>
      t === "nl"
        ? "Woon je daarbuiten? Vraag het gerust, dan kijkt kantoor of we kunnen komen."
        : "Live elsewhere? Just ask and the office will check.",
    { soort: "gebied", plaatsen: ["Amsterdam", "Amstelveen", "Diemen", "Ouder-Amstel", "Zaandam"] },
  ],
  "prijs-uur": [
    { test: overUurtarief },
    (t) =>
      t === "nl"
        ? "Dit is het eerste uur, met voorrijden en btw. Je hoort de prijs altijd vooraf."
        : "This is the first hour, with call-out and VAT. You always hear the price upfront.",
    { soort: "tijden", overdag: prices.emergencyFirstHour, daarbuiten: prices.offHoursFirstHour },
  ],
};
const MERK = /^(hager|eaton|abb|aeg|schneider|siemens|gewiss|emat|attema)$/;
const MERKVRAAG = woorden(
  `${GEWOON} ${PRIJS} kast kasten groepenkast groepenkasten meterkast merk merken nieuwe nieuw krijgen krijg
  plaatsen plaats plaatst leveren levert lever gebruiken gebruik gebruikt hebben heb liever kiezen kies
  mogelijk extra meer meerprijs duurder met bijvoorbeeld
  fuse box boxes board brand brands new get have install fit supply use prefer choose possible extra more
  from with`,
);
/** Een vraag met een merknaam, en verder alleen woorden die bij een groepenkast passen. */
const merkVraag = (kennis: readonly Kennis[], q: string) => {
  const w = inWoorden(q);
  return w.some((x) => MERK.test(x)) && w.every((x) => MERK.test(x) || MERKVRAAG.has(x))
    ? kennis.find((k) => k.id === "gk-merk")
    : undefined;
};
const RECLAME =
  /\bseo\b|backlink|marketingbureau|leads kopen|webdesign|samenwerking|guest ?post|promot/i;
/** De pagina op de site waar een antwoord staat. Een bron die geen pagina is, laten we weg. */
const paginaBij = (id: string, kennis: readonly Kennis[]): { pagina?: string } => {
  const bron = kennis.find((k) => k.id === id)?.bron ?? "";
  return /^\/[a-z0-9-]+$/.test(bron) ? { pagina: bron } : {};
};

/** Een goedgekeurd antwoord met zijn prijskaart en pagina, of null zonder akkoord. */
export function antwoordMetId(
  kennis: readonly Kennis[],
  id: string,
  taal: Taal,
): BerichtAntwoord | null {
  const tekst = zegt(
    kennis.find((k) => k.id === id),
    taal,
  );
  if (!tekst) return null;
  return {
    soort: "antwoord",
    tekst,
    ...(Object.hasOwn(KAARTEN, id) ? { blok: KAARTEN[id][2] } : {}),
    ...paginaBij(id, kennis),
  };
}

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
    const goed = k && antwoordMetId(kennis, k.id, taal);
    if (goed) return goed;
    const kaart = k && Object.hasOwn(KAARTEN, k.id) ? KAARTEN[k.id] : undefined;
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
