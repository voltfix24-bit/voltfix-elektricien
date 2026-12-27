import { prices } from "@/lib/pricing";
import { T, type Blok, type Tekst } from "./contract";

/** De tarieven achter de knop op het beginscherm. Alle bedragen komen uit de prijslijst. */
export const TARIEVEN: { zin: Tekst; tekst: Tekst; blok: Blok; pagina: string } = {
  zin: T("Tarieven", "Prices"),
  tekst: T(
    "Alle prijzen zijn met btw. Wat jouw klus kost, hoor je altijd vooraf.",
    "All prices include VAT. You always hear upfront what your job costs.",
  ),
  blok: {
    soort: "prijzen",
    kaal: true,
    regels: [
      {
        naam: T("Storing overdag, eerste uur", "Power problem by day, first hour"),
        euro: prices.emergencyFirstHour,
        vanaf: false,
      },
      {
        naam: T("Avond, nacht, weekend, eerste uur", "Evening, night, weekend, first hour"),
        euro: prices.offHoursFirstHour,
        vanaf: false,
      },
      {
        naam: T("Groepenkast vervangen", "New fuse box"),
        euro: prices.groepenkastFrom,
        vanaf: true,
      },
      {
        naam: T("Kookplaat aansluiten (Perilex)", "Connecting a hob (Perilex)"),
        euro: prices.perilexConnection,
        vanaf: false,
      },
      {
        naam: T("Laadpaal aansluiten", "Connecting an EV charger"),
        euro: prices.laadpaal1PhaseFrom,
        vanaf: true,
      },
      {
        naam: T("Schouw, eraf bij akkoord", "Survey, deducted if you go ahead"),
        euro: prices.groepenkastSurvey,
        vanaf: false,
      },
    ],
  },
  pagina: "/veelgestelde-vragen",
};
/** Iemand die alleen "tarieven" typt, wil deze lijst. */
export const vraagtTarieven = (q: string) =>
  /^\s*(jullie |de |your |the )?(tarief|tarieven|prijzen|prijslijst|prices|rates|price list)[\s?.!]*$/i.test(
    q,
  );
