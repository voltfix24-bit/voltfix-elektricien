import type { AttachmentCategory } from "@/lib/booking/attachments";

/** Types en codes van Sparky. Alleen vaste codes, teksten staan in de definities. */
export type Taal = "nl" | "en";
export type Tekst = { nl: string; en: string };
export const T = (nl: string, en: string): Tekst => ({ nl, en });

export const diensten = [
  "storing",
  "groepenkast",
  "perilex",
  "laadpaal",
  "keuken",
  "renovatie",
  "stopcontact_verlichting",
] as const;
export type Dienst = (typeof diensten)[number];

export const kamers = [
  "zolder",
  "slaapkamer",
  "badkamer",
  "woonkamer",
  "keuken",
  "washok",
  "meterkast",
  "buiten",
] as const;
export type Kamer = (typeof kamers)[number];
export const kamersBinnen = kamers.filter((k) => k !== "buiten");

export type Apparaat =
  | "kookplaat"
  | "oven"
  | "vaatwasser"
  | "quooker"
  | "afzuigkap"
  | "koelkast"
  | "wasmachine"
  | "droger"
  | "boiler"
  | "vloer"
  | "handdoek"
  | "ventilator"
  | "tv"
  | "dimmer"
  | "airco"
  | "cv"
  | "zon"
  | "tuinhuis"
  | "buitenlicht"
  | "buitenstop"
  | "laadpaal"
  | "deurbel"
  | "licht"
  | "stop"
  | "stops";

export type GevaarSoort =
  | "gas"
  | "rook"
  | "vonken"
  | "brandlucht"
  | "schok"
  | "water"
  | "hitte"
  | "overig";
export type FotoCategorie = AttachmentCategory;

export type Plek = { kamer: Kamer; alles: boolean; apparaten: Apparaat[]; anders: string };
export type Antwoord =
  | { soort: "keuze"; code: string; tekst?: string }
  | { soort: "meer"; codes: string[] }
  | { soort: "aantal"; aantallen: Record<string, number> }
  | { soort: "huis"; alles: boolean; plekken: Plek[] }
  | { soort: "tekst"; tekst: string }
  | { soort: "foto"; overgeslagen: boolean };
export type Antwoorden = Record<string, Antwoord>;

export type Optie = {
  code: string;
  naam: Tekst;
  /** Deze keuze stopt het gesprek. */
  gevaar?: GevaarSoort;
  /** Sluit de andere keuzes uit, zoals "Niets extra". */
  alleen?: boolean;
  /** Vraagt na het tikken om één korte aanvulling. */
  invul?: Tekst;
  tekening?: "een_fase" | "drie_fasen";
  /** Bedrag in hele euro's inclusief btw, uit pricing.ts. */
  prijs?: number;
};

export type Vraag = {
  code: string;
  titel: Tekst;
  uitleg?: Tekst;
  kort?: Tekst;
  soort: Antwoord["soort"];
  opties?: Optie[];
  huis?: { kamers: Kamer[]; apparaten: boolean; stand: "kapot" | "wens"; alles?: Tekst };
  fotos?: FotoCategorie[];
  voorbeeld?: "meterkast" | "typeplaatje" | "tekening";
  invoer?: Tekst;
  tonenAls?: (a: Antwoorden) => boolean;
};

export type Prijs = {
  vorm: "eerste_uur" | "vast" | "vanaf" | "per_uur" | "richtprijs";
  regels: { sleutel: string; aantal: number; centen: number }[];
  totaalCenten: number;
};
export type Route = "monteur" | "vaste_prijs" | "offerte_op_afstand" | "fotobeoordeling" | "schouw";
export type Uitkomst = {
  route: Route;
  titel: Tekst;
  prijs: Prijs | null;
  schouwprijs: Prijs | null;
  letOp: Tekst[];
};

export type Vermoeden =
  | "straat"
  | "lek"
  | "groep_uit"
  | "stop_doorgebrand"
  | "losse_draad"
  | "losse_verbinding"
  | "lamp"
  | "vocht_buiten"
  | "cv"
  | "zonnepanelen"
  | "apparaat_of_voeding"
  | "meten";
export type Controle = {
  vermoeden: Vermoeden;
  titel: Tekst;
  uitleg: Tekst;
  check: Tekst;
  antwoorden: [Tekst, Tekst];
  /** Bij het eerste antwoord is geen monteur nodig. */
  eersteLostOp: boolean;
  materiaal: string[];
};

export type DienstDefinitie = {
  dienst: Dienst;
  versie: number;
  naam: Tekst;
  vragen: Vraag[];
  controle?: (a: Antwoorden) => Controle | null;
  uitkomst: (a: Antwoorden, nu: Date) => Uitkomst;
  extras?: { titel: Tekst; opties: Optie[] };
};

export type Voorkeur =
  | { soort: "zsm" }
  | { soort: "later" }
  /** De datum is JJJJ-MM-DD op de klok van Amsterdam. */
  | { soort: "datum"; datum: string; blok: Tijdblok };
export type Tijdblok = "08-10" | "10-12" | "12-14" | "14-16" | "16-18" | "18-20" | "overdag";

export type Contact = {
  postcode: string;
  huisnummer: string;
  straat: string;
  plaats: string;
  naam: string;
  telefoon: string;
  /** Mag leeg blijven. Is het ingevuld, dan gaat de bevestiging daarheen. */
  email: string;
  whatsapp: boolean;
};
export const leegContact: Contact = {
  postcode: "",
  huisnummer: "",
  straat: "",
  plaats: "",
  naam: "",
  telefoon: "",
  email: "",
  whatsapp: false,
};

export type Werkbon = {
  groepenkastV1?: import("./kast").Invoer;
  versie: 1;
  dienst: Dienst;
  dienstVersie: number;
  taal: Taal;
  antwoorden: Antwoorden;
  check: { vermoeden: Vermoeden; antwoord: 0 | 1 | null } | null;
  extras: string[];
  eigenWoorden: string;
  voorkeur: Voorkeur;
  getoond: { route: Route; prijs: Prijs | null };
  whatsapp: boolean;
};

/** Een onderdeel dat Sparky zelf bij een antwoord zet. Alleen vaste soorten, met echte bedragen. */
export type Blok =
  | {
      soort: "prijzen";
      regels: { naam: Tekst; euro: number; vanaf: boolean; tekening?: Optie["tekening"] }[];
      /** Verschillende klussen: dan zegt een balkje om te vergelijken niets. */
      kaal?: boolean;
    }
  /** Prijzen naast elkaar, met een foto als volgende stap. De tekst van het antwoord staat onder de kop. */
  | {
      soort: "prijskaart";
      dienst: "groepenkast";
      kop: Tekst;
      kolommen: {
        naam: Tekst;
        euro: number;
        vanaf: boolean;
        tekening: "een_fase" | "drie_fasen";
      }[];
    }
  | { soort: "tijden"; overdag: number; daarbuiten: number }
  | { soort: "gebied"; plaatsen: string[] };

export type BerichtAntwoord =
  | { soort: "gevaar"; gevaar: GevaarSoort }
  | { soort: "dienst"; dienst: Dienst; ingevuld: Antwoorden }
  /** `pagina` is de pagina op de site waar dit staat, zodat de klant het kan nakijken. */
  | { soort: "antwoord"; tekst: string; blok?: Blok; pagina?: string }
  | { soort: "nagevraagd"; vraagId: string }
  /** Sparky weet dit niet en kan het niet navragen. Dan wijst hij naar een mens. */
  | { soort: "weet_niet" }
  | { soort: "reclame" };
export type KantoorVraag = { id: string; tekst: string; antwoord: string | null };

/** Wat een elektricien antwoordt als die op afstand meekijkt. */
export type Advies = {
  tekst: string;
  knoppen: [string, string];
  /** Bij de eerste knop is het opgelost. */
  eersteLostOp: boolean;
};

export type SparkyDienst = {
  /** Kan er nu iemand op afstand meekijken? Zonder deze functie biedt de chat dat niet aan. */
  kijkMee?(v: { antwoorden: Antwoorden; fotos: Foto[]; taal: Taal }): Promise<Advies>;
  bericht(v: {
    berichtId: string;
    tekst: string;
    taal: Taal;
    /** De klus waar het gesprek over gaat, zodat "wat kost dit?" klopt. */
    dienst?: Dienst;
  }): Promise<BerichtAntwoord>;
  /** Is hier een goedgekeurd antwoord op? Dan gaat dat voor op de vragen over een klus. */
  kent?(tekst: string, taal: Taal): boolean;
  /** Een vaste, goedgekeurde tekst. Zonder netwerk, want gevaar kan niet wachten. */
  vast?(id: string, taal: Taal): string | null;
  /** Een vraag aan kantoor, met het antwoord in de chat. Zonder deze functie wijst de chat naar bellen en WhatsApp. */
  vraag?(v: { vraagId: string; tekst: string; taal: Taal; kenmerk?: string }): Promise<void>;
  /** Meldt de vragen aan kantoor, nu en bij elke wijziging. Geeft een stopfunctie terug. */
  volgVragen(bij: (vragen: KantoorVraag[]) => void): () => void;
  sluit(): Promise<void>;
  /**
   * Alleen `ok` met een `aanvraagId` betekent: aanvraag ontvangen. Komt er geen antwoord, dan gooit
   * dit een fout en is niet bekend of de aanvraag er is. Nog eens sturen met dezelfde idempotencyKey geeft
   * dan dezelfde aanvraag terug, nooit een tweede.
   */
  verstuur(a: {
    werkbon: Werkbon;
    contact: Contact;
    fotos: Foto[];
    idempotencyKey: string;
    selectie?: import("@/lib/booking/attachments").AttachmentChoice[];
    fotoVoortgang?: (klaar: number, totaal: number) => void;
    /** Synchroon vlak voor de aanvraag. Een verlopen voorbereiding mag niet meer posten. */
    voorPost?: (selectie: import("@/lib/booking/attachments").AttachmentChoice[]) => boolean;
  }): Promise<
    /** `bewaard`: opgeslagen voor kantoor, maar nog zonder nummer. */
    | { ok: true; aanvraagId: string | null; bewaard?: boolean }
    | { ok: false; code: string; fotoId?: string; nieuwePrijs?: NieuwePrijs }
  >;
  /** Hoelang de chat wacht op `verstuur`. Zonder waarde 30 seconden. Foto's sturen duurt langer. */
  geduld?: number;
  zoekAdres(
    postcode: string,
    huisnummer: string,
    signal?: AbortSignal,
  ): Promise<{ straat: string; plaats: string } | null>;
};
export type NieuwePrijs = Pick<Prijs, "vorm" | "totaalCenten">;
export type Foto = {
  id: string;
  url: string;
  naam: string;
  categorie: FotoCategorie;
  bestand: File;
  pdf: boolean;
};
