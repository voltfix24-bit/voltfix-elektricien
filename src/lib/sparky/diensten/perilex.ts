import { derivePerilexBookingResult, type PerilexAnswers } from "@/lib/booking/perilex-routing";
import {
  perilexCatalog,
  perilexIncVatCents,
  type PerilexPriceRuleId,
} from "@/lib/booking/pricing-catalog";
import { T, type Antwoorden, type DienstDefinitie, type Prijs } from "../contract";
import { heeftFoto, keuze, naFoto, o, weetNiet } from "./delen";

function catalogusPrijs(id: PerilexPriceRuleId): Prijs {
  const centen = perilexIncVatCents(perilexCatalog.rules[id].amountExVatCents);
  return {
    vorm: "vast",
    regels: [{ sleutel: `perilex:${id}`, aantal: 1, centen }],
    totaalCenten: centen,
  };
}

/** Zelfde beslisregels als de bestaande aanvraag; hier alleen de vertaling van antwoorden. */
export function naarPerilexAntwoorden(a: Antwoorden): PerilexAnswers {
  const code = keuze(a, "situatie");
  const geschikt = keuze(a, "geschikt");
  return {
    intent: (code === "weet_niet" ? "unsure" : code) as PerilexAnswers["intent"],
    preparation: (geschikt === "weet_niet" ? "unsure" : geschikt) as PerilexAnswers["preparation"],
    urgency: (keuze(a, "wanneer_nodig") ?? "standard") as PerilexAnswers["urgency"],
    issueType: (keuze(a, "storing") === "weet_niet"
      ? "other"
      : keuze(a, "storing")) as PerilexAnswers["issueType"],
    reviewChoice: heeftFoto(a, "foto_aansluiting") ? "photo_review" : "site_survey",
  };
}
const aansluiten = (a: Antwoorden) => keuze(a, "situatie") === "connect_existing";
const kapot = (a: Antwoorden) => keuze(a, "situatie") === "fault_or_issue";

export const perilex: DienstDefinitie = {
  dienst: "perilex",
  versie: 1,
  naam: T("Inductie of fornuis aansluiten", "Connect a hob or cooker"),
  vragen: [
    {
      code: "situatie",
      soort: "keuze",
      titel: T("Wat wil je laten doen?", "What do you need?"),
      opties: [
        o("connect_existing", "Een apparaat aansluiten", "Connect an appliance"),
        o("new_installation", "Een nieuwe aansluiting maken", "Install a new connection"),
        o("kitchen_renovation", "Er komt een nieuwe keuken", "I'm getting a new kitchen"),
        o("fault_or_issue", "De aansluiting doet het niet goed", "The connection has a problem"),
        weetNiet,
      ],
    },
    {
      code: "geschikt",
      soort: "keuze",
      titel: T(
        "Zit er al een perilex-stopcontact dat werkt?",
        "Is there already a working Perilex outlet?",
      ),
      uitleg: T(
        "Dat is een groot rond stopcontact met vijf gaten, vaak achter het fornuis.",
        "That's a large round outlet with five holes, often behind the cooker.",
      ),
      opties: [o("yes", "Ja, en die werkt", "Yes, and it works"), o("no", "Nee", "No"), weetNiet],
      tonenAls: aansluiten,
    },
    {
      code: "storing",
      soort: "keuze",
      titel: T("Wat gaat er mis?", "What goes wrong?"),
      opties: [
        o(
          "circuit_trips_or_error",
          "De groep valt uit of er staat een foutcode",
          "It trips or shows an error",
        ),
        o(
          "connection_hot",
          "De stekker of aansluiting wordt heet",
          "The plug or connection gets hot",
          { gevaar: "hitte" },
        ),
        o(
          "burning_smell_or_sparks",
          "Ik ruik brandlucht of zie vonken",
          "I smell burning or see sparks",
          { gevaar: "brandlucht" },
        ),
        o("other", "Iets anders", "Something else"),
        weetNiet,
      ],
      tonenAls: kapot,
    },
    {
      code: "apparaat",
      soort: "tekst",
      titel: T("Welk apparaat is het?", "Which appliance is it?"),
      uitleg: T(
        "Merk en type staan op het typeplaatje, vaak aan de onderkant.",
        "Brand and model are on the label, often underneath.",
      ),
      invoer: T("Bijv. Bosch PXE651", "E.g. Bosch PXE651"),
      voorbeeld: "typeplaatje",
    },
    {
      code: "foto_aansluiting",
      soort: "foto",
      titel: T("Maak twee foto's", "Take two photos"),
      kort: T("Foto's aansluiting", "Connection photos"),
      uitleg: T(
        "Eén van het stopcontact en één van de groepenkast. Schroef niets los.",
        "One of the outlet and one of the fuse box. Don't unscrew anything.",
      ),
      fotos: ["existing_outlet", "consumer_unit"],
      voorbeeld: "meterkast",
    },
    {
      code: "wanneer_nodig",
      soort: "keuze",
      titel: T("Heeft het haast?", "Is it urgent?"),
      opties: [
        o("standard", "Nee, gewoon plannen", "No, just schedule it"),
        o("priority_24h", "Ja, graag met voorrang", "Yes, with priority"),
      ],
      uitleg: T(
        "Voorrang kost niets extra. Het kan alleen als er plek is.",
        "Priority costs nothing extra. It depends on availability.",
      ),
      tonenAls: (a) => aansluiten(a) && keuze(a, "geschikt") === "yes",
    },
  ],
  uitkomst: (a) => {
    const r = derivePerilexBookingResult(naarPerilexAntwoorden(a));
    const schouw = r.route === "site_survey";
    const vast = r.priceRuleId && !schouw ? catalogusPrijs(r.priceRuleId) : null;
    return {
      route: vast ? "vaste_prijs" : schouw ? "schouw" : "fotobeoordeling",
      titel: vast
        ? T("Zal ik dit aanvragen?", "Shall I request this?")
        : schouw
          ? naFoto.schouw
          : naFoto.foto,
      prijs: vast,
      schouwprijs: schouw ? catalogusPrijs("site_survey") : null,
      letOp: vast
        ? [
            T("Vaste prijs, geldig in heel 2027.", "Fixed price throughout 2027."),
            T(
              "Met voorrijden en btw. De stekker en aansluitkabel zitten er niet bij.",
              "Call-out and VAT included. Plug and connection cable not included.",
            ),
            ...(r.subjectToAvailability
              ? [
                  T(
                    "Voorrang onder voorbehoud: kantoor laat weten of het lukt.",
                    "Priority isn't guaranteed: the office will let you know.",
                  ),
                ]
              : []),
          ]
        : schouw
          ? [
              T(
                "Voert VoltFix het werk uit, dan trekken we de schouw er helemaal af.",
                "If VoltFix does the work, we deduct the full cost of the visit.",
              ),
            ]
          : [
              T(
                "Kijken naar je foto kost niets. Daarna hoor je wat er nodig is en wat het kost.",
                "Checking your photo is free. Then you hear what's needed and what it costs.",
              ),
            ],
    };
  },
};
