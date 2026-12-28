import { amsterdamNow } from "@/lib/schedule";
import type { Dienst, Taal, Tijdblok, Uitkomst, Voorkeur } from "./contract";
import { isFeestdag, isKantoorklok, prijs } from "./tarief";

/**
 * Welke dagen en tijden een klant als voorkeur kan kiezen. Het blijft een voorkeur:
 * kantoor bevestigt de tijd. Alles gaat over de klok van Amsterdam. De uren zijn die van
 * lib/schedule.ts (08:00 tot 20:00, vandaag met een uur ruimte), hier per twee uur.
 */
const OVERDAG: Tijdblok[] = ["08-10", "10-12", "12-14", "14-16", "16-18"];
const AVOND: Tijdblok[] = ["18-20"];
const WEKEN = 8;

const twee = (n: number) => String(n).padStart(2, "0");
export const isoDag = (d: Date) =>
  `${d.getFullYear()}-${twee(d.getMonth() + 1)}-${twee(d.getDate())}`;
export const vanIso = (datum: string): Date => {
  const [j, m, d] = datum.split("-").map(Number);
  return new Date(j, m - 1, d);
};
/** Vandaag plus een aantal dagen. */
export const overDagen = (n: number, nu = new Date()): string => {
  const d = amsterdamNow(nu);
  return isoDag(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n));
};
const beginuur = (b: Tijdblok) => (b === "overdag" ? 8 : Number(b.slice(0, 2)));

/** Voor deze klussen hebben we tijd nodig om materiaal en planning te regelen. Een schouw kan eerder. */
const GROOT: Dienst[] = ["groepenkast", "laadpaal", "keuken", "renovatie"];
export const WERKDAGEN_VOORUIT = 2;
export const planVooruit = (dienst: Dienst, schouw: boolean) => !schouw && GROOT.includes(dienst);
/** Gepland werk kan nooit vandaag of morgen. Wie het eerder wil, belt. */
export const EERSTE_DAG = 2;
const werkdag = (d: Date) => d.getDay() % 6 !== 0 && !isFeestdag(d);
function werkdagenTot(datum: string, nu: Date): number {
  let n = 0;
  for (let i = 1; n < WERKDAGEN_VOORUIT && overDagen(i, nu) <= datum; i++)
    if (werkdag(vanIso(overDagen(i, nu)))) n++;
  return n;
}

/** De tijdvakken die op deze dag nog te kiezen zijn. Gepland werk doen we op werkdagen overdag. */
export function tijdblokken(
  dienst: Dienst,
  datum: string,
  nu = new Date(),
  schouw = false,
): Tijdblok[] {
  const vandaag = overDagen(0, nu);
  if (datum < vandaag) return [];
  const dag = vanIso(datum);
  const storing = dienst === "storing";
  if (!storing && (datum < overDagen(EERSTE_DAG, nu) || !werkdag(dag))) return [];
  if (planVooruit(dienst, schouw) && werkdagenTot(datum, nu) < WERKDAGEN_VOORUIT) return [];
  const uur = datum === vandaag ? amsterdamNow(nu).getHours() + 1 : -1;
  const over = (l: Tijdblok[]) => l.filter((b) => beginuur(b) > uur);
  const dagdeel = over(OVERDAG);
  return [
    ...dagdeel,
    ...(storing ? over(AVOND) : []),
    ...(dagdeel.length > 1 ? (["overdag"] as const) : []),
  ];
}

/** De dagen om uit te kiezen: na morgen, en alleen dagen waarop er echt iets kan. */
export function andereDagen(dienst: Dienst, nu = new Date(), schouw = false): string[] {
  return Array.from({ length: WEKEN * 7 }, (_, i) => overDagen(i + EERSTE_DAG, nu)).filter(
    (datum) => tijdblokken(dienst, datum, nu, schouw).length > 0,
  );
}

/** De eerste dagen waarop er iets kan. Bij een storing hoort vandaag daarbij. */
export function eersteDagen(
  dienst: Dienst,
  nu = new Date(),
  schouw = false,
  hoeveel = 3,
): string[] {
  const uit: string[] = [];
  for (let i = 0; i < WEKEN * 7 && uit.length < hoeveel; i++) {
    const datum = overDagen(i, nu);
    if (tijdblokken(dienst, datum, nu, schouw).length) uit.push(datum);
  }
  return uit;
}

/** Een vak in de kalender. Een dag die niet kan staat er wel, zodat de week klopt. */
export type Vak = { datum: string; kan: boolean };
export type Maand = { van: string; tot: string; weken: Vak[][] };
/**
 * Per maand één blad met hele weken. Zijn er deze maand nog maar een paar dagen over, dan staat
 * de volgende maand er meteen onder. Weken waarin niets kan vallen weg.
 */
export function maanden(dagen: readonly string[], weekend: boolean): Maand[] {
  const kan = new Set(dagen);
  const breed = weekend ? 7 : 5;
  const week = (datum: string): string[] => {
    const d = vanIso(datum);
    const ma = d.getDate() - ((d.getDay() + 6) % 7);
    return Array.from({ length: breed }, (_, i) =>
      isoDag(new Date(d.getFullYear(), d.getMonth(), ma + i)),
    );
  };
  const bladen: string[][] = [];
  for (const datum of dagen) {
    const blad = bladen.at(-1);
    if (blad && blad[0].slice(0, 7) === datum.slice(0, 7)) blad.push(datum);
    else bladen.push([datum]);
  }
  const rijen = (l: string[]) => new Set(l.map((d) => week(d)[0])).size;
  if (bladen.length > 1 && rijen(bladen[0]) < 3) bladen.splice(0, 2, [...bladen[0], ...bladen[1]]);
  return bladen.map((blad) => {
    const hier = new Set(blad.map((d) => d.slice(0, 7)));
    const weken = [...new Map(blad.map((d) => [week(d)[0], week(d)])).values()];
    return {
      van: blad[0],
      tot: blad[blad.length - 1],
      weken: weken.map((w) =>
        w.map((datum) => ({ datum, kan: kan.has(datum) && hier.has(datum.slice(0, 7)) })),
      ),
    };
  });
}

export const tariefOp = (datum: string, blok: Tijdblok) => {
  const d = vanIso(datum);
  d.setHours(beginuur(blok));
  return isKantoorklok(d) ? "emergencyFirstHour" : "offHoursFirstHour";
};
/** Bij een storing hangt het eerste uur af van het gekozen moment, niet van nu. */
export const opMoment = (u: Uitkomst, v: Voorkeur): Uitkomst =>
  v.soort === "datum" && u.prijs?.vorm === "eerste_uur"
    ? { ...u, prijs: prijs("eerste_uur", tariefOp(v.datum, v.blok)) }
    : u;

export const leesDag = (datum: string, taal: Taal): string =>
  new Intl.DateTimeFormat(taal === "nl" ? "nl-NL" : "en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(vanIso(datum));
export function leesBlok(b: Tijdblok, taal: Taal): string {
  if (b === "overdag")
    return taal === "nl" ? "Overdag, tijd maakt niet uit" : "Daytime, any time is fine";
  const [van, tot] = b.split("-");
  return taal === "nl" ? `Tussen ${van}:00 en ${tot}:00` : `Between ${van}:00 and ${tot}:00`;
}

/** Kort, voor in de knoppen onder een gekozen dag. */
export function leesUren(b: Tijdblok, taal: Taal): string {
  if (b === "overdag") return taal === "nl" ? "Tijd maakt niet uit" : "Any time is fine";
  const [van, tot] = b.split("-");
  return `${van}:00 - ${tot}:00`;
}

/* ---------- Een moment in eigen woorden ---------- */
const DAGEN = [
  /zondag|sunday/i,
  /maandag|monday/i,
  /dinsdag|tuesday/i,
  /woensdag|wednesday/i,
  /donderdag|thursday/i,
  /vrijdag|friday/i,
  /zaterdag|saturday/i,
];
const MAAND = "jan|feb|maart|march|apr|mei|may|jun|jul|aug|sep|okt|oct|nov|dec";
const MAANDEN = "jan feb maa|mar apr mei|may jun jul aug sep okt|oct nov dec".split(" ");

export function dagUit(q: string, nu = new Date()): string | null {
  if (/\bvandaag\b|\btoday\b|vanavond|vanmiddag|tonight/i.test(q)) return overDagen(0, nu);
  if (/\bovermorgen\b|day after tomorrow/i.test(q)) return overDagen(2, nu);
  const vast = new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(${MAAND})`, "i").exec(q);
  if (vast) {
    const m = MAANDEN.findIndex((x) => new RegExp(`^(${x})`, "i").test(vast[2]));
    const hier = amsterdamNow(nu);
    const d = new Date(hier.getFullYear(), m, Number(vast[1]));
    if (d.getMonth() !== m) return null;
    if (isoDag(d) < overDagen(0, nu)) d.setFullYear(d.getFullYear() + 1);
    return isoDag(d);
  }
  const dag = DAGEN.findIndex((r) => r.test(q));
  if (dag >= 0) return overDagen(((dag - amsterdamNow(nu).getDay() + 6) % 7) + 1, nu);
  if (/\bmorgen(ochtend|middag|avond)?\b|\btomorrow\b/i.test(q)) return overDagen(1, nu);
  return null;
}

export function blokUit(q: string, kan: readonly Tijdblok[]): Tijdblok | null {
  const m =
    /\b(\d{1,2})(?:[:.]\d{2})?\s*(uur|am\b|pm\b)/i.exec(q) ??
    /\b(?:om|rond|vanaf|at|around|from)\s+(\d{1,2})\b()/i.exec(q) ??
    /\b(\d{1,2}):\d{2}\b()/.exec(q);
  if (!m) return null;
  let uur = Number(m[1]);
  // "Om 3 uur" is bijna altijd 's middags.
  if (/pm/i.test(m[2]) ? uur < 12 : uur < 8 && !/am/i.test(m[2])) uur += 12;
  return kan.find((b) => b !== "overdag" && uur >= beginuur(b) && uur < beginuur(b) + 2) ?? null;
}
