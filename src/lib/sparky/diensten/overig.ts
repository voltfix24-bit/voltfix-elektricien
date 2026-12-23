import { kamers, T, type DienstDefinitie } from "../contract";
import { prijs } from "../tarief";
import { heeftFoto, keuze, naFoto, o, vraagFasen, vraagMeterkast, weetNiet } from "./delen";

const schouwVooraf = T(
  "Wat de schouw kost, hoor je voordat we komen.",
  "You hear what the visit costs before we come.",
);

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
      schouwprijs: null,
      letOp: [
        T(
          "Met een eigen groep en btw. De laadpaal zelf zit er niet bij.",
          "Own circuit and VAT included. The charger itself is not.",
        ),
        ...(vve
          ? [
              T(
                "Vraag je VvE eerst om toestemming.",
                "Ask your owners' association for permission first.",
              ),
              schouwVooraf,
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
      schouwprijs: null,
      letOp: compleet
        ? [
            T(
              "Je tekening en foto zijn genoeg. We hoeven niet eerst langs te komen.",
              "Your drawing and photo are enough. No visit needed first.",
            ),
          ]
        : [
            T(
              "Zonder tekening en foto meten we het liever zelf op.",
              "Without a drawing and photo we'd rather measure it ourselves.",
            ),
            schouwVooraf,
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
    schouwprijs: null,
    letOp: [
      T("Daarna krijg je een offerte per onderdeel.", "Then you get an itemised quote."),
      schouwVooraf,
    ],
  }),
};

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
    },
  ],
  uitkomst: (a) => {
    const w = a["wat"]?.soort === "aantal" ? a["wat"].aantallen : {};
    const groep = (w["eigen_groep"] ?? 0) > 0;
    return {
      route: "fotobeoordeling",
      titel: heeftFoto(a, "foto_plek")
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

export const keuring: DienstDefinitie = {
  dienst: "keuring",
  versie: 1,
  naam: T("Keuring", "Safety inspection"),
  vragen: [
    {
      code: "waarvoor",
      soort: "keuze",
      titel: T("Waarvoor is de keuring?", "What is the inspection for?"),
      opties: [
        o("koop", "Ik koop of verkoop een woning", "Buying or selling a home"),
        o("verhuur", "Voor verhuur", "Renting out"),
        o("verzekering", "Voor de verzekering", "Insurance"),
        o("zekerheid", "Ik wil weten of het veilig is", "I want to know it's safe"),
        weetNiet,
      ],
    },
    {
      code: "rapport",
      soort: "keuze",
      titel: T("Vraagt iemand om een bepaald rapport?", "Has anyone asked for a specific report?"),
      opties: [
        o("ja", "Ja", "Yes", { invul: T("Welk rapport?", "Which report?") }),
        o("nee", "Nee", "No"),
        weetNiet,
      ],
    },
    {
      code: "soort",
      soort: "keuze",
      titel: T("Is het de eerste keer?", "Is this the first inspection?"),
      opties: [
        o("eerste", "Ja, de eerste keuring", "Yes, the first one"),
        o("herkeuring", "Nee, een herkeuring", "No, a re-inspection"),
        weetNiet,
      ],
    },
    {
      code: "woning_groepen",
      soort: "keuze",
      titel: T("Wat voor woning is het?", "What kind of home is it?"),
      uitleg: T("Meer groepen betekent meer meten.", "More circuits means more testing."),
      opties: [
        o("appartement", "Appartement", "Apartment", {
          invul: T("Aantal groepen, ongeveer", "Number of circuits, roughly"),
        }),
        o("huis", "Huis", "House", {
          invul: T("Aantal groepen, ongeveer", "Number of circuits, roughly"),
        }),
        weetNiet,
      ],
    },
    vraagMeterkast,
  ],
  uitkomst: (a) => ({
    route: "monteur",
    titel: T("Zal ik de keuring aanvragen?", "Shall I request the inspection?"),
    prijs: prijs(
      "vanaf",
      keuze(a, "soort") === "herkeuring" ? "keuringHerkeuringFrom" : "keuringWoningFrom",
    ),
    schouwprijs: null,
    letOp: [
      T(
        "Met btw. De monteur bevestigt de prijs vooraf.",
        "VAT included. The electrician confirms the price upfront.",
      ),
    ],
  }),
};
