import { T, type Antwoorden, type Optie, type Tekst, type Vraag } from "../contract";

export const o = (code: string, nl: string, en: string, extra: Partial<Optie> = {}): Optie => ({
  code,
  naam: T(nl, en),
  ...extra,
});
export const weetNiet = o("weet_niet", "Weet ik niet", "I don't know", { alleen: true });

export const keuze = (a: Antwoorden, code: string): string | null => {
  const x = a[code];
  return x?.soort === "keuze" ? x.code : null;
};
export const meer = (a: Antwoorden, code: string): string[] => {
  const x = a[code];
  return x?.soort === "meer" ? x.codes : [];
};
export const heeftFoto = (a: Antwoorden, code: string): boolean => {
  const x = a[code];
  return x?.soort === "foto" && !x.overgeslagen;
};

/** Gedeelde vragen: dezelfde code betekent bij elke dienst hetzelfde. */
export const vraagFasen: Vraag = {
  code: "fasen",
  soort: "keuze",
  titel: T("Heb je 1 of 3 fasen?", "Do you have 1 or 3 phases?"),
  uitleg: T(
    "Kijk naar de brede schakelaar. Raak niets aan.",
    "Look at the wide switch. Don't touch anything.",
  ),
  opties: [
    o("een", "1 fase", "1 phase", { tekening: "een_fase" }),
    o("drie", "3 fasen", "3 phases", { tekening: "drie_fasen" }),
    o("weet_niet", "Weet ik niet, kijk op mijn foto", "Not sure, check my photo", { alleen: true }),
  ],
};
export const vraagMeterkast: Vraag = {
  code: "foto_meterkast",
  soort: "foto",
  titel: T("Maak een foto van je meterkast", "Take a photo of your fuse box"),
  uitleg: T(
    "Deur open, één van dichtbij en één van een stapje terug. Schroef niets los.",
    "Door open, one close up and one from a step back. Don't unscrew anything.",
  ),
  kort: T("Foto meterkast", "Fuse box photo"),
  fotos: ["consumer_unit"],
  voorbeeld: "meterkast",
};
export const naFoto = {
  offerte: T("Je krijgt een offerte op maat", "You get a tailored quote"),
  schouw: T("Hier komen we eerst voor kijken", "We'll come and take a look first"),
  foto: T("We kijken eerst naar je foto", "We'll look at your photo first"),
} satisfies Record<string, Tekst>;
export const verrekend = T(
  "Ga je akkoord met de offerte, dan trekken we de schouw er helemaal af.",
  "Accept the quote and we deduct the full cost of the visit.",
);
