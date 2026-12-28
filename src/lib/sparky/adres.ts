import { z } from "zod";
import { T, type Contact, type Tekst } from "./contract";

const GEBIED: [number, number, string][] = [
  [1000, 1109, "Amsterdam"],
  [1110, 1113, "Diemen"],
  [1114, 1115, "Duivendrecht"],
  [1180, 1189, "Amstelveen"],
  [1190, 1191, "Ouderkerk aan de Amstel"],
  [1380, 1384, "Weesp"],
  [1500, 1509, "Zaandam"],
];
export const schoonPostcode = (p: string) => p.toUpperCase().replace(/\s/g, "");
export const isPostcode = (p: string) => /^[1-9]\d{3}[A-Z]{2}$/.test(schoonPostcode(p));
/** Plaats binnen het vaste gebied, of null. */
export function plaatsInGebied(postcode: string): string | null {
  const n = parseInt(schoonPostcode(postcode), 10);
  return GEBIED.find(([van, tot]) => n >= van && n <= tot)?.[2] ?? null;
}

/* ---------- Controle van de gegevens ---------- */
export type Veld = "postcode" | "huisnummer" | "straat" | "plaats" | "naam" | "telefoon" | "email";
export const VELDEN: readonly Veld[] = [
  "postcode",
  "huisnummer",
  "straat",
  "plaats",
  "naam",
  "telefoon",
  "email",
];

export const schoonTelefoon = (x: string) => x.replace(/[^0-9+()\s-]/g, " ").trim();
export const contactSchema = {
  naam: z.string().trim().min(2).max(80),
  telefoon: z
    .string()
    .transform(schoonTelefoon)
    .pipe(
      z
        .string()
        .min(8)
        .max(20)
        .regex(/^[0-9+()\s-]+$/)
        .refine((x) => x.replace(/\D/g, "").length >= 10),
    ),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(120)
    .pipe(z.union([z.literal(""), z.string().email()])),
  postcode: z.string().transform(schoonPostcode).pipe(z.string().length(6).refine(isPostcode)),
  huisnummer: z.string().trim().min(1).max(18).regex(/^\d/),
  straat: z.string().trim().min(1).max(120),
  plaats: z.string().trim().min(1).max(80),
};
export type VeldFout = "te_kort" | "te_lang" | "vorm";
export function veldFout(veld: Veld, waarde: string): VeldFout | null {
  const r = contactSchema[veld].safeParse(waarde);
  if (r.success) return null;
  const code = r.error.issues[0].code;
  return code === "too_big"
    ? "te_lang"
    : code === "too_small" || (veld === "telefoon" && code === "custom")
      ? "te_kort"
      : "vorm";
}
export function keurVeld(veld: Veld, c: Contact): Tekst | null {
  const fout = veldFout(veld, c[veld]);
  if (!fout) return null;
  if (fout === "te_lang") return T("Dit veld is te lang.", "This field is too long.");
  const melding: Record<Veld, Tekst> = {
    postcode: T(
      "Vul 4 cijfers en 2 letters in, zoals 1053\u00a0MV.",
      "Enter 4 digits and 2 letters, like 1053\u00a0MV.",
    ),
    huisnummer: T(
      "Vul je huisnummer in, zoals 12 of 12A.",
      "Enter your house number, like 12 or 12A.",
    ),
    straat: T("Vul je straat in.", "Enter your street."),
    plaats: T("Vul je plaats in.", "Enter your city."),
    naam: T("Vul je naam in.", "Enter your name."),
    telefoon: T("Vul minstens 10 cijfers in.", "Enter at least 10 digits."),
    email: T(
      "Dit e-mailadres klopt niet. Je mag het ook leeg laten.",
      "This email address isn't right. You can also leave it empty.",
    ),
  };
  return melding[veld];
}
export const keurContact = (c: Contact): Partial<Record<Veld, Tekst>> =>
  Object.fromEntries(
    VELDEN.flatMap((v) => {
      const fout = keurVeld(v, c);
      return fout ? [[v, fout]] : [];
    }),
  );

/** Waar de bevestiging heen gaat. Dat hangt af van wat de klant zelf invulde. */
export function bevestigVia(c: Contact): Tekst {
  const mail = c.email.trim() !== "";
  if (c.whatsapp && mail) return T("WhatsApp en e-mail", "WhatsApp and email");
  if (c.whatsapp) return T("WhatsApp", "WhatsApp");
  if (mail) return T("E-mail", "Email");
  return T("Telefoon", "Phone");
}

/** Eén zoeker per formulier. Ook een onvolledig adres trekt de vorige zoekactie in. */
export function maakAdresZoeker(
  zoekAdres: import("./contract").SparkyDienst["zoekAdres"],
  wacht = 350,
) {
  type Antwoord = Awaited<ReturnType<typeof zoekAdres>>;
  let actief: AbortController | undefined;
  const cache = new Map<string, NonNullable<Antwoord>>();
  function stop() {
    actief?.abort();
    actief = undefined;
  }
  function zoek(postcode: string, huisnummer: string, toon: (adres: Antwoord) => void) {
    stop();
    const pc = schoonPostcode(postcode),
      nr = huisnummer.trim();
    if (veldFout("postcode", pc) || veldFout("huisnummer", nr)) return;
    const sleutel = pc + " " + nr;
    const bekend = cache.get(sleutel);
    if (bekend) return toon(bekend);
    actief = new AbortController();
    const { signal } = actief;
    const timer = setTimeout(async () => {
      const adres = await zoekAdres(pc, nr, signal).catch(() => null);
      if (signal.aborted) return;
      if (adres?.straat) cache.set(sleutel, adres);
      toon(adres);
    }, wacht);
    signal.addEventListener("abort", () => clearTimeout(timer), { once: true });
  }
  return { zoek, stop };
}
