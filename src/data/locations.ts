// Hyperlocal landing page data source.
// Voeg een nieuwe wijk of regio toe door één entry hieronder te plaatsen
// en een dun routebestand aan te maken dat `LocationPage` rendert.

import { arrivalByPhoneSentenceNl, business } from "@/lib/business";
import { eurNl, prices } from "@/lib/pricing";
import type { CaseId } from "@/data/cases";
import { locationsEn } from "@/data/locations-en";

export type LocationFaq = { q: string; a: string };

export type Location = {
  /** URL-pad, bv. "/elektricien-amsterdam-zuid" */
  path: string;
  /** Locatienaam zoals gebruikt in H1: bv. "Amsterdam Zuid", "Amstelveen" */
  name: string;
  /** Regio label voor breadcrumbs / cross-links */
  region: "Amsterdam" | "Regio Amsterdam";
  /** Meta title (max ~60 chars) */
  metaTitle: string;
  /** Meta description (max ~155 chars) */
  metaDescription: string;
  /** OG description (korter) */
  ogDescription: string;
  /** Eyebrow boven H1 */
  eyebrow: string;
  /** Intro paragraaf onder H1 */
  intro: string;
  /** WhatsApp default bericht voor deze locatie */
  whatsappMessage: string;
  /** Body content — kopjes + paragrafen, gebruikt in <Prose> */
  sections: Array<
    | { type: "p"; text: string }
    | { type: "h2"; text: string }
    | { type: "h3"; text: string }
    | { type: "ul"; items: string[] }
  >;
  /** FAQ, ook geëmitteerd als FAQPage schema */
  faqs: LocationFaq[];
  /** Buurt/wijk namen voor interne linking */
  neighborhoods?: string[];
  /** Postcodes die onder deze locatie vallen — helpt lokale relevantie */
  postcodes?: string[];
  /** Afwijkende H1; standaard "Elektricien {naam}" of "Electrician {name}". */
  h1?: string;
  /** Echte klus uit src/data/cases.ts die in dit gebied is gedaan. */
  caseId?: CaseId;
  /** Gidsen die bij de woningen in dit gebied passen. */
  guides?: LocationGuide[];
};

export type LocationGuide = "oude-groepenkast" | "verzwaren";

const sharedFaqs = (name: string): LocationFaq[] => [
  {
    q: `Hoe snel is er een spoed elektricien in ${name}?`,
    a: `${arrivalByPhoneSentenceNl}, ook voor ${name}. Bel ${business.phoneDisplay}.`,
  },
  {
    q: `Wat kost een elektricien in ${name}?`,
    a: `Gepland werk kost ${eurNl(prices.hourly)} per uur. Een storing op werkdagen tussen 08:00 en 18:00 kost ${eurNl(prices.emergencyFirstHour)} voor het eerste uur; in de avond, nacht, het weekend en op feestdagen ${eurNl(prices.offHoursFirstHour)}. Daarna rekenen we per 15 minuten. Alle bedragen zijn incl. btw en we rekenen geen voorrijkosten in ${name}.`,
  },
  {
    q: "Zijn jullie gecertificeerd en geven jullie garantie?",
    a: `Onze monteurs werken volgens de NEN 1010-norm en we geven 12 maanden garantie op uitgevoerd werk en 2 jaar garantie op geplaatste materialen. VoltFix is KvK-geregistreerd (${business.kvk}) en volledig verzekerd.`,
  },
  {
    q: `Kan ik ook een offerte online aanvragen voor ${name}?`,
    a: `Ja. Via onze offerte-pagina kunt u foto's van uw meterkast of situatie uploaden. Reactie binnen ${business.replyMinutes} minuten; daarna bespreken we de prijs voor uw klus in ${name}.`,
  },
];

const baseLocations: Location[] = [
  {
    path: "/elektricien-amsterdam-zuid",
    name: "Amsterdam Zuid",
    region: "Amsterdam",
    metaTitle: "Elektricien Amsterdam Zuid | Jaren '30 woningen & Zuidas | VoltFix",
    metaDescription:
      "Elektricien Amsterdam Zuid: 24/7 spoed, groepenkast en perilex in Apollobuurt, Rivierenbuurt en Zuidas. Vaste prijs vooraf.",
    ogDescription: "Lokale elektricien in Amsterdam Zuid — Apollobuurt, Rivierenbuurt en Zuidas. Vaste prijs vooraf.",
    eyebrow: "Lokale elektricien in Amsterdam Zuid",
    intro:
      "Van de Apollobuurt tot de Rivierenbuurt en de Zuidas: als lokale elektricien in Amsterdam Zuid kennen we de karakteristieke jaren '30 woningen, moderne torens op de Zuidas én de vaak volle meterkasten die daarbij horen.",
    whatsappMessage: "Hallo VoltFix, ik zoek een elektricien in Amsterdam Zuid.",
    neighborhoods: ["Apollobuurt", "Rivierenbuurt", "Zuidas", "Oud-Zuid", "Stadionbuurt", "Willemspark"],
    postcodes: ["1071", "1072", "1073", "1074", "1075", "1076", "1077", "1078", "1079", "1082", "1083"],
    sections: [
      { type: "p", text: "Zoekt u een betrouwbare elektricien in Amsterdam Zuid? VoltFix is uw lokale specialist voor spoed, storingen en installaties in de postcodes 1071 t/m 1083. We werken met vaste prijsafspraken vooraf, volgens NEN 1010 en met 12 maanden garantie op uitgevoerd werk." },
      { type: "h2", text: "Elektricien in Apollobuurt, Rivierenbuurt en Zuidas" },
      { type: "p", text: "De Apollobuurt en Willemspark staan vol met karakteristieke jaren '30 woningen met vaak een compacte, verouderde meterkast. In de Rivierenbuurt en Oud-Zuid zien we regelmatig etagewoningen waar de bewoners meer stroom nodig hebben voor inductie, warmtepomp of thuiswerkplek. Op de Zuidas werken we voor kantoren en penthouses met moderne installaties waar juist de aansturing (dimmers, KNX, smart home) om aandacht vraagt." },
      { type: "h2", text: "Veelvoorkomend werk in Amsterdam Zuid" },
      { type: "ul", items: [
        "Groepenkast vervangen in jaren '30 woningen aan de Beethovenstraat en Van Baerlestraat",
        "Extra groepen voor inductie of warmtepomp op de Zuidas en in Buitenveldert",
        "Kortsluiting door oude bedrading in monumentale panden in Oud-Zuid",
        "Verlichting, dimmers en spots in kantoorpanden aan de Zuidas",
        "Aardlekschakelaars vervangen en groepen uitbreiden voor bedrijven",
        "Laadpaal aansluiten op eigen parkeerplek in Buitenveldert en Rivierenbuurt",
      ]},
      { type: "h2", text: "Waarom een lokale elektricien in Zuid?" },
      { type: "p", text: "Amsterdam Zuid is druk, met veel eenrichtingsverkeer, laad- en losplekken en beperkte parkeerruimte rond de Zuidas. Een lokale monteur bespaart u aanrijtijd en frustratie: wij weten waar we snel kunnen parkeren rond de Cornelis Trooststraat, Beethovenplein of Gustav Mahlerlaan, zodat het uurtarief niet oploopt door zoektijd." },
      { type: "h2", text: "Spoed elektricien in Amsterdam Zuid" },
      { type: "p", text: "Zit u zonder stroom, heeft u kortsluiting of springt de aardlekschakelaar er steeds uit? Onze nood elektricien is 24/7 bereikbaar in Amsterdam Zuid. Bij spoed zijn we binnen 1 uur ter plaatse, ook in Apollobuurt, Rivierenbuurt en de Zuidas." },
    ],
    faqs: [
      { q: "Werken jullie in Amsterdam Zuid en op de Zuidas?", a: "Ja, VoltFix werkt dagelijks in Amsterdam Zuid — van de Apollobuurt en Rivierenbuurt tot kantoren op de Zuidas. Bij spoed zijn we 24/7 bereikbaar en binnen 1 uur ter plaatse." },
      { q: "Kunnen jullie een groepenkast in een jaren '30 woning in Zuid vervangen?", a: `Zeker. We hebben veel ervaring met de karakteristieke meterkasten in Amsterdam Zuid en passen alles aan volgens NEN 1010 met behoud van de bestaande structuur waar mogelijk. Standaard vervanging vanaf ${eurNl(prices.groepenkastFrom)}.` },
      { q: "Is de Zuidas met bedrijfspanden ook uw werkgebied?", a: "Ja, we voeren op de Zuidas regelmatig verlichtings- en dimmerprojecten, groepenuitbreidingen en storingsoplossingen uit voor kantoren, restaurants en penthouses — altijd volgens NEN 1010." },
      ...sharedFaqs("Amsterdam Zuid"),
    ],
  },
  {
    path: "/elektricien-amsterdam-west",
    name: "Amsterdam West",
    region: "Amsterdam",
    metaTitle: "Elektricien Amsterdam West | Bovenhuizen & portiekwoningen | VoltFix",
    metaDescription:
      "Elektricien Amsterdam West: 24/7 spoed, groepenkast en perilex in De Baarsjes, Oud-West en Westerpark. Vaste prijs vooraf.",
    ogDescription: "Lokale elektricien in Amsterdam West — De Baarsjes, Oud-West, Bos en Lommer, Westerpark.",
    eyebrow: "Lokale elektricien in Amsterdam West",
    intro:
      "Van De Baarsjes en Bos en Lommer tot Westerpark, Oud-West en Houthavens: als lokale elektricien in Amsterdam West kennen we de smalle bovenhuizen, karakteristieke portieken en vaak volle meterkasten van de stad.",
    whatsappMessage: "Hallo VoltFix, ik zoek een elektricien in Amsterdam West.",
    neighborhoods: ["De Baarsjes", "Bos en Lommer", "Oud-West", "Westerpark", "Houthavens", "Kolenkit"],
    postcodes: ["1051", "1052", "1053", "1054", "1055", "1056", "1057", "1058"],
    sections: [
      { type: "p", text: "Zoekt u een betrouwbare elektricien in Amsterdam West? VoltFix is uw lokale specialist voor spoed, storingen en installaties in postcodes 1051 t/m 1058. Vaste prijsafspraak vooraf en 12 maanden garantie op uitgevoerd werk." },
      { type: "h2", text: "Elektricien in De Baarsjes, Bos en Lommer en Westerpark" },
      { type: "p", text: "De Baarsjes en Oud-West bestaan grotendeels uit bovenhuizen met compacte, verouderde meterkasten — vaak nog met keramische zekeringen. In Bos en Lommer en de Kolenkitbuurt zien we veel jaren '50/'60 woningen waar de installatie inmiddels aan vervanging toe is. In Westerpark en Houthavens draait het om moderne nieuwbouw, laadpalen en extra groepen voor warmtepompen." },
      { type: "h2", text: "Veelvoorkomend werk in Amsterdam West" },
      { type: "ul", items: [
        "Groepenkast vervangen in bovenhuizen in De Baarsjes en Oud-West",
        "Perilex-aansluiting voor inductie of oven aan de Kinkerstraat en Jan Evertsenstraat",
        "Kortsluiting en aardlekschakelaars die uitspringen in jaren '30 panden",
        "Verlichting, dimmers en spots plaatsen",
        "Extra groepen en veilige installaties voor bedrijfjes in de Bellamybuurt",
        "Laadpaal aansluiten in Westerpark, Houthavens en Bos en Lommer",
      ]},
      { type: "h2", text: "Snel bij u in West: geen zoektocht naar een parkeerplek" },
      { type: "p", text: "De Kinkerbuurt, Bellamybuurt en Da Costabuurt zijn druk en parkeren is schaars. Wij kennen de straten van Amsterdam West en plannen bezoeken zo dat we snel binnen zijn — dat scheelt u uurtarief. Bij spoed rijden we via de S102 (Jan van Galenstraat) of A10 (Bos en Lommerplein) voor de snelste aanrijtijd." },
    ],
    faqs: [
      { q: "Zijn jullie snel in Amsterdam West bij een storing?", a: "Onze spoedmonteurs zijn voor storingen in Amsterdam West 24/7 bereikbaar, ook in het weekend. Bij spoed zijn we binnen 1 uur ter plaatse." },
      { q: "Kunnen jullie in een klein bovenhuis in West een nieuwe groepenkast plaatsen?", a: `Ja, we passen de kast aan op de beschikbare ruimte in de meterkast en zorgen dat alles voldoet aan NEN 1010. Vanaf ${eurNl(prices.groepenkastFrom)} inclusief materiaal.` },
      { q: "Doen jullie ook perilex-aansluitingen voor huurwoningen in West?", a: "Ja. We leveren een installatierapport, zodat u dit kunt indienen bij uw verhuurder of VvE." },
      ...sharedFaqs("Amsterdam West"),
    ],
  },
  {
    path: "/elektricien-amsterdam-oost",
    name: "Amsterdam Oost",
    region: "Amsterdam",
    metaTitle: "Elektricien Amsterdam Oost | Portieken & nieuwbouw | VoltFix",
    metaDescription:
      "Elektricien Amsterdam Oost: 24/7 spoed, groepenkast en perilex in Indische Buurt, Watergraafsmeer en Dapperbuurt. Vaste prijs vooraf.",
    ogDescription: "Lokale elektricien in Amsterdam Oost — Indische Buurt, KNSM en Watergraafsmeer.",
    eyebrow: "Lokale elektricien in Amsterdam Oost",
    intro:
      "Van Indische Buurt en Oostelijk Havengebied tot Watergraafsmeer en Dapperbuurt: als lokale elektricien in Amsterdam Oost werken we in oude portieken én moderne nieuwbouwappartementen op KNSM- en Java-eiland.",
    whatsappMessage: "Hallo VoltFix, ik zoek een elektricien in Amsterdam Oost.",
    neighborhoods: ["Indische Buurt", "Oostelijk Havengebied", "Watergraafsmeer", "Dapperbuurt", "Transvaalbuurt", "KNSM-eiland", "Java-eiland"],
    postcodes: ["1091", "1092", "1093", "1094", "1095", "1096", "1097", "1098"],
    sections: [
      { type: "p", text: "VoltFix is de lokale elektricien in Amsterdam Oost — bereikbaar voor spoed, groepenkast, perilex, extra groepen en verlichting in postcodes 1091 t/m 1098. Altijd met vaste prijsafspraak vooraf en 12 maanden garantie." },
      { type: "h2", text: "Elektricien in Indische Buurt, Watergraafsmeer en KNSM" },
      { type: "p", text: "De Indische Buurt en Dapperbuurt kenmerken zich door bovenhuizen met vaak verouderde bedrading uit de jaren '20 en '30. In Watergraafsmeer zien we veel eengezinswoningen waar de groepenkast toe is aan uitbreiding voor inductie of warmtepomp. Op KNSM- en Java-eiland en Sporenburg draait het juist om moderne appartementen met KNX, laadpalen en extra groepen." },
      { type: "h2", text: "Veelvoorkomend werk in Amsterdam Oost" },
      { type: "ul", items: [
        "Groepenkast vervangen in de Indische Buurt en Transvaalbuurt",
        "Perilex-aansluiting voor inductie of droger in Watergraafsmeer",
        "Storingen en kortsluitingen oplossen in oude portieken",
        "Laadpaal en extra groepen op KNSM en Java-eiland",
        "Verlichting, spots en dimmers plaatsen",
        "Storingen en extra groepen voor bedrijfjes rond het Javaplein",
      ]},
      { type: "h2", text: "Snel op locatie in Oost — ook via de tunnels" },
      { type: "p", text: "Rond de Piet Heintunnel en Zeeburgertunnel is verkeer wisselend. We rijden vroeg of via Ringweg Oost (A10) voor snelle aanrijtijden op KNSM, Java-eiland en IJburg." },
    ],
    faqs: [
      { q: "Werken jullie in Amsterdam Oost en op de eilanden?", a: "Ja, we werken dagelijks in Amsterdam Oost — van de Indische Buurt tot KNSM en Java-eiland. Bij spoed zijn we 24/7 bereikbaar en binnen 1 uur ter plaatse." },
      { q: "Kunnen jullie een laadpaal aansluiten op Sporenburg of KNSM?", a: `Ja. Bij VvE-parkeerplaatsen regelen we ook overleg met de VvE en aparte kWh-meter. Vanaf ${eurNl(prices.laadpaal1PhaseFrom)} exclusief laadpaal.` },
      { q: "Hebben jullie ervaring met oude bedrading in de Indische Buurt?", a: "Zeker. In bovenhuizen aan de Molukkenstraat en Javastraat vervangen we regelmatig verouderde stoffen mantelkabels door een moderne, veilige installatie volgens NEN 1010." },
      ...sharedFaqs("Amsterdam Oost"),
    ],
  },
  {
    path: "/elektricien-amsterdam-noord",
    name: "Amsterdam Noord",
    region: "Amsterdam",
    metaTitle: "Elektricien Amsterdam Noord | Tuindorpen, lofts & laadpaal | VoltFix",
    metaDescription:
      "Elektricien Amsterdam Noord: 24/7 spoed, groepenkast, perilex en laadpaal in NDSM, Overhoeks en Nieuwendam. Snel over het IJ.",
    ogDescription: "Lokale elektricien in Amsterdam Noord — NDSM, Overhoeks en tuindorpen. Vaste prijs vooraf.",
    eyebrow: "Lokale elektricien in Amsterdam Noord",
    intro:
      "Van NDSM en Overhoeks tot Nieuwendam, Tuindorp Oostzaan en Buiksloterham: als lokale elektricien in Amsterdam Noord staan we snel bij u — in nieuwbouw, tuindorpen én industriële lofts.",
    whatsappMessage: "Hallo VoltFix, ik zoek een elektricien in Amsterdam Noord.",
    neighborhoods: ["NDSM", "Overhoeks", "Nieuwendam", "Buiksloterham", "Tuindorp Oostzaan", "Molenwijk", "Van der Pekbuurt"],
    postcodes: ["1021", "1022", "1023", "1024", "1025", "1031", "1032", "1033", "1034", "1035", "1036"],
    sections: [
      { type: "p", text: "VoltFix is de lokale elektricien in Amsterdam Noord — voor spoed, groepenkast, perilex en installaties in postcodes 1021 t/m 1036. Altijd vaste prijsafspraak vooraf, volgens NEN 1010, met 12 maanden garantie." },
      { type: "h2", text: "Elektricien in NDSM, Overhoeks en Nieuwendam" },
      { type: "p", text: "Amsterdam Noord groeit snel. In Overhoeks en NDSM werken we in moderne torens en lofts met warmtepomp, inductie en laadpaal-installaties. In Nieuwendam, Tuindorp Oostzaan en de Van der Pekbuurt zien we juist de klassieke tuindorpen waarin de oorspronkelijke installatie uit de jaren '20/'30 vaak nog aanwezig is — en aan vervanging toe." },
      { type: "h2", text: "Veelvoorkomend werk in Amsterdam Noord" },
      { type: "ul", items: [
        "Groepenkast vervangen in tuindorpen (Oostzaan, Nieuwendam, Van der Pekbuurt)",
        "Perilex voor inductie of oven in nieuwbouw op Overhoeks",
        "Spoed bij kortsluiting en stroomstoring in Buiksloterham",
        "Laadpaal en zonnepanelen aansluiten in eengezinswoningen",
        "Extra groepen voor warmtepomp bij verduurzaming",
        "Verlichting en dimmers in loft-verbouwingen op NDSM",
      ]},
      { type: "h2", text: "Snel over het IJ" },
      { type: "p", text: "Vanuit Amsterdam Centrum rijden we via de IJ-tunnel, Coentunnel of Schellingwouderbrug — bij spoed nemen we de snelste route naar heel Amsterdam Noord. We zijn dan binnen 1 uur ter plaatse." },
    ],
    faqs: [
      { q: "Werken jullie in heel Amsterdam Noord, ook op NDSM?", a: "Ja, van NDSM en Overhoeks tot Nieuwendam en Tuindorp Oostzaan — VoltFix is dagelijks in Amsterdam Noord." },
      { q: "Kunnen jullie een laadpaal plaatsen bij een woning in Nieuwendam?", a: `Ja. We installeren laadpalen in eigen oprit of gedeelde VvE-parkeerplaats. Standaard vanaf ${eurNl(prices.laadpaal1PhaseFrom)} exclusief laadpaal. Is er geen vrije groep, dan komt daar vanaf ${eurNl(prices.laadpaalExtraGroupFrom)} bij.` },
      { q: "Is de meterkast in mijn tuindorpwoning geschikt voor moderne installaties?", a: "Meestal moet de kast worden vervangen om verantwoord een warmtepomp of inductie te voeden. We geven u een eerlijk advies en vaste prijs vooraf." },
      ...sharedFaqs("Amsterdam Noord"),
    ],
  },
  {
    path: "/elektricien-amsterdam-centrum",
    name: "Amsterdam Centrum",
    region: "Amsterdam",
    metaTitle: "Elektricien Amsterdam Centrum | Grachtenpanden | VoltFix",
    metaDescription:
      "Elektricien Amsterdam Centrum: 24/7 spoed in grachtenpanden en horeca, Jordaan tot Nieuwmarkt. NEN 1010, vaste prijs vooraf.",
    ogDescription: "Lokale elektricien in Amsterdam Centrum — Jordaan, Grachtengordel en horeca.",
    eyebrow: "Lokale elektricien in Amsterdam Centrum",
    intro:
      "Van grachtenpanden en monumenten in de Jordaan tot horeca op de Wallen en winkels op de Nieuwmarkt: als lokale elektricien in Amsterdam Centrum kennen we de bijzondere eisen van historische panden en drukke horeca.",
    whatsappMessage: "Hallo VoltFix, ik zoek een elektricien in Amsterdam Centrum.",
    neighborhoods: ["Jordaan", "Grachtengordel", "Nieuwmarkt", "Wallen", "Haarlemmerbuurt", "Plantage"],
    postcodes: ["1011", "1012", "1013", "1015", "1016", "1017", "1018"],
    sections: [
      { type: "p", text: "VoltFix is de lokale elektricien in Amsterdam Centrum — met ervaring in monumentale grachtenpanden, horeca en winkels in postcodes 1011 t/m 1018. Altijd vaste prijs vooraf en volgens NEN 1010, met 12 maanden garantie." },
      { type: "h2", text: "Elektricien in Jordaan, Grachtengordel en Nieuwmarkt" },
      { type: "p", text: "Grachtenpanden hebben vaak een compacte meterkast in de kelder of onder de trap, oude bedrading en beperkte ruimte voor uitbreiding. Wij zijn gespecialiseerd in nette, veilige installaties in monumentale panden — met respect voor de originele afwerking en volgens de eisen die de gemeente Amsterdam stelt aan werkzaamheden in beschermde stadsgezichten." },
      { type: "h2", text: "Veelvoorkomend werk in Amsterdam Centrum" },
      { type: "ul", items: [
        "Groepenkast vervangen in grachtenpanden in de Jordaan en op de Herengracht",
        "Extra groepen voor horeca en keukens rond de Nieuwmarkt en Wallen",
        "Verlichting, dimmers en spots plaatsen in winkels op de Haarlemmerstraat",
        "Aardlekschakelaars die uitspringen in etagewoningen boven horeca",
        "Installatiewerk en storingsherstel voor horeca, hotels en winkels",
        "Storingen oplossen op de Wallen buiten kantoortijden",
      ]},
      { type: "h2", text: "Werken in monumenten: waar wij op letten" },
      { type: "p", text: "In een monumentaal grachtenpand mag u niet zomaar overal bekabeling in muren frezen. Wij werken zoveel mogelijk in bestaande sparingen en met opbouwmateriaal in monumentwaardige kleuren, zodat de installatie voldoet én het pand zijn karakter behoudt. Waar nodig stemmen we vooraf af met de Vereniging van Eigenaren of de monumentencommissie." },
    ],
    faqs: [
      { q: "Werken jullie in monumentale grachtenpanden?", a: "Ja, we werken dagelijks in monumentale panden in Amsterdam Centrum en houden rekening met beperkte meterkastruimte en behoud van bestaande structuur. We stemmen zo nodig af met de VvE." },
      { q: "Kunnen jullie na sluitingstijd komen bij een café op de Wallen?", a: "Ja. Voor horeca in het Centrum werken we vaak 's nachts of vroeg in de ochtend, zodat de zaak overdag open kan blijven." },
      { q: "Werken jullie ook voor hotels en horeca in het Centrum?", a: "Ja, we werken regelmatig voor horeca, winkels en hotels in het Centrum: krachtstroom, verlichting, extra groepen en storingsherstel volgens NEN 1010." },
      ...sharedFaqs("Amsterdam Centrum"),
    ],
  },
  {
    path: "/elektricien-amsterdam-de-pijp",
    name: "De Pijp",
    region: "Amsterdam",
    metaTitle: "Elektricien De Pijp Amsterdam | Bovenhuizen & horeca | VoltFix",
    metaDescription:
      "Elektricien De Pijp Amsterdam: 24/7 spoed, groepenkast en perilex rond Albert Cuyp, Sarphatipark en Ceintuurbaan. Ook horeca. Vaste prijs vooraf.",
    ogDescription: "Lokale elektricien in De Pijp — Albert Cuyp, Sarphatipark en horeca.",
    eyebrow: "Lokale elektricien in De Pijp",
    intro:
      "Van Albert Cuyp en Sarphatipark tot Ceintuurbaan en Ferdinand Bolstraat: als lokale elektricien in De Pijp werken we dagelijks in karakteristieke bovenhuizen én in de bruisende horeca van deze wijk.",
    whatsappMessage: "Hallo VoltFix, ik zoek een elektricien in De Pijp Amsterdam.",
    neighborhoods: ["Albert Cuyp", "Sarphatipark", "Ceintuurbaan", "Oude Pijp", "Nieuwe Pijp", "Diamantbuurt"],
    postcodes: ["1072", "1073", "1074"],
    sections: [
      { type: "p", text: "VoltFix is de lokale elektricien in De Pijp — voor spoed, groepenkast, perilex en horeca-installaties in postcodes 1072, 1073 en 1074. Altijd vaste prijsafspraak vooraf, met 12 maanden garantie." },
      { type: "h2", text: "Elektricien in Oude Pijp, Nieuwe Pijp en rondom Sarphatipark" },
      { type: "p", text: "De Pijp heeft veel karakteristieke bovenhuizen met compacte meterkasten en oude bedrading. Wij passen alles aan volgens NEN 1010 met minimale overlast — vaak zonder frezen, zodat het schilder- en behangwerk in de huurwoning of koopetage netjes blijft. In de Diamantbuurt en Nieuwe Pijp zien we regelmatig etagewoningen waar de originele installatie uit de jaren '20/'30 nog aanwezig is." },
      { type: "h2", text: "Veelvoorkomend werk in De Pijp" },
      { type: "ul", items: [
        "Groepenkast vervangen in bovenhuizen aan de Van Woustraat en Ferdinand Bolstraat",
        "Extra groepen voor inductie of warmtepomp",
        "Perilex-aansluiting voor keukens",
        "Verlichting en spots voor horeca op de Albert Cuypmarkt",
        "Kortsluiting en spoedstoringen oplossen — vaak 's avonds",
        "Krachtstroom en verlichting voor cafés en restaurants",
      ]},
      { type: "h2", text: "Horeca in De Pijp: buiten uw drukste uren" },
      { type: "p", text: "Rond de Albert Cuyp en Gerard Douplein zijn cafés en restaurants het grootste deel van de dag open. We plannen werk in overleg — 's ochtends vroeg vóór openingstijd of 's nachts na sluitingstijd — zodat u geen omzet mist." },
    ],
    faqs: [
      { q: "Werken jullie ook voor horeca in De Pijp?", a: "Ja, we werken regelmatig voor cafés en restaurants rond de Albert Cuypmarkt en Ceintuurbaan — inclusief werk 's nachts of vroeg in de ochtend." },
      { q: "Kunnen jullie een groepenkast plaatsen zonder frezen in mijn huurwoning?", a: "Vaak wel. In veel bovenhuizen in De Pijp lukt vervanging in de bestaande sparingen, zodat behangwerk niet beschadigd raakt." },
      { q: "Doen jullie ook perilex voor een huurwoning in De Pijp?", a: "Ja. We regelen op verzoek een installatierapport voor uw verhuurder en werken volgens de eisen van de VvE." },
      ...sharedFaqs("De Pijp"),
    ],
  },
  {
    path: "/elektricien-amsterdam-ijburg",
    name: "IJburg",
    region: "Amsterdam",
    metaTitle: "Elektricien IJburg Amsterdam | Nieuwbouw & laadpaal | VoltFix",
    metaDescription:
      "Elektricien IJburg Amsterdam: laadpaal, extra groepen en spoed op Steigereiland, Haveneiland en Rieteilanden. 24/7 bereikbaar, vaste prijs vooraf.",
    ogDescription: "Lokale elektricien op IJburg — laadpalen, warmtepomp en spoed.",
    eyebrow: "Lokale elektricien op IJburg",
    intro:
      "Van Steigereiland en Haveneiland tot Rieteilanden en Centrumeiland: als lokale elektricien op IJburg werken we in de moderne nieuwbouw, waterwoningen én laadpaal-installaties van deze jonge wijk.",
    whatsappMessage: "Hallo VoltFix, ik zoek een elektricien op IJburg.",
    neighborhoods: ["Steigereiland", "Haveneiland", "Rieteilanden", "Centrumeiland", "Zeeburgereiland"],
    postcodes: ["1086", "1087", "1088"],
    sections: [
      { type: "p", text: "VoltFix is de lokale elektricien op IJburg — voor laadpalen, extra groepen, groepenkast en spoed in postcodes 1086 t/m 1088. Altijd vaste prijs vooraf en volgens NEN 1010, met 12 maanden garantie." },
      { type: "h2", text: "Elektricien op Steigereiland, Haveneiland en Rieteilanden" },
      { type: "p", text: "IJburg is een moderne wijk met veel nieuwbouw, elektrisch rijden en zonnepanelen. Wij installeren laadpalen — inclusief overleg met de VvE bij gedeelde parkeergarages op Haveneiland — extra groepen voor warmtepomp of inductie, en zonnepaneel-installaties tot aan de omvormer en groepenkast toe." },
      { type: "h2", text: "Veelvoorkomend werk op IJburg" },
      { type: "ul", items: [
        "Laadpaal aansluiten in eigen parkeervak of VvE-garage",
        "Extra groepen voor warmtepomp of inductie",
        "Groepenkast uitbreiden bij nieuwbouw op Steigereiland",
        "Zonnepanelen op omvormer aansluiten in waterwoningen",
        "Spoed bij kortsluiting of aardlekschakelaar",
        "Smart home en KNX-installaties in nieuwbouw",
      ]},
      { type: "h2", text: "Laadpalen op IJburg — vaak binnen 1 dag" },
      { type: "p", text: "Op IJburg installeren we laadpalen meestal binnen 1 werkdag: nieuwe kabel vanaf de groepenkast, extra groep met eigen kWh-meter en aansluiting van uw laadpaal. Bij gedeelde parkeergarages stemmen we af met de VvE en helpen we met de aanmelding bij netbeheerder Liander." },
    ],
    faqs: [
      { q: "Kunnen jullie een laadpaal aansluiten op IJburg?", a: "Ja, VoltFix installeert laadpalen op IJburg — vaak inclusief extra groep en aparte kWh-meter. We helpen ook met de aanmelding bij de netbeheerder en stemmen waar nodig af met de VvE." },
      { q: "Wat kost een laadpaal installeren op IJburg?", a: `Vanaf ${eurNl(prices.laadpaal1PhaseFrom)} exclusief laadpaal, voor een standaard aansluiting in eigen parkeervak binnen ~10 meter van de groepenkast. Bij langere kabels of VvE-installaties geven we een vaste prijs vooraf.` },
      { q: "Werken jullie ook op Zeeburgereiland?", a: "Ja, Zeeburgereiland valt in ons dagelijkse werkgebied. Bij spoed zijn we 24/7 bereikbaar en binnen 1 uur ter plaatse." },
      ...sharedFaqs("IJburg"),
    ],
  },
  // Regio Amsterdam — hyperlocal expansion
  {
    path: "/elektricien-amstelveen",
    name: "Amstelveen",
    region: "Regio Amsterdam",
    metaTitle: "Elektricien Amstelveen | Rijtjeswoningen & appartementen | VoltFix",
    metaDescription:
      "Elektricien Amstelveen: 24/7 spoed, groepenkast, perilex en laadpaal in Bovenkerk, Westwijk en Elsrijk. Vaste prijs vooraf en 12 maanden garantie.",
    ogDescription: "Lokale elektricien in Amstelveen. 24/7 bereikbaar, vaste prijs vooraf.",
    eyebrow: "Lokale elektricien in Amstelveen",
    intro:
      "Van Amstelveen-Oost tot Bovenkerk, Westwijk en Elsrijk: als elektricien werken we dagelijks in Amstelveen — van jaren '60 rijtjeswoningen tot moderne appartementen en villa's aan de Amstel.",
    whatsappMessage: "Hallo VoltFix, ik zoek een elektricien in Amstelveen.",
    neighborhoods: ["Amstelveen-Oost", "Bovenkerk", "Westwijk", "Elsrijk", "Randwijck", "Groenelaan"],
    postcodes: ["1181", "1182", "1183", "1184", "1185", "1186", "1187", "1188"],
    sections: [
      { type: "p", text: "VoltFix is de lokale elektricien in Amstelveen — voor spoed, groepenkast, perilex, laadpaal en installaties in postcodes 1181 t/m 1188. Altijd vaste prijsafspraak vooraf, volgens NEN 1010, met 12 maanden garantie." },
      { type: "h2", text: "Elektricien in Bovenkerk, Westwijk en Elsrijk" },
      { type: "p", text: "Amstelveen heeft veel jaren '60 en '70 rijtjeshuizen in Westwijk, Groenelaan en Bankras, waar we regelmatig de originele groepenkast vervangen door een moderne installatie. In Elsrijk en Randwijck werken we in ruimere villa's — met vaak een aparte technische ruimte voor warmtepomp, zonnepanelen en laadpaal." },
      { type: "h2", text: "Veelvoorkomend werk in Amstelveen" },
      { type: "ul", items: [
        "Groepenkast vervangen bij verouderde installaties in Westwijk en Groenelaan",
        "Perilex-aansluiting voor inductie of oven",
        "Laadpaal op eigen oprit in Elsrijk, Randwijck en Bovenkerk",
        "Extra groepen voor warmtepomp bij verduurzaming",
        "Storingen en installatiewerk voor bedrijven",
        "Verlichting, spots en dimmers in tuinen en villa's",
      ]},
      { type: "h2", text: "Snel naar Amstelveen via de A9 en Amstelveenseweg" },
      { type: "p", text: "Vanuit Amsterdam Zuid en Buitenveldert rijden we via de Amstelveenseweg of de A9 naar Amstelveen — ook bij spoed 's avonds of in het weekend. We zijn dan binnen 1 uur ter plaatse." },
    ],
    faqs: [
      { q: "Rijdt VoltFix ook naar Amstelveen?", a: "Ja, Amstelveen valt in ons dagelijkse werkgebied. We rijden aan vanuit Amsterdam Zuid; bij spoed zijn we binnen 1 uur ter plaatse." },
      { q: "Wat kost een groepenkast vervangen in Amstelveen?", a: `Vanaf ${eurNl(prices.groepenkastFrom)} voor een standaard vervanging, inclusief materiaal en NEN 1010-oplevering. U krijgt altijd een vaste prijs vooraf.` },
      { q: "Kunnen jullie een laadpaal plaatsen op mijn oprit in Elsrijk?", a: `Ja. Voor een standaard installatie op eigen oprit rekent u op vanaf ${eurNl(prices.laadpaal1PhaseFrom)} exclusief laadpaal. We helpen ook met de aanmelding bij de netbeheerder.` },
      ...sharedFaqs("Amstelveen"),
    ],
  },
  {
    path: "/elektricien-diemen",
    name: "Diemen",
    region: "Regio Amsterdam",
    metaTitle: "Elektricien Diemen | Portiekflats & nieuwbouw | VoltFix",
    metaDescription:
      "Elektricien Diemen: 24/7 spoed, groepenkast, perilex en laadpaal in Diemen-Zuid, Diemen-Noord en Holland Park. Vaste prijs vooraf, 12 maanden garantie.",
    ogDescription: "Lokale elektricien in Diemen. 24/7 bereikbaar, vaste prijs vooraf.",
    eyebrow: "Lokale elektricien in Diemen",
    intro:
      "Van het oude dorpshart en Diemen-Zuid tot Holland Park en Diemen-Noord: als elektricien werken we dagelijks in Diemen — van naoorlogse portiekflats tot de nieuwbouwappartementen langs de Weespertrekvaart.",
    whatsappMessage: "Hallo VoltFix, ik zoek een elektricien in Diemen.",
    neighborhoods: ["Diemen-Zuid", "Diemen-Noord", "Holland Park", "Diemen Centrum", "Bergwijkpark", "Buitenlust"],
    postcodes: ["1111", "1112"],
    sections: [
      { type: "p", text: "VoltFix is de lokale elektricien in Diemen — voor spoed, groepenkast, perilex, laadpaal en installatiewerk in de postcodes 1111 en 1112. Altijd een vaste prijsafspraak vooraf, werk volgens NEN 1010 en 12 maanden garantie." },
      { type: "h2", text: "Elektricien in Diemen-Zuid, Diemen-Noord en Holland Park" },
      { type: "p", text: "Diemen bestaat uit twee heel verschillende woningvoorraden. In Diemen Centrum en Diemen-Noord staan veel jaren '60 en '70 portiekwoningen en eengezinshuizen waar de oorspronkelijke groepenkast met twee of vier groepen nog hangt; die is te krap voor inductie, vaatwasser en droger tegelijk. In Holland Park en Bergwijkpark gaat het juist om nieuwbouwappartementen waar bewoners na oplevering extra groepen, laadpunten of buitenverlichting willen." },
      { type: "h2", text: "Veelvoorkomend werk in Diemen" },
      { type: "ul", items: [
        "Groepenkast vervangen of uitbreiden in portiekwoningen in Diemen-Noord",
        "Perilex-aansluiting voor inductiekookplaat of oven",
        "Laadpaal op eigen parkeerplaats of in de VvE-garage in Holland Park",
        "Extra groep voor warmtepomp, airco of zonnepanelen",
        "Storingen: aardlekschakelaar die eruit springt, geen stroom in een deel van de woning",
        "Verlichting, spots, dimmers en extra wandcontactdozen",
      ]},
      { type: "h2", text: "Snel in Diemen via de A10 en Gooiseweg" },
      { type: "p", text: "Diemen grenst direct aan Amsterdam Oost en Watergraafsmeer. Via de A10, de Gooiseweg of de Ouddiemerlaan rijden we naar Diemen — ook 's avonds en in het weekend. Bij spoed zijn we binnen 1 uur ter plaatse." },
    ],
    faqs: [
      { q: "Komt VoltFix ook in Diemen?", a: "Ja, Diemen valt in ons dagelijkse werkgebied. We rijden aan vanuit Amsterdam Oost; bij spoed zijn we binnen 1 uur ter plaatse." },
      { q: "Wat kost een groepenkast vervangen in Diemen?", a: `Vanaf ${eurNl(prices.groepenkastFrom)} voor een standaard vervanging, inclusief materiaal en NEN 1010-oplevering. U krijgt altijd een vaste prijs vooraf.` },
      { q: "Kunnen jullie een laadpaal plaatsen in de garage van mijn VvE in Holland Park?", a: `Ja. We meten eerst de beschikbare capaciteit en stemmen af met de VvE. Voor een standaard installatie rekent u op vanaf ${eurNl(prices.laadpaal1PhaseFrom)} exclusief laadpaal. We helpen ook met de aanmelding bij de netbeheerder.` },
      ...sharedFaqs("Diemen"),
    ],
  },
];


/**
 * Wat wij per gebied in de praktijk zien. Bron: vakkennis en eigen cijfers van de
 * eigenaar (26-12-2026). Geen verzonnen klussen, adressen of klanten toevoegen;
 * echte klussen staan in src/data/cases.ts. Engelse versie: locations-en.ts, houd
 * beide gelijk.
 */
const localKnowledge: Record<
  string,
  { sections: Location["sections"]; faq: LocationFaq; caseId?: CaseId; guides: LocationGuide[] }
> = {
  "/elektricien-amsterdam-zuid": {
    sections: [
      { type: "h2", text: "Wat wij vaak zien in Amsterdam Zuid" },
      { type: "p", text: "In Zuid worden woningen vaak samengevoegd tot één huis, of juist gesplitst in meerdere appartementen. Eén pand heeft dan soms meerdere groepenkasten en meerdere aansluitingen. We zoeken eerst uit welke groep bij welke woning hoort. Pas daarna maken we een plan." },
      { type: "p", text: "In oudere woningen hebben vaak alleen de keuken en de badkamer aarding. De woonkamer en slaapkamers niet. Meestal kunnen we een aarddraad bij de bestaande bedrading trekken. Er moeten dan ook geaarde stopcontacten komen." },
      { type: "p", text: "Op de Zuidas zijn toegang en planning vaak het lastigste deel. Soms mag er alleen buiten kantooruren worden gewerkt, of moet de beheerder de meterruimte openen. Dat stemmen we vooraf af." },
    ],
    faq: { q: "Kunnen jullie op de Zuidas buiten kantooruren werken?", a: "Ja. Voor kantoren, restaurants en VvE's op de Zuidas plannen we werk ook 's avonds of in het weekend in, zodat het werk overdag door kan gaan. Daarvoor geldt het avond- en weekendtarief, dat we vooraf bevestigen." },
    caseId: "cv-ketel",
    guides: ["oude-groepenkast"],
  },
  "/elektricien-amsterdam-west": {
    sections: [
      { type: "h2", text: "Wat wij vaak zien in Amsterdam West" },
      { type: "p", text: "West heeft veel portiekwoningen. Die zijn vaak kleiner en niet gebouwd voor veel stroomverbruik. Soms heeft een woning maar twee groepen. Voor inductie, een vaatwasser en een droger is dat te weinig." },
      { type: "p", text: "In portiekwoningen loopt de aarding vaak van beneden naar boven, langs alle meterkasten. Wordt de begane grond gestript, dan kan ook de aarding van de buren erboven verdwijnen. Dit komen we nog vaak tegen. Bekijk het daarom samen met uw buren of de VvE." },
      { type: "p", text: "Ook worden in West veel woningen samengevoegd of gesplitst. Dan zijn er soms meerdere groepenkasten en meerdere aansluitingen in één pand." },
    ],
    faq: { q: "Onze VvE in Bos en Lommer wil de trappenhuisinstallatie vervangen. Kan dat in stappen?", a: "Ja. We bekijken eerst de hele gezamenlijke installatie en bespreken wat het eerst moet gebeuren. Daarna voeren we het werk in stappen uit. Zo kan de VvE de kosten spreiden." },
    caseId: "laadpaal-3-fase",
    guides: ["oude-groepenkast", "verzwaren"],
  },
  "/elektricien-amsterdam-oost": {
    sections: [
      { type: "h2", text: "Wat wij vaak zien in Amsterdam Oost" },
      { type: "p", text: "In Oost geldt vaak: hoe dichter bij het centrum, hoe ouder de installatie. In de oudste woningen vinden we soms nog bedrading met jute in stalen buizen. Die raden we aan te vervangen." },
      { type: "p", text: "In de rest van Oost hebben vaak alleen de groepen voor de keuken en badkamer aarding. Bij het vervangen van de groepenkast meten we dat na." },
      { type: "p", text: "In de nieuwere delen, zoals het Oostelijk Havengebied, is de vraag anders. Daar gaat het vaak om 3-fase voor een laadpaal of warmtepomp." },
    ],
    faq: { q: "Onze bovenwoning in de Indische Buurt deelt een groepenkast met de buren. Kunnen jullie dat splitsen?", a: "Vaak wel. We bekijken eerst welke groepen bij welke woning horen en of er een extra aansluiting nodig is. Die vraagt u aan bij Liander; wij helpen u daarbij. Daarna plaatsen we een eigen groepenkast per woning, met eigen aardlekbeveiliging." },
    guides: ["oude-groepenkast", "verzwaren"],
  },
  "/elektricien-amsterdam-noord": {
    sections: [
      { type: "h2", text: "Wat wij vaak zien in Amsterdam Noord" },
      { type: "p", text: "De meterkasten in Noord zijn vaak goed bereikbaar en hebben genoeg ruimte. Er is veel laagbouw met eengezinswoningen, en die hebben vaak een eigen kabel vanaf de straat. Dat werkt prettig als u een nieuwe groepenkast of extra groepen wilt." },
      { type: "p", text: "In sommige delen van Noord hebben alleen de groepen voor de keuken en badkamer aarding. We meten dat na voordat we een prijs geven voor extra werk." },
      { type: "p", text: "In de nieuwbouw krijgen we vaak de vraag om op 3-fase te koken. We kijken dan eerst of uw aansluiting en groepenkast daarvoor geschikt zijn." },
    ],
    faq: { q: "Kan ik in Amsterdam Noord op 3-fase koken?", a: "Dat kan als uw aansluiting 3-fase is en uw groepenkast er geschikt voor is. Veel inductieplaten werken ook goed op een kookgroep met 1-fase. Stuur ons een foto van uw meterkast en het merk en type van de kookplaat, dan kijken we mee." },
    guides: ["oude-groepenkast", "verzwaren"],
  },
  "/elektricien-amsterdam-centrum": {
    sections: [
      { type: "h2", text: "Wat wij vaak zien in Amsterdam Centrum" },
      { type: "p", text: "In grachtenpanden die nog niet zijn gerenoveerd, vinden we soms nog bedrading met jute in stalen buizen. Dat is ongeveer 5% van al onze groepenkastklussen, en bijna altijd in het Centrum. We raden aan om die bedrading te vervangen." },
      { type: "p", text: "Panden in het Centrum zijn vaak gesplitst of samengevoegd. Er zijn dan meerdere groepenkasten nodig, of er zijn meerdere aansluitingen in één pand." },
      { type: "p", text: "Soms schakelt een nieuwe groepenkast meteen uit. De nieuwe beveiliging vindt dan een fout die er al zat, meestal lekstroom. Dat gebeurt bij ongeveer 15% van onze vervangingen. We zoeken de fout op en overleggen eerst wat herstellen kost." },
    ],
    faq: { q: "Mag u in een monumentaal grachtenpand zomaar leidingen aanleggen?", a: "Niet zomaar. In een monument volgen we zoveel mogelijk de bestaande leidingen en gebruiken we plintgoten of opbouw waar inhakken niet mag. We stemmen de route vooraf af met de eigenaar of VvE. Voor grotere ingrepen kan een vergunning van de gemeente nodig zijn." },
    guides: ["oude-groepenkast"],
  },
  "/elektricien-amsterdam-de-pijp": {
    sections: [
      { type: "h2", text: "Wat wij vaak zien in De Pijp" },
      { type: "p", text: "De Pijp heeft veel bovenwoningen met een kleine meterkast. Een nieuwe groepenkast past er bijna altijd in. Wijkt de ruimte af, dan zoeken we een passende oplossing." },
      { type: "p", text: "Woningen worden hier vaak samengevoegd of gesplitst. Controleer daarom bij een verbouwing welke groepen bij uw woning horen. Wij zoeken dat voor u uit voordat we iets aanpassen." },
      { type: "p", text: "De kabel die door het trappenhuis naar uw elektrameter loopt, is van Liander. Alles na de meter is van de eigenaar, de verhuurder of de VvE. Wilt u een zwaardere aansluiting, dan kan ook die kabel een rol spelen." },
    ],
    faq: { q: "Kunnen jullie werken in een horecazaak aan de Albert Cuyp zonder dat ik dicht moet?", a: "Meestal wel. We plannen het werk vroeg in de ochtend of na sluitingstijd en bereiden zoveel mogelijk voor. Voor het omzetten van een groep moet de stroom er kort af; dat moment spreken we vooraf met u af." },
    guides: ["oude-groepenkast", "verzwaren"],
  },
  "/elektricien-amsterdam-ijburg": {
    sections: [
      { type: "h2", text: "Wat wij vaak zien op IJburg" },
      { type: "p", text: "Op IJburg staan vooral nieuwere woningen. De installatie is zelden oud. De vraag is bijna altijd: kan er nog iets bij? Vaak gaat het om 3-fase voor een laadpaal of warmtepomp." },
      { type: "p", text: "Heeft u nog 1-fase? Dan moet uw groepenkast eerst een 4-polige hoofdschakelaar krijgen die geschikt is voor 3-fase. Pas daarna kan Liander de aansluiting verzwaren. Bij een moderne groepenkast is een nieuwe hoofdschakelaar soms genoeg." },
      { type: "p", text: "Wilt u later nog meer aansluiten? Vertel het ons meteen. Dan houden we er ruimte voor vrij in de groepenkast." },
    ],
    faq: { q: "Kan ik op IJburg een laadpaal in de gezamenlijke garage laten plaatsen?", a: "Dat kan vaak, met toestemming van de VvE. We meten eerst hoeveel vermogen er beschikbaar is en stemmen af met de VvE. Daarna plaatsen we een laadpunt met een eigen groep en kWh-meter, zodat uw verbruik apart wordt gemeten." },
    guides: ["verzwaren"],
  },
  "/elektricien-amstelveen": {
    sections: [
      { type: "h2", text: "Wat wij vaak zien in Amstelveen" },
      { type: "p", text: "Ook in Amstelveen zien we oudere woningen waar alleen de keuken en badkamer aarding hebben. Bij het vervangen van de groepenkast meten we alle groepen door. Mist er aarding, dan bekijken we samen met u hoe we dat kunnen oplossen." },
      { type: "p", text: "Veel woningen hebben een eigen oprit. Wilt u daar een laadpaal, en misschien later ook inductie of een warmtepomp? Dan maken we liever één plan voor de groepenkast dan steeds een klein stukje erbij." },
      { type: "p", text: "Zijn we al bij u aan het werk? Dan kijken we gratis mee naar ander werk. U krijgt daar eerst een aparte prijs voor." },
    ],
    faq: { q: "Hoe lang duurt het plaatsen van een laadpaal op een eigen oprit in Amstelveen?", a: "Een standaard laadpaal is meestal binnen een halve tot hele werkdag klaar: een eigen groep in de meterkast, de kabel naar de gevel of oprit en de laadpaal zelf. We helpen ook met de aanmelding bij Liander." },
    guides: ["oude-groepenkast", "verzwaren"],
  },
  "/elektricien-diemen": {
    sections: [
      { type: "h2", text: "Wat wij vaak zien in Diemen" },
      { type: "p", text: "In oudere woningen in Diemen hebben vaak alleen de groepen voor de keuken en badkamer aarding. In portiekflats loopt de aarding bovendien langs alle meterkasten. Na een verbouwing bij de buren kan die onderbroken zijn." },
      { type: "p", text: "Heeft uw groepenkast nog vrije plekken en is de bedrading goed? Dan is uitbreiden soms genoeg. Is de kast oud of vol, dan is vervangen vaak slimmer. Kan het allebei, dan geven we u twee prijzen." },
    ],
    faq: { q: "Mijn woning in Diemen heeft maar een paar groepen. Kan ik uitbreiden?", a: "Soms. Dat hangt af van de ruimte in de kast, de aardlekbeveiliging en de bedrading. Stuur een foto van uw meterkast. We laten u weten of uitbreiden kan of dat vervangen verstandiger is." },
    guides: ["oude-groepenkast"],
  },
};

export const locations: Location[] = baseLocations.map((l) => {
  const extra = localKnowledge[l.path];
  if (!extra) return l;
  return {
    ...l,
    caseId: extra.caseId,
    guides: extra.guides,
    sections: [...l.sections, ...extra.sections],
    faqs: [...l.faqs.slice(0, 3), extra.faq, ...l.faqs.slice(3)],
  };
});


/** Nederlandse én Engelse gebiedspagina's, op URL-pad. */
export function getLocationByPath(path: string): Location | undefined {
  return locationsFor(path).find((l) => l.path === path);
}

/** Andere locaties in dezelfde regio, voor interne linking */
export function siblingLocations(currentPath: string): Location[] {
  const current = getLocationByPath(currentPath);
  if (!current) return [];
  return locationsFor(currentPath).filter(
    (l) => l.region === current.region && l.path !== currentPath,
  );
}

const locationsFor = (path: string) => (path.startsWith("/en-gb/") ? locationsEn : locations);
