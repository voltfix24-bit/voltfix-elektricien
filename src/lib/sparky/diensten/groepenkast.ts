import { groupOptions } from "@/lib/groepenkast";
import { T, type DienstDefinitie, type Prijs } from "../contract";
import { prices } from "@/lib/pricing";
import { bedrag, prijs } from "../tarief";
import { keuze, meer, naFoto, o, verrekend, vraagFasen, vraagMeterkast, weetNiet } from "./delen";

const optieprijs = (id: (typeof groupOptions)[number]["id"]) =>
  groupOptions.find((x) => x.id === id)!.price;

export const groepenkast: DienstDefinitie = {
  dienst: "groepenkast",
  versie: 1,
  naam: T("Nieuwe groepenkast", "New fuse box"),
  vragen: [
    {
      code: "reden",
      soort: "keuze",
      titel: T("Waarom wil je een andere kast?", "Why do you want a new box?"),
      opties: [
        o("stoppenkast", "Ik heb nog een oude stoppenkast", "I still have old fuses"),
        o("te_weinig", "Te weinig groepen", "Too few circuits"),
        o("storingen", "Er valt vaak iets uit", "It keeps tripping"),
        o("verbouwing", "We gaan verbouwen", "We're renovating"),
        o("keuring", "Voor een keuring of verzekering", "For an inspection or insurance"),
        weetNiet,
      ],
    },
    {
      code: "wensen",
      soort: "meer",
      titel: T("Wat moet erop kunnen?", "What should it power?"),
      uitleg: T(
        "Ook wat er later pas komt. Dan hoeft de kast niet twee keer open.",
        "Include future plans, so we only do this once.",
      ),
      opties: [
        o("koken", "Inductie of elektrisch koken", "Induction or electric cooking"),
        o("zon", "Zonnepanelen", "Solar panels"),
        o("laadpaal", "Laadpaal", "EV charger"),
        o("warmtepomp", "Warmtepomp", "Heat pump"),
        o("niets", "Niets extra", "Nothing extra", { alleen: true }),
        weetNiet,
      ],
    },
    {
      code: "groepen",
      soort: "keuze",
      titel: T("Hoeveel groepen heb je nu?", "How many circuits do you have now?"),
      uitleg: T("Tel de smalle schakelaars of stoppen.", "Count the narrow switches or fuses."),
      opties: [
        o("tot_8", "1 tot 8", "1 to 8"),
        o("9_12", "9 tot 12", "9 to 12"),
        o("meer_12", "Meer dan 12", "More than 12"),
        weetNiet,
      ],
    },
    vraagFasen,
    vraagMeterkast,
  ],
  uitkomst: (a) => {
    const wensen = meer(a, "wensen");
    const zwaar = wensen.includes("laadpaal") || wensen.includes("warmtepomp");
    const groepen = keuze(a, "groepen");
    const pakket =
      keuze(a, "fasen") !== "drie"
        ? "groepenkast1Phase"
        : zwaar || groepen === "9_12" || groepen === "meer_12"
          ? "groepenkast3PhaseExtended"
          : "groepenkast3Phase";
    const extra = [
      ...(wensen.includes("koken") ? (["groepenkastInduction"] as const) : []),
      ...(wensen.includes("zon") ? (["groepenkastSolar"] as const) : []),
    ];
    const onzeker =
      zwaar ||
      wensen.includes("weet_niet") ||
      keuze(a, "fasen") === "weet_niet" ||
      groepen === "weet_niet" ||
      groepen === "meer_12" ||
      (keuze(a, "fasen") === "een" && groepen === "9_12");
    const p: Prijs = prijs(onzeker ? "vanaf" : "richtprijs", pakket, ...extra);
    const geenFoto = a["foto_meterkast"]?.soort === "foto" && a["foto_meterkast"].overgeslagen;
    return {
      route: geenFoto ? "schouw" : "offerte_op_afstand",
      titel: geenFoto ? naFoto.schouw : naFoto.offerte,
      prijs: p,
      schouwprijs: geenFoto ? prijs("vast", "groepenkastSurvey") : null,
      letOp: [
        T(
          "Met materiaal, montage, testen en btw. De vaste prijs hoor je vóór we beginnen.",
          "Materials, fitting, testing and VAT included. You get the fixed price before we start.",
        ),
        ...(keuze(a, "fasen") !== "drie" && onzeker
          ? [
              T(
                `Met 3 fasen begint het bij ${bedrag(prices.groepenkast3Phase * 100, "nl")}, met 10 tot 12 groepen bij ${bedrag(prices.groepenkast3PhaseExtended * 100, "nl")}.`,
                `With 3 phases it starts at ${bedrag(prices.groepenkast3Phase * 100, "en")}, or ${bedrag(prices.groepenkast3PhaseExtended * 100, "en")} with 10 to 12 circuits.`,
              ),
            ]
          : []),
        ...(zwaar
          ? [
              T(
                "Wat de laadpaal of warmtepomp erbij kost, bekijken we apart.",
                "We'll look at the cost of the charger or heat pump separately.",
              ),
            ]
          : []),
        ...(geenFoto ? [verrekend] : []),
      ],
    };
  },
  extras: {
    titel: T("Handig erbij", "Useful extras"),
    opties: [
      o("rcbo", "Elke groep apart beveiligd", "Each circuit protected separately", {
        prijs: optieprijs("rcbo"),
      }),
      o("surge", "Bescherming tegen overspanning", "Surge protection", {
        prijs: optieprijs("surge"),
      }),
      o("bell", "Voeding voor de deurbel", "Doorbell transformer", { prijs: optieprijs("bell") }),
      o("socket", "Stopcontact in de kast", "Outlet inside the box", {
        prijs: optieprijs("socket"),
      }),
    ],
  },
};
