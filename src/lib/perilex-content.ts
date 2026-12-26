import type { GroupLocale } from '@/lib/groepenkast';
import {
  derivePerilexBookingResult,
  perilexMoney,
  perilexReviewNote,
  type PerilexAnswers,
  type PerilexBookingResult,
  type PerilexPriceStatus,
} from '@/lib/booking/perilex-routing';
import { vatFromExVat } from '@/lib/booking/money';
import { perilexCatalog, type PerilexPriceRuleId } from '@/lib/booking/pricing-catalog';

/**
 * Inhoud en CTA-matrix van de publieke Perilexpagina (fase 6).
 *
 * Regel: deze module bevat GEEN bedragen. Alle prijzen komen uit
 * `perilexCatalog` (netto, excl. btw). De publieke consumentenweergave rekent
 * daar met het catalogus-btw-tarief een bedrag incl. btw van; de nettobedragen
 * in catalogus, aanvraag, administratie en tracking blijven ongewijzigd.
 * De routebeslissing blijft `derivePerilexBookingResult` — hier staat alleen
 * met welke antwoorden een knop de flow opent.
 */

export type PerilexCtaId =
  | 'hero_primary'
  | 'hero_assess'
  | 'card_connect_existing'
  | 'card_unsure'
  | 'card_new_installation'
  | 'card_kitchen'
  | 'rate_standard'
  | 'rate_priority'
  | 'rate_survey'
  | 'closing_primary';

/** `pending` = de klant kiest nog; er wordt geen bedrag beloofd. */
export type PerilexCtaPriceStatus = PerilexPriceStatus | 'pending';

export type PerilexCta = {
  id: PerilexCtaId;
  /** Positie op de pagina; gaat mee als bronpositie in analytics. */
  position: string;
  /** Uitsluitend de werkelijk gekozen intentie — nooit meer dan de klant zei. */
  answers: Partial<PerilexAnswers>;
  priceStatus: PerilexCtaPriceStatus;
  priceRuleId: PerilexPriceRuleId | null;
  nl: string;
  en: string;
};

export const perilexCtas: readonly PerilexCta[] = [
  {
    id: 'hero_primary',
    position: 'hero',
    answers: {},
    priceStatus: 'pending',
    priceRuleId: null,
    nl: 'Vraag aansluiting aan',
    en: 'Request a connection',
  },
  {
    id: 'hero_assess',
    position: 'hero',
    answers: { intent: 'unsure', reviewChoice: 'photo_review' },
    priceStatus: 'review_needed',
    priceRuleId: null,
    nl: 'Laat je aansluiting gratis beoordelen',
    en: 'Have your connection assessed for free',
  },
  {
    id: 'card_connect_existing',
    position: 'situations',
    answers: { intent: 'connect_existing' },
    priceStatus: 'pending',
    priceRuleId: null,
    nl: 'Apparaat aansluiten',
    en: 'Connect my appliance',
  },
  {
    id: 'card_unsure',
    position: 'situations',
    answers: { intent: 'unsure', reviewChoice: 'photo_review' },
    priceStatus: 'review_needed',
    priceRuleId: null,
    nl: 'Laat je aansluiting gratis beoordelen',
    en: 'Have your connection assessed for free',
  },
  {
    id: 'card_new_installation',
    position: 'situations',
    answers: { intent: 'new_installation' },
    priceStatus: 'pending',
    priceRuleId: null,
    nl: 'Vraag beoordeling en offerte aan',
    en: 'Request an assessment and quote',
  },
  {
    id: 'card_kitchen',
    position: 'situations',
    answers: { intent: 'kitchen_renovation' },
    priceStatus: 'pending',
    priceRuleId: null,
    nl: 'Keukenplan laten bekijken',
    en: 'Have my kitchen plan reviewed',
  },
  {
    id: 'rate_standard',
    position: 'rates',
    answers: { intent: 'connect_existing', urgency: 'standard' },
    priceStatus: 'pending',
    priceRuleId: null,
    nl: 'Vraag aansluiting aan',
    en: 'Request a connection',
  },
  {
    id: 'rate_priority',
    position: 'rates',
    answers: { intent: 'connect_existing', urgency: 'priority_24h' },
    priceStatus: 'pending',
    priceRuleId: null,
    nl: 'Vraag voorrang aan',
    en: 'Request priority',
  },
  {
    id: 'rate_survey',
    position: 'rates',
    answers: { intent: 'unsure', reviewChoice: 'site_survey' },
    priceStatus: 'fixed',
    priceRuleId: 'site_survey',
    nl: 'Plan een schouw',
    en: 'Book a site visit',
  },
  {
    id: 'closing_primary',
    position: 'closing',
    answers: {},
    priceStatus: 'pending',
    priceRuleId: null,
    nl: 'Vraag aansluiting aan',
    en: 'Request a connection',
  },
] as const;

export function perilexCta(id: PerilexCtaId): PerilexCta {
  const found = perilexCtas.find(cta => cta.id === id);
  if (!found) throw new Error(`onbekende perilex-CTA: ${id}`);
  return found;
}

export const ctaLabel = (id: PerilexCtaId, lang: GroupLocale): string => perilexCta(id)[lang === 'en' ? 'en' : 'nl'];

/**
 * Prijsstatus die de knop werkelijk oplevert, berekend met dezelfde
 * beslisfunctie als de flow. `pending` wanneer de klant nog moet kiezen.
 */
export function resolvedCtaPriceStatus(id: PerilexCtaId): PerilexCtaPriceStatus {
  const result = derivePerilexBookingResult({
    intent: null,
    ...perilexCta(id).answers,
  } as PerilexAnswers);
  return result.complete ? result.priceStatus : 'pending';
}

/* -------------------------------------------------------------------------- */
/* Bedragen (altijd uit de catalogus; netto excl. btw, publiek incl. btw)      */
/* -------------------------------------------------------------------------- */

/** Consumentenweergave: nettobedrag + btw als "€145,20 incl. btw" / "€145.20 incl. VAT"; hele euro's zonder centen. */
export function perilexConsumerMoney(amountExVatCents: number, lang: GroupLocale): string {
  const inc = amountExVatCents + vatFromExVat(amountExVatCents, perilexCatalog.vatRateBps);
  const euros = Math.floor(inc / 100);
  if (inc % 100 === 0) return lang === 'en' ? `€${euros} incl. VAT` : `€${euros} incl. btw`;
  const cents = String(inc % 100).padStart(2, '0');
  return lang === 'en' ? `€${euros}.${cents} incl. VAT` : `€${euros},${cents} incl. btw`;
}

export const perilexConsumerAmount = (ruleId: PerilexPriceRuleId, lang: GroupLocale): string =>
  perilexConsumerMoney(perilexCatalog.rules[ruleId].amountExVatCents, lang);

/** Bedrag incl. btw in euro's — voor structured data, gelijk aan de zichtbare prijs. */
export function perilexAmountIncVatEur(ruleId: PerilexPriceRuleId): number {
  const ex = perilexCatalog.rules[ruleId].amountExVatCents;
  return (ex + vatFromExVat(ex, perilexCatalog.vatRateBps)) / 100;
}

/**
 * Zichtbaar prijslabel in het aanvraagvenster (incl. btw). Zelfde beslissing
 * als `perilexStatusLabel`; dat nettolabel blijft de waarde voor events.
 */
export function perilexConsumerStatusLabel(result: PerilexBookingResult, lang: GroupLocale): string {
  const en = lang === 'en';
  if (!result.complete) return en ? 'Price follows' : 'Prijs volgt';
  if (result.safety) return en ? 'Call VoltFix' : 'Bel VoltFix';
  if (result.priceStatus === 'fixed' && result.amountExVatCents !== null) {
    const amount = perilexConsumerMoney(result.amountExVatCents, lang);
    return result.priceRuleId === 'site_survey' ? `${en ? 'Survey' : 'Schouw'} ${amount}` : amount;
  }
  return perilexReviewNote[en ? 'en' : 'nl'];
}

export const perilexAmount = (ruleId: PerilexPriceRuleId, lang: GroupLocale): string =>
  perilexMoney(perilexCatalog.rules[ruleId].amountExVatCents, lang);

/** Bedragen in hele euro's — voor structured data. */
export const perilexAmountEur = (ruleId: PerilexPriceRuleId): number =>
  perilexCatalog.rules[ruleId].amountExVatCents / 100;

export const perilexAvailabilityLine = {
  nl: 'We bevestigen het beschikbare moment nadat we je situatie hebben beoordeeld.',
  en: 'We confirm the available time after assessing your situation.',
} as const;

export const perilexHeroConditionLine = {
  nl: 'Bij een bestaande, geschikte Perilex-wandcontactdoos én een werkende, geschikte kookgroep.',
  en: 'With an existing, suitable Perilex socket and a working, suitable cooking circuit.',
} as const;

/** Wat de standaardklus omvat — publieke pagina. */
export const perilexStandardScope = {
  nl: 'Inclusief voorrijden, aansluiten en testen. Stekker en aansluitkabel niet inbegrepen.',
  en: 'Includes call-out, connecting and testing. Plug and connection cable not included.',
} as const;

/** Een knop start een aanvraag; geen gegarandeerde boeking of beschikbaarheid. */
export const perilexRequestNote = {
  nl: 'Je doet een aanvraag, geen definitieve boeking. We bevestigen het beschikbare moment nadat we je situatie hebben beoordeeld.',
  en: 'You send a request, not a confirmed booking. We confirm the available time after assessing your situation.',
} as const;

export const perilexPriorityLine = (lang: GroupLocale): string => {
  const priority = perilexConsumerAmount('existing_connection_priority_24h', lang);
  return lang === 'en'
    ? `Priority within 24 hours: ${priority} in total for the same job. Not a surcharge on top of the standard rate, only when we confirm availability and never guaranteed.`
    : `Met voorrang binnen 24 uur: ${priority} totaal voor dezelfde klus. Geen toeslag bovenop het standaardtarief, alleen bij bevestigde beschikbaarheid en nooit gegarandeerd.`;
};

export const perilexConnectionTerms = {
  nl: 'Inclusief voorrijkosten. Exclusief Perilex-stekker en aansluitkabel.',
  en: 'Travel costs included. Perilex plug and connection cable not included.',
} as const;

/* -------------------------------------------------------------------------- */
/* Herkenbare situaties                                                        */
/* -------------------------------------------------------------------------- */

type PerilexSituationCopy = { title: string; body: string; step: string; checklist?: readonly string[] };

export type PerilexSituation = {
  ctaId: PerilexCtaId;
  /** De drie primaire situaties; het keukenplan blijft een aparte keuze eronder. */
  primary: boolean;
  nl: PerilexSituationCopy;
  en: PerilexSituationCopy;
};

export const perilexSituations: readonly PerilexSituation[] = [
  {
    ctaId: 'card_connect_existing',
    primary: true,
    nl: {
      title: 'Geschikte Perilex-wandcontactdoos én werkende kookgroep aanwezig',
      body: 'De standaardklus. Wij controleren de aansluiting, monteren je aanwezige stekker en aansluitkabel volgens het schema van de fabrikant en testen het geheel.',
      step: 'Je hoeft zelf niets open te maken of op te meten.',
    },
    en: {
      title: 'Suitable Perilex socket and a working cooking circuit in place',
      body: 'The standard job. We check the connection, fit your existing plug and connection cable to the manufacturer\u2019s diagram and test everything.',
      step: 'You do not need to open or measure anything yourself.',
    },
  },
  {
    ctaId: 'card_unsure',
    primary: true,
    nl: {
      title: 'Twijfel of apparaat en aansluiting samen passen',
      body: 'Laat je aansluiting gratis beoordelen. De vorm van een stopcontact zegt niets over hoe het is aangesloten. Dit helpt ons, maar is niet verplicht:',
      checklist: [
        'Foto van de zichtbare wandcontactdoos',
        'Foto van de buitenkant (bedienzijde) van de groepenkast, zonder iets open te maken',
        'Foto van het typeplaatje of het modelnummer van je apparaat',
      ],
      step: 'Beoordelen op basis van foto\u2019s of modelgegevens kost niets. Is een bezoek nodig, dan is dat een aparte keuze die je zelf expliciet maakt.',
    },
    en: {
      title: 'Not sure whether appliance and connection match',
      body: 'Have your connection assessed for free. The shape of a socket says nothing about how it is wired. This helps us, but is not required:',
      checklist: [
        'Photo of the visible wall socket',
        'Photo of the outside (operating side) of the fuse box, without opening anything',
        'Photo of the rating plate or the model number of your appliance',
      ],
      step: 'An assessment from photos or model details costs nothing. If a visit is needed, that is a separate choice you make explicitly.',
    },
  },
  {
    ctaId: 'card_new_installation',
    primary: true,
    nl: {
      title: 'Geen aansluitpunt, of een nieuwe kookgroep of kabel nodig',
      body: 'Bijvoorbeeld bij de overstap van gas naar inductie. Wij beoordelen de meterkast, de kabelroute en het benodigde aansluitpunt. Voor dit werk geldt geen vast bedrag.',
      step: 'Je krijgt na de beoordeling een aparte offerte voor het complete werk.',
    },
    en: {
      title: 'No connection point, or a new cooking circuit or cable needed',
      body: 'For example when moving from gas to induction. We assess the consumer unit, the cable route and the connection point needed. There is no fixed price for this work.',
      step: 'After the assessment you receive a separate quote for the complete job.',
    },
  },
  {
    ctaId: 'card_kitchen',
    primary: false,
    nl: {
      title: 'Nieuwe keuken met een installatietekening',
      body: 'Stuur de tekening of het installatieplan van je keukenleverancier mee. Wij lopen de kookaansluiting, de groepen en de posities na, zodat de elektra klaar is voordat de keuken geplaatst wordt.',
      step: 'Laat je keukenplan bekijken; een tekening (PDF of foto) mag mee.',
    },
    en: {
      title: 'A new kitchen with an installation drawing',
      body: 'Send the drawing or installation plan from your kitchen supplier. We check the cooking connection, the circuits and the positions, so the electrics are ready before the kitchen is fitted.',
      step: 'Have your kitchen plan reviewed \u2014 a drawing (PDF or photo) can be added.',
    },
  },
] as const;

/* -------------------------------------------------------------------------- */
/* Werkwijze                                                                   */
/* -------------------------------------------------------------------------- */

export const perilexSteps = {
  nl: [
    ['01', 'Je situatie doorgeven', 'Je kiest wat er speelt en laat je gegevens achter. Foto\u2019s en modelgegevens mogen \u2014 ze zijn niet verplicht en kunnen later of op locatie.'],
    ['02', 'Beoordeling door een elektricien', 'Wij kijken naar de aansluiting, de groep en het fabrikantschema van je apparaat. Je hoort wat er nodig is en wat het kost voordat we langskomen.'],
    ['03', 'Aansluiten en testen', 'We sluiten je apparaat aan, controleren de beveiliging en testen de werking. Wijkt de situatie af, dan hoor je dat eerst \u2014 niet achteraf op de factuur.'],
  ],
  en: [
    ['01', 'Tell us your situation', 'You choose what applies and leave your details. Photos and model details are welcome \u2014 they are optional and can follow later or on site.'],
    ['02', 'Assessment by an electrician', 'We look at the connection, the circuit and your appliance\u2019s manufacturer diagram. You hear what is needed and what it costs before we come out.'],
    ['03', 'Connect and test', 'We connect your appliance, check the protective device and test it. If the situation differs, you hear it first \u2014 not afterwards on the invoice.'],
  ],
} as const;

/* -------------------------------------------------------------------------- */
/* Veelgestelde vragen                                                         */
/* -------------------------------------------------------------------------- */

export function perilexFaqs(lang: GroupLocale): { q: string; a: string }[] {
  const standard = `${perilexConsumerAmount('existing_connection_standard', lang)} (${perilexAmount('existing_connection_standard', lang)})`;
  const priority = perilexConsumerAmount('existing_connection_priority_24h', lang);
  const survey = perilexConsumerAmount('site_survey', lang);
  if (lang === 'en') {
    return [
      { q: 'What does connecting a Perilex plug cost?', a: `The fixed connection rate is ${standard}. It applies when a suitable Perilex socket and a working, suitable cooking circuit are already in place. Travel costs are included, as are connecting and testing. The Perilex plug and connection cable are not included. If a new cable, circuit, socket, consumer unit alteration or building work is needed, we assess the job and quote for it.` },
      { q: 'What is the difference with installing a new socket?', a: 'The fixed connection rate covers fitting your existing plug and connection cable to an existing, suitable connection point. The plug and connection cable themselves are not included. A new socket means new cabling from the consumer unit, a protective device and mounting work. That is quoted separately.' },
      { q: 'Should I have the connection checked for a new hob?', a: 'Yes, when you do not know how the existing point is wired. The shape of a Perilex socket does not prove how many phases are connected or which appliance it suits. We check the wiring, the circuit and the manufacturer diagram.' },
      { q: 'We are moving from gas to induction. What is needed?', a: 'A cooking connection has to be created: a cable from the consumer unit, a suitable circuit with its own protective device and a connection point in the kitchen. We assess the situation and quote for the whole job.' },
      { q: 'We have a new kitchen and a drawing. Can you use it?', a: 'Yes. Send the installation drawing or plan (PDF or photo) with your request. We check the cooking connection and the positions against your actual installation before the kitchen is fitted.' },
      { q: 'Single phase, cooking circuit, three phase \u2014 what is the difference?', a: 'Single phase means one live conductor comes into your home; three phase means three. A cooking circuit is a separate, heavier circuit for the kitchen and can also exist on a single-phase installation. How many phases a Perilex point actually uses depends on the wiring, not on the shape of the socket.' },
      { q: 'When is a new circuit needed?', a: 'When there is no separate cooking circuit, when the existing circuit is too light for the appliance, or when the consumer unit has no free space. This follows from the manufacturer diagram and the installation on site, not from the wattage alone.' },
      { q: 'Do I need to send photos now?', a: 'No. Photos are optional with your first request. What helps: a photo of the visible wall socket, a photo of the outside of the fuse box without opening anything, and the rating plate or model number of your appliance. Assessing them is free, and we can also check everything during the follow-up call or on site.' },
      { q: 'What does the site visit cost and is it deducted?', a: `A site visit with advice costs ${survey}. You only pay this when we make a special trip; if we are already working in your home, we look at other work for free. It is deducted in full from the final invoice, only when VoltFix carries out the quoted work. You only book it when you explicitly choose it.` },
      { q: 'How quickly can you come out?', a: `We confirm availability after assessing your situation. ${priority} is the total rate for the same straightforward job with priority within 24 hours, and only after we have confirmed availability; it is never guaranteed. It is not a surcharge on top of the standard rate.` },
      { q: 'Do you also connect ovens and cookers?', a: 'Yes. Built-in ovens, freestanding cookers and hobs are connected to the correct connection point and circuit, following the manufacturer diagram.' },
      { q: 'Do you work for businesses as well as households?', a: 'Yes. We connect cooking appliances for households and for business premises in Amsterdam and the surrounding area.' },
    ];
  }
  return [
    { q: 'Wat kost het aansluiten van een Perilex-stekker?', a: `Het vaste aansluittarief is ${standard}. Dat geldt bij een bestaande, geschikte Perilex-wandcontactdoos én een werkende, geschikte kookgroep. Voorrijkosten zijn inbegrepen, net als aansluiten en testen. De Perilex-stekker en aansluitkabel zijn niet inbegrepen. Is een nieuwe kabel, groep, wandcontactdoos, groepenkastaanpassing of bouwkundig werk nodig, dan beoordelen en offreren we de klus.` },
    { q: 'Wat is het verschil met een nieuw stopcontact aanleggen?', a: 'Het vaste aansluittarief omvat het monteren van je aanwezige stekker en aansluitkabel op een bestaand, geschikt aansluitpunt. De stekker en aansluitkabel zelf zijn niet inbegrepen. Een nieuw stopcontact betekent nieuwe bekabeling vanuit de groepenkast, een beveiliging en montagewerk. Dat wordt apart geoffreerd.' },
    { q: 'Moet ik de aansluiting laten controleren bij een nieuwe kookplaat?', a: 'Ja, als je niet weet hoe het bestaande punt is aangesloten. De vorm van een Perilex-stopcontact bewijst niet hoeveel fasen er zijn aangesloten of welk apparaat erop past. Wij controleren de bedrading, de groep en het fabrikantschema.' },
    { q: 'We gaan van gas naar inductie. Wat is er nodig?', a: 'Er moet een kookaansluiting worden gemaakt: een kabel vanuit de groepenkast, een geschikte groep met eigen beveiliging en een aansluitpunt in de keuken. Wij beoordelen de situatie en offreren het complete werk.' },
    { q: 'We hebben een nieuwe keuken en een tekening. Kunnen jullie daarmee werken?', a: 'Ja. Stuur de installatietekening of het plan (PDF of foto) mee met je aanvraag. Wij lopen de kookaansluiting en de posities na tegen je werkelijke installatie, vóórdat de keuken geplaatst wordt.' },
    { q: '1-fase, kookgroep en 3-fase \u2014 wat is het verschil?', a: 'Bij 1-fase komt er \u00e9\u00e9n spanningvoerende ader je woning binnen, bij 3-fase drie. Een kookgroep is een aparte, zwaardere groep voor de keuken en kan ook op een eenfase-installatie voorkomen. Hoeveel fasen een Perilexpunt werkelijk gebruikt, hangt af van de bedrading \u2014 niet van de vorm van het stopcontact.' },
    { q: 'Wanneer is een nieuwe groep nodig?', a: 'Als er geen aparte kookgroep is, als de bestaande groep te licht is voor het apparaat, of als er geen ruimte vrij is in de groepenkast. Dat volgt uit het fabrikantschema en de installatie ter plaatse, niet uit het wattage alleen.' },
    { q: 'Moet ik nu al foto\u2019s sturen?', a: 'Nee. Foto\u2019s zijn optioneel bij je eerste aanvraag. Wat helpt: een foto van de zichtbare wandcontactdoos, een foto van de buitenkant van de groepenkast zonder iets open te maken, en het typeplaatje of modelnummer van je apparaat. Het beoordelen daarvan is gratis, en we kunnen alles ook in de opvolging of op locatie controleren.' },
    { q: 'Wat kost een schouw en wordt die verrekend?', a: `Een schouw met advies op locatie kost ${survey}. Je betaalt dit alleen als we er speciaal voor langskomen; zijn we al bij je aan het werk, dan kijken we gratis mee naar ander werk. Dat bedrag wordt volledig verrekend op de eindfactuur, alleen wanneer VoltFix de geoffreerde werkzaamheden uitvoert. Je boekt de schouw alleen als je daar zelf expliciet voor kiest.` },
    { q: 'Hoe snel kunnen jullie komen?', a: `We bevestigen de beschikbaarheid nadat we je situatie hebben beoordeeld. ${priority} is het totale tarief voor dezelfde eenvoudige klus met voorrang binnen 24 uur, en alleen na bevestigde beschikbaarheid; voorrang is nooit gegarandeerd. Het is dus geen toeslag bovenop het standaardtarief.` },
    { q: 'Sluiten jullie ook ovens en fornuizen aan?', a: 'Ja. Inbouwovens, vrijstaande fornuizen en kookplaten sluiten we aan op het juiste aansluitpunt en de juiste groep, volgens het schema van de fabrikant.' },
    { q: 'Werken jullie ook voor bedrijven?', a: 'Ja. We sluiten kookapparatuur aan voor particulieren en voor bedrijfsruimtes in Amsterdam en omgeving.' },
  ];
}
