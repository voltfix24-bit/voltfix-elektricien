import { kamers, T, type Antwoorden, type DienstDefinitie } from "../contract";
import { prices } from "@/lib/pricing";
import { bedrag, prijs } from "../tarief";
import {
  heeftFoto,
  keuze,
  naFoto,
  o,
  vraagFasen,
  vraagMeterkast,
  weetNiet,
  verrekend,
} from "./delen";

export const laadpaal: DienstDefinitie = {
  dienst: "laadpaal",
  versie: 1,
  naam: T("Laadpaal", "EV charger"),
  vragen: [
    {
      code: "plek",
      soort: "keuze",
      titel: T("Waar moet hij komen?", "Where should it go?"),
      opties: [
        o("oprit", "Op mijn oprit", "On my driveway"),
        o("garage", "In mijn garage", "In my garage"),
        o("gevel", "Aan de gevel", "On the outside wall"),
        o("vve", "Parkeerplek van een VvE", "Shared building parking"),
        weetNiet,
      ],
    },
    {
      code: "gekozen",
      soort: "keuze",
      titel: T("Heb je al een laadpaal gekozen?", "Have you picked a charger yet?"),
      opties: [
        o("ja", "Ja", "Yes", { invul: T("Merk en type", "Brand and model") }),
        o("nee", "Nee, help me kiezen", "No, help me choose"),
        weetNiet,
      ],
    },
    {
      code: "afstand",
      soort: "keuze",
      titel: T("Hoe loopt de kabel van de meterkast?", "How does the cable run from the fuse box?"),
      uitleg: T("De afstand bepaalt vooral de prijs.", "Distance mostly decides the price."),
      opties: [
        o("naast", "Ernaast, een paar meter", "Right next to it"),
        o("binnen", "Verder weg, binnendoor", "Further, indoors"),
        o("kruipruimte", "Door de kruipruimte", "Through the crawl space"),
        o("tuin", "Door de tuin", "Through the garden"),
        weetNiet,
      ],
    },
    vraagFasen,
    vraagMeterkast,
  ],
  uitkomst: (a) => {
    const vve = keuze(a, "plek") === "vve";
    return {
      route: vve ? "schouw" : "offerte_op_afstand",
      titel: vve ? naFoto.schouw : naFoto.offerte,
      prijs: prijs(
        "vanaf",
        keuze(a, "fasen") === "drie" ? "laadpaal3PhaseFrom" : "laadpaal1PhaseFrom",
      ),
      schouwprijs: vve ? prijs("vast", "groepenkastSurvey") : null,
      letOp: [
        T(
          "Met btw, als er een vrije groep in je groepenkast zit. De laadpaal zelf zit er niet bij.",
          "VAT included, if your fuse box has a free circuit. The charger itself is not included.",
        ),
        T(
          `Is er geen vrije groep? Dan komt er vanaf ${bedrag(prices.laadpaalExtraGroupFrom * 100, "nl")} bij. Dat kijken we vooraf na.`,
          `No free circuit? Then add from ${bedrag(prices.laadpaalExtraGroupFrom * 100, "en")}. We check this beforehand.`,
        ),
        ...(keuze(a, "fasen") === "weet_niet"
          ? [
              T(
                `Heb je 3 fasen, dan begint het bij ${bedrag(prices.laadpaal3PhaseFrom * 100, "nl")}.`,
                `With 3 phases it starts at ${bedrag(prices.laadpaal3PhaseFrom * 100, "en")}.`,
              ),
            ]
          : []),
        ...(vve
          ? [
              T(
                "Vraag je VvE eerst om toestemming.",
                "Ask your owners' association for permission first.",
              ),
              verrekend,
            ]
          : []),
      ],
    };
  },
  extras: {
    titel: T("Heb je dit ook, of komt het nog?", "Do you have these, or plan to?"),
    opties: [o("zon", "Zonnepanelen", "Solar panels"), o("warmtepomp", "Warmtepomp", "Heat pump")],
  },
};

export const keuken: DienstDefinitie = {
  dienst: "keuken",
  versie: 1,
  naam: T("Nieuwe keuken", "New kitchen"),
  vragen: [
    {
      code: "apparaten",
      soort: "huis",
      titel: T("Wat komt er in je keuken?", "What's going in your kitchen?"),
      huis: { kamers: ["keuken"], apparaten: true, stand: "wens" },
    },
    {
      code: "tekening",
      soort: "foto",
      titel: T("Heb je de installatietekening?", "Do you have the installation drawing?"),
      kort: T("Tekening", "Drawing"),
      uitleg: T(
        "Die krijg je van de keukenzaak. Een PDF of foto is goed.",
        "Your kitchen supplier provides it. A PDF or photo is fine.",
      ),
      fotos: ["kitchen_plan"],
      voorbeeld: "tekening",
    },
    {
      code: "planning",
      soort: "keuze",
      titel: T("Hoe ver ben je?", "How far along are you?"),
      uitleg: T(
        "De elektra moet klaar zijn vóór de keuken komt.",
        "The electrics must be done before the kitchen arrives.",
      ),
      opties: [
        o("leeg", "De oude keuken is eruit", "The old kitchen is out"),
        o("maand", "Plaatsing binnen een maand", "Fitting within a month"),
        o("later", "Plaatsing later", "Fitting later"),
        o("geen_datum", "Nog geen datum", "No date yet"),
        weetNiet,
      ],
    },
    {
      code: "leidingen",
      soort: "keuze",
      titel: T("Blijft alles op dezelfde plek?", "Does everything stay in the same place?"),
      opties: [
        o("zelfde", "Ja, ongeveer", "Yes, roughly"),
        o("anders", "Nee, de indeling verandert", "No, the layout changes"),
        weetNiet,
      ],
    },
    vraagMeterkast,
  ],
  uitkomst: (a) => {
    const compleet = heeftFoto(a, "tekening") && heeftFoto(a, "foto_meterkast");
    return {
      route: compleet ? "offerte_op_afstand" : "schouw",
      titel: compleet ? naFoto.offerte : naFoto.schouw,
      prijs: null,
      schouwprijs: compleet ? null : prijs("vast", "groepenkastSurvey"),
      letOp: compleet
        ? [
            T(
              "Je tekening en foto zijn genoeg. We hoeven niet eerst langs te komen.",
              "Your drawing and photo are enough. No visit needed first.",
            ),
          ]
        : [
            !heeftFoto(a, "tekening")
              ? T(
                  "Zonder installatietekening meten we het liever zelf op.",
                  "Without the installation drawing we'd rather measure it ourselves.",
                )
              : T(
                  "Je tekening hebben we. Zonder foto van de meterkast kijken we daar liever zelf naar.",
                  "We have your drawing. Without a photo of the fuse box we'd rather check it ourselves.",
                ),
            verrekend,
          ],
    };
  },
};

export const renovatie: DienstDefinitie = {
  dienst: "renovatie",
  versie: 1,
  naam: T("Verbouwing of renovatie", "Renovation"),
  vragen: [
    {
      code: "vertrekken",
      soort: "huis",
      titel: T("Welke vertrekken pak je aan?", "Which rooms are you doing?"),
      huis: {
        kamers: kamers.filter((k) => k !== "meterkast"),
        apparaten: false,
        stand: "wens",
        alles: T("Hele woning", "Whole home"),
      },
    },
    {
      code: "woning",
      soort: "keuze",
      titel: T("Wat voor woning is het?", "What kind of home is it?"),
      uitleg: T(
        "In oude huizen is de bedrading vaak aan vervanging toe.",
        "Wiring in older homes often needs replacing.",
      ),
      opties: [
        o("appartement", "Appartement", "Apartment", {
          invul: T("Bouwjaar, ongeveer", "Year built, roughly"),
        }),
        o("huis", "Huis", "House", { invul: T("Bouwjaar, ongeveer", "Year built, roughly") }),
        weetNiet,
      ],
    },
    {
      code: "werk",
      soort: "meer",
      titel: T("Wat hoort erbij?", "What's included?"),
      opties: [
        o("bedrading", "Nieuwe bedrading", "New wiring"),
        o("groepenkast", "Groepenkast", "Fuse box"),
        o("stopcontacten", "Stopcontacten", "Outlets"),
        o("verlichting", "Verlichting", "Lighting"),
        o("badkamer", "Badkamer", "Bathroom"),
        o("keuken", "Keuken", "Kitchen"),
        weetNiet,
      ],
    },
    {
      code: "fase",
      soort: "keuze",
      titel: T("In welke fase zit je?", "What stage are you at?"),
      uitleg: T(
        "Met open muren gaat het werk sneller.",
        "Work goes faster while the walls are open.",
      ),
      opties: [
        o("plannen", "We maken plannen", "Making plans"),
        o("sloop", "De sloop is bezig", "Demolition under way"),
        o("muren_open", "De muren zijn open", "The walls are open"),
        weetNiet,
      ],
    },
    {
      code: "tekening",
      soort: "foto",
      titel: T("Heb je een tekening of foto's?", "Do you have a drawing or photos?"),
      kort: T("Tekening", "Drawing"),
      uitleg: T("Een schets op papier is ook goed.", "A sketch on paper is fine too."),
      fotos: ["other"],
      voorbeeld: "tekening",
    },
  ],
  uitkomst: () => ({
    route: "schouw",
    titel: naFoto.schouw,
    prijs: null,
    schouwprijs: prijs("vast", "groepenkastSurvey"),
    letOp: [
      T("Daarna krijg je een offerte per onderdeel.", "Then you get an itemised quote."),
      verrekend,
    ],
  }),
};

/** Vroeg de klant minstens één van deze dingen? */
const wil = (a: Antwoorden, ...codes: string[]) => {
  const w = a["wat"];
  return w?.soort === "aantal" && codes.some((c) => (w.aantallen[c] ?? 0) > 0);
};
const alleenGroep = (a: Antwoorden) =>
  wil(a, "eigen_groep") && !wil(a, "stopcontact", "buitenstopcontact", "lamp", "spot", "dimmer");

export const stopcontactVerlichting: DienstDefinitie = {
  dienst: "stopcontact_verlichting",
  versie: 1,
  naam: T("Stopcontacten en verlichting", "Outlets and lighting"),
  vragen: [
    {
      code: "wat",
      soort: "aantal",
      titel: T("Wat wil je erbij, en hoeveel?", "What do you need, and how many?"),
      opties: [
        o("stopcontact", "Stopcontact", "Outlet"),
        o("buitenstopcontact", "Buitenstopcontact", "Outdoor outlet"),
        o("lamp", "Lamp ophangen", "Hang a light"),
        o("spot", "Inbouwspot", "Recessed spot"),
        o("dimmer", "Dimmer of schakelaar", "Dimmer or switch"),
        o("eigen_groep", "Eigen groep voor een apparaat", "Own circuit for an appliance"),
      ],
    },
    {
      code: "vertrek",
      soort: "huis",
      titel: T("In welk vertrek?", "In which room?"),
      huis: { kamers: kamers.filter((k) => k !== "meterkast"), apparaten: false, stand: "wens" },
    },
    {
      code: "stroom",
      soort: "keuze",
      titel: T("Is er stroom in de buurt?", "Is there power nearby?"),
      uitleg: T(
        "Zoals een stopcontact of lichtpunt binnen twee meter.",
        "Such as an outlet or light within two metres.",
      ),
      opties: [o("ja", "Ja", "Yes"), o("nee", "Nee", "No"), weetNiet],
      tonenAls: (a) => wil(a, "stopcontact", "buitenstopcontact", "spot"),
    },
    {
      code: "afwerking",
      soort: "keuze",
      titel: T("Hoe wil je de kabel?", "How should the cable run?"),
      opties: [
        o("opbouw", "In een goot op de muur", "In a duct on the wall"),
        o("weggewerkt", "Weggewerkt in de muur", "Hidden in the wall"),
        weetNiet,
      ],
      // Een lamp ophangen of een dimmer wisselen kan op de kabel die er al ligt.
      tonenAls: (a) => wil(a, "stopcontact", "buitenstopcontact", "eigen_groep"),
    },
    {
      code: "foto_plek",
      soort: "foto",
      titel: T("Maak een foto van de plek", "Take a photo of the spot"),
      kort: T("Foto van de plek", "Photo of the spot"),
      uitleg: T(
        "Met een stuk muur en vloer erop, dan zien we de afstand.",
        "Include some wall and floor so we can judge distance.",
      ),
      fotos: ["installation_location"],
      tonenAls: (a) => !alleenGroep(a),
    },
    { ...vraagMeterkast, tonenAls: alleenGroep },
  ],
  uitkomst: (a) => {
    const groep = wil(a, "eigen_groep");
    return {
      route: "fotobeoordeling",
      titel:
        heeftFoto(a, "foto_plek") || heeftFoto(a, "foto_meterkast")
          ? naFoto.foto
          : T("Zal ik dit aanvragen?", "Shall I request this?"),
      prijs: groep ? prijs("vanaf", "groepenkastExtraGroupFrom") : prijs("per_uur", "hourly"),
      schouwprijs: null,
      letOp: [
        groep
          ? T(
              "Dit is per eigen groep. De rest rekenen we per uur.",
              "This is per circuit. The rest is charged per hour.",
            )
          : T(
              "In kantooruren, met btw. Materiaal komt er los bij.",
              "During office hours, VAT included. Materials are extra.",
            ),
        T(
          "Je hoort vooraf hoeveel uur het ongeveer kost.",
          "You hear roughly how many hours beforehand.",
        ),
      ],
    };
  },
};
