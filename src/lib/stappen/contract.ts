/**
 * Afspraak tussen browser, server, database en beheerscherm voor de stappenmeting:
 * welke stap van een aanvraag iemand ziet, afmaakt of verlaat. Los van Google en van
 * `ad_visit_pages`; de poging is nergens gekoppeld aan een aanvraag of bezoeker.
 *
 * Altijd: alleen de vaste codes hieronder. Nooit een antwoord, woord, prijs, postcode,
 * IP-adres of contactgegeven. Herkomst en apparaat alleen met toestemming voor analyse.
 */
export const FORMULIEREN = ["groepenkast", "perilex", "sparky"] as const;
export type Formulier = (typeof FORMULIEREN)[number];

export const SOORTEN = [
  /** De stap staat in beeld. */
  "getoond",
  /** De klant rondde de stap af en ging verder. */
  "voltooid",
  /** De server bevestigde de aanvraag. */
  "verzonden",
  /** Versturen lukte niet. */
  "fout",
  /** Formulier of chat dichtgedaan; heropenen op dezelfde pagina zet dezelfde poging voort. */
  "gesloten",
  /** De klant koos voor bellen, 112 of de netbeheerder. */
  "doorverwezen",
] as const;
export type Soort = (typeof SOORTEN)[number];

export const HERKOMSTEN = ["ads", "organic", "direct", "referral", "other_ads"] as const;
export type Herkomst = (typeof HERKOMSTEN)[number];
export const APPARATEN = ["mobile", "tablet", "desktop"] as const;
export type Apparaat = (typeof APPARATEN)[number];

export const PERIODES = [7, 30, 90] as const;
export type Periode = (typeof PERIODES)[number];

export type StapCijfers = {
  code: string;
  /** Unieke pogingen die deze stap zagen. */
  bereikt: number;
  /** Verder gegaan; bij de laatste stap: verzonden. */
  voltooid: number;
  /** Laatst geziene stap van een poging die is afgehaakt. */
  gestopt: number;
  mediaanSeconden: number | null;
};
export type FormulierCijfers = {
  formulier: Formulier;
  versie: string;
  gestart: number;
  verzonden: number;
  /** Niet verzonden of doorverwezen en 24 uur niets meer gebeurd. */
  afgehaakt: number;
  /** Nog geen 24 uur stil; telt nog niet als afgehaakt. */
  bezig: number;
  doorverwezen: number;
  /** Pogingen waarbij versturen minstens één keer mislukte. */
  metFout: number;
  /** Van start tot verzonden. */
  mediaanSeconden: number | null;
  /** In de volgorde van het formulier. */
  stappen: StapCijfers[];
  /** Op de dag van de start, vanaf de eerste meting; `verzonden` kan later gebeurd zijn. */
  perDag: { dag: string; gestart: number; verzonden: number }[];
  /** Alleen pogingen met toestemming; `null` = onbekend. */
  herkomst: { herkomst: Herkomst | null; gestart: number; verzonden: number }[];
  apparaat: { apparaat: Apparaat | null; gestart: number; verzonden: number }[];
};
export type StappenOverzicht = {
  /** False: opslaan staat uit of de tabel bestaat nog niet. */
  actief: boolean;
  /** Eerste meting ooit, zodat een korte meetperiode zichtbaar is. */
  eersteMeting: string | null;
  vanaf: string;
  tot: string;
  formulieren: FormulierCijfers[];
};
