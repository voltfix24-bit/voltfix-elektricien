import { z } from "zod";
import { bevestigVia, contactSchema } from "./adres";
import {
  diensten,
  kamers,
  leegContact,
  type Antwoord,
  type Contact,
  type Prijs,
  type Taal,
  type Vraag,
  type Voorkeur,
  type Werkbon,
} from "./contract";
import { DIENSTEN, isSchouw } from "./diensten";
import { vindGevaar } from "./gevaar";
import { APPARATEN } from "./huis";
import { leesInvoer } from "./kast";
import { isoDag, leesBlok, opMoment, overDagen, tijdblokken, vanIso } from "./moment";
import { prijsMetExtras } from "./prijs";
import { werkbonRegels } from "./werkbon";

/**
 * De controle van een aanvraag uit Sparky, op de server. De browser stuurt alleen codes en eigen
 * woorden. Bestaat een code niet, past een antwoord niet bij de vraag of klopt een bedrag niet
 * met de prijslijst, dan wordt er niets opgeslagen.
 */
const code = z.string().min(1).max(60);
const woorden = z.string().max(600);
const antwoordVorm = z.discriminatedUnion("soort", [
  z.strictObject({ soort: z.literal("keuze"), code, tekst: woorden.optional() }),
  z.strictObject({ soort: z.literal("meer"), codes: z.array(code).max(30) }),
  z.strictObject({
    soort: z.literal("aantal"),
    aantallen: z.record(code, z.number().int().min(0).max(99)),
  }),
  z.strictObject({
    soort: z.literal("huis"),
    alles: z.boolean(),
    plekken: z
      .array(
        z.strictObject({
          kamer: z.enum(kamers),
          alles: z.boolean(),
          apparaten: z.array(code).max(30),
          anders: woorden,
        }),
      )
      .max(kamers.length),
  }),
  z.strictObject({ soort: z.literal("tekst"), tekst: woorden }),
  z.strictObject({ soort: z.literal("foto"), overgeslagen: z.boolean() }),
]);
const prijsVorm = z.strictObject({
  vorm: z.enum(["eerste_uur", "vast", "vanaf", "per_uur", "richtprijs"]),
  regels: z
    .array(z.strictObject({ sleutel: code, aantal: z.number(), centen: z.number().int() }))
    .max(40),
  totaalCenten: z.number().int(),
});
const blok = z.enum(["08-10", "10-12", "12-14", "14-16", "16-18", "18-20", "overdag"]);
const werkbonVorm = z.strictObject({
  versie: z.literal(1),
  groepenkastV1: z.unknown().optional(),
  dienst: z.enum(diensten),
  dienstVersie: z.number().int(),
  taal: z.enum(["nl", "en"]),
  antwoorden: z.record(code, antwoordVorm),
  check: z
    .strictObject({
      vermoeden: code,
      antwoord: z.union([z.literal(0), z.literal(1), z.null()]),
    })
    .nullable(),
  extras: z.array(code).max(20),
  eigenWoorden: z.string().max(1000),
  voorkeur: z.discriminatedUnion("soort", [
    z.strictObject({ soort: z.literal("zsm") }),
    z.strictObject({ soort: z.literal("later") }),
    z.strictObject({
      soort: z.literal("datum"),
      datum: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      blok,
    }),
  ]),
  getoond: z.strictObject({
    route: z.enum(["monteur", "vaste_prijs", "offerte_op_afstand", "fotobeoordeling", "schouw"]),
    prijs: prijsVorm.nullable(),
  }),
  whatsapp: z.boolean(),
});
const pakket = z.strictObject({
  werkbon: werkbonVorm,
  adres: z.strictObject({
    straat: contactSchema.straat,
    huisnummer: contactSchema.huisnummer,
    plaats: contactSchema.plaats,
  }),
});
export type SparkyAdres = z.infer<typeof pakket>["adres"];

/** Waarom een aanvraag niet door mag. Vaste codes, de tekst staat in de chat. */
export type Weigering = "ongeldig" | "gevaar" | "vragen_gewijzigd" | "price_changed" | "moment";
export type GelezenAanvraag = { werkbon: Werkbon; adres: SparkyAdres };

/* ---------- Vorm en codes ---------- */
function past(v: Vraag, a: Antwoord): boolean {
  if (v.soort !== a.soort) return false;
  const kent = (x: string) => v.opties?.some((o) => o.code === x && !o.gevaar) ?? false;
  switch (a.soort) {
    case "keuze":
      return kent(a.code);
    case "meer":
      return a.codes.every(kent) && new Set(a.codes).size === a.codes.length;
    case "aantal":
      return Object.keys(a.aantallen).every(kent);
    case "huis":
      return a.plekken.every(
        (p) =>
          (v.huis?.kamers.includes(p.kamer) ?? false) &&
          p.apparaten.every((x) => Object.hasOwn(APPARATEN, x)),
      );
    default:
      return true;
  }
}
/** Alles wat de klant zelf typte. Daar gaat de gevaarregel nog een keer overheen. */
function eigenTekst(w: Werkbon): string[] {
  const kast = w.groepenkastV1;
  return [
    w.eigenWoorden,
    ...(kast ? [kast.opmerking] : []),
    ...Object.values(w.antwoorden).flatMap((a) =>
      a.soort === "tekst"
        ? [a.tekst]
        : a.soort === "keuze"
          ? [a.tekst ?? ""]
          : a.soort === "huis"
            ? a.plekken.map((p) => p.anders)
            : [],
    ),
  ];
}

/** Leest en controleert alles wat niet met de tijd verandert. */
export function leesAanvraag(
  ruw: string,
): { ok: true; aanvraag: GelezenAanvraag } | { ok: false; code: Weigering } {
  const nee = (c: Weigering) => ({ ok: false, code: c }) as const;
  if (ruw.length > 60_000) return nee("ongeldig");
  let json: unknown;
  try {
    json = JSON.parse(ruw);
  } catch {
    return nee("ongeldig");
  }
  const p = pakket.safeParse(json);
  if (!p.success) return nee("ongeldig");
  const { groepenkastV1, ...rest } = p.data.werkbon;
  const werkbon = rest as Werkbon;
  if (groepenkastV1 !== undefined) {
    if (werkbon.dienst !== "groepenkast") return nee("ongeldig");
    try {
      werkbon.groepenkastV1 = leesInvoer(groepenkastV1);
    } catch {
      return nee("ongeldig");
    }
  }
  if (eigenTekst(werkbon).some((x) => vindGevaar(x))) return nee("gevaar");
  return { ok: true, aanvraag: { werkbon, adres: p.data.adres } };
}

/* ---------- Vragenlijst, prijs en moment ---------- */
/** De klant tikt soms net voor en verstuurt net na een ander tarief. Zo lang geldt wat hij zag. */
const SPELING = 15 * 60_000;

function momentKan(w: Werkbon, nu: Date): boolean {
  if (w.voorkeur.soort !== "datum") return true;
  const { datum, blok: b } = w.voorkeur;
  if (isoDag(vanIso(datum)) !== datum || datum > overDagen(8 * 7, nu)) return false;
  return tijdblokken(w.dienst, datum, nu, isSchouw(w)).includes(b);
}
const plat = (p: Prijs | null) =>
  p && [p.vorm, p.totaalCenten, ...p.regels.map((r) => [r.sleutel, r.aantal, r.centen])].join("|");
function actueel(w: Werkbon, nu: Date) {
  const u = opMoment(DIENSTEN[w.dienst].uitkomst(w.antwoorden, nu), w.voorkeur);
  const prijs = w.groepenkastV1 ? null : prijsMetExtras(w, u);
  return { route: u.route, prijs };
}
export function nieuwePrijs(
  w: Werkbon,
  nu = new Date(),
): import("./contract").NieuwePrijs | undefined {
  const { route, prijs } = actueel(w, nu);
  if (route !== w.getoond.route || !prijs) return;
  return { vorm: prijs.vorm, totaalCenten: prijs.totaalCenten };
}
function prijsKlopt(w: Werkbon, nu: Date): boolean {
  const { route, prijs } = actueel(w, nu);
  return route === w.getoond.route && plat(prijs) === plat(w.getoond.prijs);
}
/** Klopt de aanvraag met de vragen, de prijzen en de agenda van nu? Null betekent ja. */
export function keurAanvraag(w: Werkbon, nu = new Date()): Weigering | null {
  const def = DIENSTEN[w.dienst];
  if (w.dienstVersie !== def.versie) return "vragen_gewijzigd";
  for (const [c, a] of Object.entries(w.antwoorden)) {
    const v = def.vragen.find((x) => x.code === c);
    if (!v || !past(v, a)) return "ongeldig";
  }
  if (!w.extras.every((x) => def.extras?.opties.some((o) => o.code === x))) return "ongeldig";
  const eerder = new Date(nu.getTime() - SPELING);
  if (!momentKan(w, nu) && !momentKan(w, eerder)) return "moment";
  if (!prijsKlopt(w, nu) && !prijsKlopt(w, eerder)) return "price_changed";
  return null;
}

/* ---------- Wat kantoor en de monteur krijgen ---------- */
/** De klussoort bepaalt ook de leadprijs, dus dezelfde namen als de andere formulieren. */
const KLUS: Partial<Record<Werkbon["dienst"], string>> = {
  storing: "Storing",
  groepenkast: "Groepenkast vervangen",
  perilex: "Perilex / kookaansluiting",
};
/** Deze regels gaan niet in de omschrijving: die staat ook in de groep voor monteurs. */
const PRIVE = new Set(["Adres", "Klant", "E-mail", "Dienst", "Voorkeur"]);

export function omschrijving(w: Werkbon, contact: Contact, fotos: number): string {
  const regels = werkbonRegels(
    w,
    contact,
    Array.from({ length: fotos }, (_, i) => ({ id: `${i}` })),
  )
    .filter(([k]) => !PRIVE.has(k))
    .map(([k, v]) => `${k}: ${v}`);
  const tekst = ["Aanvraag via Sparky", ...regels].join("\n");
  return tekst.length <= 2000 ? tekst : `${tekst.slice(0, 1960)}\n(Ingekort, zie de aanvraag)`;
}
/** Alleen een storing die zo snel mogelijk of vandaag moet is spoed. Niet wat er in de tekst staat. */
export const isSpoed = (w: Werkbon, nu = new Date()): boolean =>
  w.dienst === "storing" &&
  (w.voorkeur.soort === "zsm" ||
    (w.voorkeur.soort === "datum" && w.voorkeur.datum === overDagen(0, nu)));

const NOTITIE: Record<Voorkeur["soort"], string> = {
  zsm: "Zo snel mogelijk",
  later: "Later, geen haast",
  datum: "Voorkeur, nog te bevestigen",
};
/** De aanvraag in de velden van een gewone websiteaanvraag. */
export function alsAanvraag(
  { werkbon, adres }: GelezenAanvraag,
  klant: { naam: string; telefoon: string; email: string | null; postcode: string },
  fotos: number,
  nu = new Date(),
) {
  // Het vermoeden komt van de server, niet uit de browser.
  const c = DIENSTEN[werkbon.dienst].controle?.(werkbon.antwoorden);
  const zelfde = c && c.vermoeden === werkbon.check?.vermoeden;
  const w: Werkbon = {
    ...werkbon,
    check: c ? { vermoeden: c.vermoeden, antwoord: zelfde ? werkbon.check!.antwoord : null } : null,
  };
  const contact: Contact = {
    ...leegContact,
    ...adres,
    ...klant,
    email: klant.email ?? "",
    whatsapp: w.whatsapp,
  };
  const v = w.voorkeur;
  return {
    jobType: KLUS[w.dienst] ?? DIENSTEN[w.dienst].naam.nl,
    message: omschrijving(w, contact, fotos),
    appointmentDate: v.soort === "datum" ? v.datum : null,
    appointmentSlot: v.soort === "datum" ? leesBlok(v.blok, "nl") : null,
    appointmentNote: NOTITIE[v.soort],
    /** Vaste codes voor kantoor, zonder naam, telefoon, mail of adres. */
    opslag: {
      versie: 1,
      spoed: isSpoed(w, nu),
      bevestigVia: bevestigVia(contact).nl,
      werkbon: w,
    },
  };
}
export type SparkyOpslag = ReturnType<typeof alsAanvraag>["opslag"];

/** Leest de opgeslagen aanvraag terug. Niets als de aanvraag niet van Sparky komt. */
export function leesOpslag(antwoorden: unknown): SparkyOpslag | null {
  const s = (antwoorden as { sparky?: unknown } | null)?.sparky as SparkyOpslag | undefined;
  return s?.versie === 1 && s.werkbon && Object.hasOwn(DIENSTEN, s.werkbon.dienst) ? s : null;
}

/** Voor de bevestiging aan de klant: alleen wat hij zelf koos, in zijn eigen taal. */
export function voorKlant(w: Werkbon, taal: Taal) {
  const v = w.voorkeur;
  return {
    jobType: DIENSTEN[w.dienst].naam[taal],
    message: w.eigenWoorden || undefined,
    slot: v.soort === "datum" ? leesBlok(v.blok, taal) : undefined,
  };
}
