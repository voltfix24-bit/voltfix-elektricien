import { T, type Tekst } from "@/lib/sparky/contract";
import type { Actie } from "@/lib/sparky/gesprek";
import type { SparkyPlek } from "@/lib/sparky/schakelaar";

const dienst = (d: Extract<Actie, { type: "dienst" }>["dienst"]): Actie[] => [
  { type: "dienst", dienst: d },
];
type Blok = { kop: Tekst; tekst: Tekst; knop: Tekst; start: Actie[]; kast?: boolean };
const SAMEN = T("Begin met samenstellen", "Start building");

/** Wat er op elke pagina staat. De chat begint meteen bij de vraag die bij de pagina past. */
export const BLOKKEN: Record<Exclude<SparkyPlek, "home">, Blok> = {
  groepenkast: {
    kop: T("Stel zelf je groepenkast samen", "Put your own fuse box together"),
    tekst: T(
      "Sparky, onze chatbot, laat zien welke kast bij je apparaten past. Liever snel? Stuur alleen een foto.",
      "Sparky, our chatbot, shows which box fits your appliances. In a hurry? Just send a photo.",
    ),
    knop: SAMEN,
    start: dienst("groepenkast"),
    kast: true,
  },
  samenstellen: {
    kop: T("Doe het meteen met Sparky", "Do it right away with Sparky"),
    tekst: T(
      "Onze chatbot loopt de stappen met je door en tekent je kast. Een elektricien controleert hem.",
      "Our chatbot walks you through the steps and draws your box. An electrician checks it.",
    ),
    knop: SAMEN,
    start: dienst("groepenkast"),
    kast: true,
  },
  perilex: {
    kop: T("Weet je niet welke aansluiting je hebt?", "Not sure which connection you have?"),
    tekst: T(
      "Sparky, onze chatbot, stelt een paar korte vragen. Een foto sturen kan ook.",
      "Sparky, our chatbot, asks a few short questions. You can also send a photo.",
    ),
    knop: T("Bekijk mijn situatie", "Check my situation"),
    start: dienst("perilex"),
  },
  storing: {
    kop: T("Geen gevaar? Zoek samen uit wat het is", "No danger? Find out what it is together"),
    tekst: T(
      "Sparky, onze chatbot, vraagt waar je geen stroom hebt en helpt je verder. Haast? Bel dan meteen.",
      "Sparky, our chatbot, asks where the power is out and helps you further. Urgent? Call right away.",
    ),
    knop: T("Start met Sparky", "Start with Sparky"),
    start: dienst("storing"),
  },
};

export const BOVEN = {
  plaats: T("Elektricien Amsterdam", "Electrician in Amsterdam"),
  kop: T("Wat is er aan de hand met je stroom?", "What's going on with your power?"),
  knop: T("Vraag het de chatbot", "Ask the chatbot"),
  wie: T("Sparky is de chatbot van VoltFix.", "Sparky is the VoltFix chatbot."),
  vragen: [
    T("Een deel van mijn huis heeft geen stroom", "Part of my home has no power"),
    T("Wat kost een groepenkast?", "How much is a fuse box?"),
  ],
  laten: T("Iets laten doen", "Get a job done"),
};
export const VERDER = T("Verder met je gesprek", "Continue your chat");
export const NIEUW = T("Nieuw gesprek", "New chat");
export const ZEKER = {
  vraag: T("Je vorige gesprek wissen?", "Clear your previous chat?"),
  ja: T("Ja, begin opnieuw", "Yes, start over"),
  nee: T("Nee", "No"),
};
export const OPNIEUW = T("Probeer opnieuw", "Try again");
export const BEL = T("Bel", "Call");
export const LAADT = T("Sparky komt eraan…", "Sparky is on the way…");
export const MISLUKT = T(
  "De chat laadt nu niet. Probeer het opnieuw of bel ons.",
  "The chat won't load right now. Try again or call us.",
);
