// Centrale, citeerbare prijs- en garantiedata voor VoltFix.
// SINGLE SOURCE OF TRUTH: alle euro-bedragen op de website worden hier gedefinieerd.
// Geen enkel euro-bedrag mag elders in src/ hardcoded staan — importeer altijd
// uit dit bestand (getallen uit `prices` en strings via de format-helpers).

// ---------------------------------------------------------------------------
// Numerieke bedragen (in hele euro's, incl. 21% btw voor particulieren)
// ---------------------------------------------------------------------------
export const prices = {
  // Uur- en spoedtarief (algemeen)
  hourly: 90, // uurtarief binnen kantooruren
  // Storing / spoed — eerste uur all-in, voorrijden inbegrepen
  emergencyFirstHour: 120,
  // Avond, nacht, weekend & feestdag — eerste uur all-in
  offHoursFirstHour: 145,
  // Spoedkosten: gepland werk toch binnen 24 uur. Komt bovenop de prijs van de klus.
  // Eigenaar 26-12-2026. Geldt niet voor een storing: die heeft het eerste-uurtarief.
  urgentSurcharge: 120,
  // Verschil tussen dag- en avondtarief (avondtoeslag op het eerste uur)
  eveningSurcharge: 25,

  // Backwards-compat alias (oude naam, zelfde bedrag als emergencyFirstHour)
  emergencyFrom: 120,
  stroomstoringFirstHour: 120,

  // Groepenkast: all-in richtprijzen; vaste prijs na foto- of schouwcontrole.
  groepenkastFrom: 695,
  groepenkastTo: 1095,
  groepenkastFullReplacementFrom: 695,
  groepenkast1Phase: 695,
  groepenkast3Phase: 845,
  groepenkast3PhaseExtended: 1095,
  groepenkastInduction: 149,
  groepenkastSolar: 129,
  groepenkastRcbo: 120,
  groepenkastSocket: 39,
  groepenkastBell: 49,
  groepenkastSurge: 169,
  groepenkastExtraGroupFrom: 275,
  // Extra groep bijplaatsen binnen een nieuwe groepenkast (all-in, per groep).
  groepenkastExtraGroup: 35,
  // Schouw ter plaatse, voor alle diensten — volledig verrekend bij akkoord.
  // Eigenaar 26-12-2026: € 90 incl. btw, geldig heel 2027 (regulier € 90 excl.
  // = € 108,90 incl.). Alleen bij speciaal langskomen. Eind 2027 nalopen.
  groepenkastSurvey: 90,
  // Perilex-stekker aansluiten op een bestaande, geschikte aansluiting. Eigenaar
  // 27-12-2026: vaste prijs € 125 incl. btw, geldig heel 2027, ook binnen 24 uur
  // (geen spoedkosten). Daarvoor € 145,20, met voorrang € 175,45. Eind 2027 nalopen.
  // VoltFix Booking controleert dit bedrag zelf: pas daar de prijs eerst aan, dan hier.
  perilexConnection: 125,
  // Merktoeslagen groepenkast. Nog niet zichtbaar in de aanvraagflow: de
  // merkkeuze wordt pas geactiveerd als UI, server, opslag en tests kloppen.
  groepenkastBrandVoltfix: 0,
  groepenkastBrandEaton: 45,
  groepenkastBrandAbbHaf: 85,
  // Meerprijs per merk in Sparky, incl. btw. ABB en AEG zitten in de gewone prijs.
  // Voorstel van 28-12-2026: de eigenaar bevestigt deze bedragen vóór activeren.
  groepenkastMerkEaton: 75,
  groepenkastMerkHager: 175,

  // Alleen de hoofdschakelaar één op één vervangen door een 4-polige (3-fase),
  // incl. materiaal en montage. Eigenaar 26-12-2026: klanten betalen in 2027
  // € 225 totaal incl. btw (regulier € 272,25 incl. btw). Na 2027 nalopen.
  mainSwitch4Pole: 225,

  // Laadpaal / EV
  laadpaal1PhaseFrom: 650,
  laadpaal3PhaseFrom: 895,
  laadpaalExtraGroupFrom: 275,

  // Elektrische keuring
  keuringWoningFrom: 195,
  keuringHerkeuringFrom: 95,
} as const;

// ---------------------------------------------------------------------------
// Tarieven van netbeheerder Liander (niet van VoltFix), incl. 21% btw, geldig
// vanaf 1 januari 2027. Bron: tarievenbladen "Eenmalige tarieven stroom 2027"
// en "Jaarlijkse netwerkkosten stroom 2027" op liander.nl. Jaarlijks nalopen.
// ---------------------------------------------------------------------------
export const lianderTariffs = {
  year: 2027,
  from1PhaseTo3Phase: 390.36,
  from3x25To3x35: 315.76,
  fuseToBreakerExtra: 364.68,
  yearlyUpTo3x25: 582.45,
  yearly3x35: 2451.95,
} as const;
/** Bedrag met centen: "€ 390,36". */
export const eurCentsNl = (n: number) =>
  `€ ${n.toFixed(2).replace(".", ",").replace(/\B(?=(\d{3})+(?=,))/g, ".")}`;

/** Amount with cents, English notation: "€390.36". */
export const eurCentsEn = (n: number) => `€${n.toFixed(2).replace(/\B(?=(\d{3})+(?=\.))/g, ",")}`;

// ---------------------------------------------------------------------------
// Format helpers — NL gebruikt "€ 120" (met spatie), EN "€120" (zonder spatie)
// ---------------------------------------------------------------------------
export const eurNl = (n: number) => `€ ${n}`;
export const eurEn = (n: number) => `€${n}`;
export const fromNl = (n: number) => `vanaf € ${n}`;
export const fromEn = (n: number) => `from €${n}`;
export const rangeNl = (a: number, b: number) => `€ ${a} – € ${b}`;
export const rangeEn = (a: number, b: number) => `€${a}–€${b}`;
export const perHourNl = (n: number) => `€ ${n} / uur`;
export const perHourEn = (n: number) => `€${n} / hour`;

// All-in eerste uur — vaste formulering voor uur-/spoedwerk
export const firstHourAllInNl = (n: number) => `€ ${n} eerste uur all-in`;
export const firstHourAllInEn = (n: number) => `€${n} first hour all-in`;

// Sublabels + vaste voetregels
export const allInSublabelNl = "eerste uur, all-in — voorrijden inbegrepen";
export const allInSublabelEn = "first hour, all-in — call-out included";
export const callOutIncludedNl = "Voorrijden is inbegrepen.";
export const callOutIncludedEn = "Call-out is included.";
export const firstHourNoteNl =
  "Het eerste uur staat vast, daarna rekenen we per 15 minuten.";
export const firstHourNoteEn =
  "The first hour is fixed, after that we bill per 15 minutes.";
export const vatConsumerNoteNl = "Alle bedragen incl. btw voor particulieren.";
export const vatConsumerNoteEn = "All amounts incl. VAT for consumers.";

// Kostenframing i.p.v. noodframing — expliciet dat spoed binnen kantooruren
// het normale storingstarief houdt, en dat het hogere tarief alleen de
// werkelijke loonkosten voor onze monteurs in de avond/nacht/weekend dekt.
export const emergencyOfficeHoursNoteNl =
  "Ook bij een spoedmelding binnen kantooruren rekenen we gewoon dit storingstarief — geen toeslag.";
export const emergencyOfficeHoursNoteEn =
  "Even for an emergency call during office hours we charge this normal fault rate — no surcharge.";
export const offHoursReasonNoteNl =
  "Na 18:00, in het weekend en op feestdagen — dit is het tarief dat we onze monteurs voor die uren betalen.";
export const offHoursReasonNoteEn =
  "After 18:00, at weekends and on public holidays — this is the rate we pay our engineers for those hours.";

// No-surprise belofte — expliciet blok, geen kleine lettertjes.
export const noSurprisePromiseNl = {
  title: "Nooit een verrassing op de factuur",
  body: "Loopt het uit of is er extra materiaal nodig? Dan stopt de monteur en hoort u eerst wat het extra kost. Pas daarna gaan we door.",
};
export const noSurprisePromiseEn = {
  title: "Never a surprise on the invoice",
  body: "If the job runs over or extra materials are needed, the engineer stops and tells you what the extra cost will be first. Only then do we continue.",
};


// ---------------------------------------------------------------------------
// Garantie — één bron voor alle garantieteksten (site, schema, llms.txt)
// ---------------------------------------------------------------------------
export const warranties = {
  materialsYears: 2,
  workmanshipMonths: 12,
  nl: {
    materials: "2 jaar fabrieksgarantie op geplaatste materialen",
    workmanship: "12 maanden garantie op het werk van onze monteurs",
    standard: "Alle werkzaamheden volgens NEN 1010 / NEN 3140",
    sentence:
      "2 jaar fabrieksgarantie op materialen en 12 maanden garantie op het werk uitgevoerd door onze monteurs. Alle werkzaamheden voldoen aan NEN 1010 / NEN 3140.",
    startNote: "Beide garanties starten op de installatiedatum.",
  },
  en: {
    materials: "2 year manufacturer warranty on installed materials",
    workmanship: "12 months warranty on work carried out by our engineers",
    standard: "All work to NEN 1010 / NEN 3140",
    sentence:
      "2 year manufacturer warranty on materials and 12 months warranty on the work carried out by our engineers. All work complies with NEN 1010 / NEN 3140.",
    startNote: "Both warranties start on the installation date.",
  },
} as const;

// ---------------------------------------------------------------------------
// Backwards-compat alias (bestaande imports)
// ---------------------------------------------------------------------------
export const servicePricing = {
  groepenkastFrom: prices.groepenkastFrom,
  groepenkastTo: prices.groepenkastTo,
  stroomstoringFirstHour: prices.stroomstoringFirstHour,
  hourly: prices.hourly,
  emergencyFrom: prices.emergencyFrom,
} as const;

// ---------------------------------------------------------------------------
// Tarieven & garantie-blok (gebruikt in <RatesTable /> en llms.txt)
// ---------------------------------------------------------------------------
export type RateItem = { label: string; price: string; note: string };
export type RatesContent = {
  title: string;
  intro: string;
  items: RateItem[];
  footnote: string;
};

export const ratesNl: RatesContent = {
  title: "Tarieven & garantie",
  intro:
    "Duidelijke tarieven voor onze elektricien in Amsterdam. U weet vooraf waar u aan toe bent.",
  items: [
    {
      label: "Uurtarief kantooruren",
      price: perHourNl(prices.hourly),
      note: "Ma–vr 08:00–18:00, incl. btw. Voorrijden inbegrepen in Amsterdam, Amstelveen, Diemen, Ouder-Amstel en Zaandam.",
    },
    {
      label: "Storing (ook spoed binnen kantooruren)",
      price: firstHourAllInNl(prices.emergencyFirstHour),
      note: `${emergencyOfficeHoursNoteNl} ${callOutIncludedNl} ${firstHourNoteNl}`,
    },
    {
      label: "Avond, nacht & weekend",
      price: firstHourAllInNl(prices.offHoursFirstHour),
      note: `${offHoursReasonNoteNl} ${callOutIncludedNl} ${firstHourNoteNl}`,
    },
    {
      label: "Garantie",
      price: "12 maanden op het werk",
      note: "12 maanden garantie op installatiewerk, 2 jaar fabrieksgarantie op geplaatste materialen.",
    },
  ],
  footnote: `${vatConsumerNoteNl} Vaste diensten (perilex, groepenkast) krijgen een vaste prijs vooraf.`,
};

export const ratesEn: RatesContent = {
  title: "Rates & warranty",
  intro:
    "Clear rates for our electrician in Amsterdam. You know where you stand up front.",

  items: [
    {
      label: "Hourly rate — office hours",
      price: perHourEn(prices.hourly),
      note: "Mon–Fri 08:00–18:00, incl. VAT. Call-out included in Amsterdam, Amstelveen, Diemen, Ouder-Amstel and Zaandam.",
    },
    {
      label: "Fault (incl. emergency in office hours)",
      price: firstHourAllInEn(prices.emergencyFirstHour),
      note: `${emergencyOfficeHoursNoteEn} ${callOutIncludedEn} ${firstHourNoteEn}`,
    },
    {
      label: "Evening, night & weekend",
      price: firstHourAllInEn(prices.offHoursFirstHour),
      note: `${offHoursReasonNoteEn} ${callOutIncludedEn} ${firstHourNoteEn}`,
    },
    {
      label: "Warranty",
      price: "12 months on labour",
      note: "12 months warranty on installation work, 2 year manufacturer warranty on installed materials.",
    },
  ],

  footnote: `${vatConsumerNoteEn} Fixed services (perilex, fuse box) get a fixed quote up front.`,
};
