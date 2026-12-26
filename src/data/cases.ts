import type { Locale } from "@/lib/i18n";

/**
 * Echte klussen van VoltFix, zoals de eigenaar ze op het Google-bedrijfsprofiel
 * plaatste of zelf beschreef. Alleen feiten die daar staan: geen klantnamen,
 * adressen, wijken of bedragen toevoegen die niet zijn bevestigd.
 */
export type CaseId = "cv-ketel" | "laadpaal-3-fase" | "groepenkast-3-fase" | "kapperszaak" | "knipperend-licht" | "keuken" | "wasmachine";

type CaseText = { title: string; text: string; linkLabel: string };

export type PracticeCaseData = {
  id: CaseId;
  nlPath: string;
  enPath: string;
  nl: CaseText;
  en: CaseText;
  /** Eigen foto van de klus, 4:3, zonder gezichten, huisnummers of kentekens. */
  photo?: { src: string; srcSet: string; altNl: string; altEn: string };
};

/** Foto van de eigenaar, 25-12-2026: labels op het meetapparaat onleesbaar gemaakt. */
export const earthingPhoto = {
  src: "/images/work/aarding-amsterdam-zuid-1200.webp",
  srcSet: "/images/work/aarding-amsterdam-zuid-640.webp 640w, /images/work/aarding-amsterdam-zuid-1200.webp 1200w",
  altNl: "Nieuwe aarding in de grond geslagen naast de voordeur, met aarddraad en aardingsmeter, in Amsterdam-Zuid",
  altEn: "New earthing driven into the ground next to the front door, with earth wire and earth tester, in Amsterdam-Zuid",
};

/** Foto van de eigenaar, 25-12-2026: meter, papieren en registratienummer buiten beeld gesneden. */
const threePhasePhoto = {
  src: "/images/work/groepenkast-3-fase-amsterdam-west-1200.webp",
  srcSet:
    "/images/work/groepenkast-3-fase-amsterdam-west-640.webp 640w, /images/work/groepenkast-3-fase-amsterdam-west-1200.webp 1200w",
  altNl: "Nieuwe 3-fase groepenkast van ABB met drie aardlekschakelaars en een krachtgroep, in Amsterdam-West",
  altEn: "New ABB three-phase fuse box with three RCDs and a three-phase circuit, in Amsterdam-West",
};

export const practiceCases: PracticeCaseData[] = [
  {
    id: "cv-ketel",
    nlPath: "/aarding-amsterdam",
    enPath: "/en-gb/earthing-amsterdam",
    photo: earthingPhoto,
    nl: {
      title: "Een week zonder verwarming door slechte aarding",
      text: "Een klant in Amsterdam-Zuid zat al een week zonder verwarming en warm water. Twee andere bedrijven kregen het niet opgelost. De aarding bleek niet in orde, waardoor de cv-ketel op storing ging. Wij hebben nieuwe aarding geslagen en die doorgemeten. De printplaat van de ketel was toen al kapot; die is vervangen door een cv-installateur die we erbij haalden.",
      linkLabel: "Meer over aarding en cv-ketelstoringen",
    },
    en: {
      title: "A week without heating because of poor earthing",
      text: "A customer in Amsterdam-Zuid had been without heating and hot water for a week. Two other companies could not solve it. The earthing turned out to be faulty, which made the boiler lock out. We drove in new earthing and measured it. The boiler's circuit board had already failed by then; it was replaced by a heating engineer we brought in.",
      linkLabel: "More about earthing and boiler faults",
    },
  },
  {
    id: "laadpaal-3-fase",
    nlPath: "/3-fase-aansluiting-amsterdam",
    enPath: "/en-gb/ev-charger-installation-amsterdam",
    photo: threePhasePhoto,
    nl: {
      title: "Nieuwe 3-fase groepenkast voor een laadpaal",
      text: "In november 2026 plaatsten we bij een klant in Amsterdam-West een nieuwe 3-fase groepenkast, met een aparte krachtgroep voor een laadpaal. Die groep heeft een eigen aardlekautomaat. Het werk was in twee uur klaar en de klant zat ongeveer een uur zonder stroom. In de kast is ruimte over voor extra groepen later. We hielpen ook met de aanvraag bij Liander. Liander had de verzwaring hier binnen twee weken geregeld.",
      linkLabel: "Zo werkt een verzwaring naar 3-fase",
    },
    en: {
      title: "New three-phase fuse box for an EV charger",
      text: "In November 2026 we fitted a new three-phase fuse box for a customer in Amsterdam-West, with a separate three-phase circuit for an EV charger. That circuit has its own RCBO. The work was done in two hours and the customer was without power for about an hour. The fuse box has room for extra circuits later. We also helped with the application to grid operator Liander. Liander arranged the upgrade within two weeks in this case.",
      linkLabel: "More about installing an EV charger",
    },
  },
  {
    id: "groepenkast-3-fase",
    nlPath: "/3-fase-aansluiting-amsterdam",
    enPath: "/en-gb/three-phase-connection-amsterdam",
    nl: {
      title: "Nieuwe groepenkast, voorbereid op 3-fase",
      text: "Een klant wilde de aansluiting bij Liander laten verzwaren. We vervingen de oude groepenkast en bereidden de installatie meteen voor op een 3-fase aansluiting. Ook hielpen we met de aanvraag via mijnaansluiting.nl en leverden we de juiste foto's en gegevens aan.",
      linkLabel: "Meer over een 3-fase aansluiting",
    },
    en: {
      title: "New fuse box, ready for three-phase power",
      text: "A customer wanted Liander to upgrade the mains connection. We replaced the old fuse box and prepared the installation for a three-phase connection straight away. We also helped with the application through mijnaansluiting.nl and supplied the right photos and details.",
      linkLabel: "More about fuse box replacement",
    },
  },
  {
    id: "kapperszaak",
    nlPath: "/spoed-elektricien-amsterdam",
    enPath: "/en-gb/spoed-elektricien-amsterdam",
    nl: {
      title: "Kapperszaak zonder stroom",
      text: "Bij een kapperszaak viel de stroom uit. De oorzaak was een defecte installatieautomaat. We voorzagen de zaak eerst tijdelijk van stroom via een andere groep, zodat het werk door kon gaan. Daarna haalden we de juiste automaat op en plaatsten die.",
      linkLabel: "Meer over spoed en storingen",
    },
    en: {
      title: "Hair salon without power",
      text: "The power went out at a hair salon. The cause was a faulty circuit breaker. We first supplied the salon temporarily from another circuit, so work could continue. Then we picked up the right breaker and fitted it.",
      linkLabel: "More about emergencies",
    },
  },
  {
    id: "knipperend-licht",
    nlPath: "/stroomstoring-amsterdam",
    enPath: "/en-gb/stroomstoring-amsterdam",
    nl: {
      title: "Knipperend licht na een uitbreiding",
      text: "Een klant belde omdat het licht knipperde. In de meterkast vonden we schade op een plek waar de installatie eerder was uitgebreid. We waren er op tijd bij en hebben het hersteld. Bij een uitbreiding moeten alle onderdelen bij elkaar passen en goed vastzitten.",
      linkLabel: "Meer over stroomstoringen",
    },
    en: {
      title: "Flickering lights after an extension",
      text: "A customer called because the lights were flickering. In the fuse box we found damage where the installation had been extended earlier. We caught it in time and repaired it. When extending an installation, all parts must match and be properly tightened.",
      linkLabel: "More about power faults",
    },
  },
  {
    id: "keuken",
    nlPath: "/stroomstoring-amsterdam",
    enPath: "/en-gb/stroomstoring-amsterdam",
    nl: {
      title: "Geen stroom in de keuken",
      text: "In oktober 2026 had een klant geen stroom meer in de keuken. De voeding bleek via de woonkamer te lopen. Na het demonteren van een lamp vonden we daar een verbrande draad bij een verbinding. Na het herstel werkte alles in de keuken weer.",
      linkLabel: "Meer over stroomstoringen",
    },
    en: {
      title: "No power in the kitchen",
      text: "In October 2026 a customer had no power in the kitchen. The supply turned out to run through the living room. After taking down a lamp there, we found a burnt wire at a connection. Once repaired, everything in the kitchen worked again.",
      linkLabel: "More about power faults",
    },
  },
  {
    id: "wasmachine",
    nlPath: "/elektricien-amsterdam",
    enPath: "/en-gb/elektricien-amsterdam",
    nl: {
      title: "Verbrand stopcontact achter de wasmachine",
      text: "Een wasmachine was aangesloten met een verloopadapter. Het stopcontact raakte daardoor door brand beschadigd. Een wasmachine vraagt lang veel stroom en hoort rechtstreeks in een goed geaard stopcontact, zonder adapter of verlengsnoer.",
      linkLabel: "Een elektricien inhuren",
    },
    en: {
      title: "Burnt socket behind the washing machine",
      text: "A washing machine was connected through an adapter, which left the socket fire-damaged. A washing machine draws a lot of power for a long time and belongs directly in a properly earthed socket, without an adapter or extension lead.",
      linkLabel: "Hire an electrician",
    },
  },
];

export function getCase(id: CaseId, locale: Locale): CaseText {
  const found = practiceCases.find((c) => c.id === id);
  if (!found) throw new Error(`Onbekende klus: ${id}`);
  return found[locale];
}
