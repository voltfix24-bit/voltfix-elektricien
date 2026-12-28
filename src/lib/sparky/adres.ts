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
const cijfers = (x: string) => x.replace(/\D/g, "");
/** Wat er mis is met één veld, of null. */
export function keurVeld(veld: Veld, c: Contact): Tekst | null {
  const waarde = c[veld].trim();
  switch (veld) {
    case "postcode":
      return isPostcode(waarde)
        ? null
        : T(
            "Vul 4 cijfers en 2 letters in, zoals 1053\u00a0MV.",
            "Enter 4 digits and 2 letters, like 1053\u00a0MV.",
          );
    case "huisnummer":
      return /^\d/.test(waarde)
        ? null
        : T("Vul je huisnummer in, zoals 12 of 12A.", "Enter your house number, like 12 or 12A.");
    case "straat":
      return waarde ? null : T("Vul je straat in.", "Enter your street.");
    case "plaats":
      return waarde ? null : T("Vul je plaats in.", "Enter your city.");
    case "naam":
      return waarde.length > 1 ? null : T("Vul je naam in.", "Enter your name.");
    case "telefoon":
      return cijfers(waarde).length >= 10
        ? null
        : T("Vul minstens 10 cijfers in.", "Enter at least 10 digits.");
    case "email":
      return !waarde || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(waarde)
        ? null
        : T(
            "Dit e-mailadres klopt niet. Je mag het ook leeg laten.",
            "This email address isn't right. You can also leave it empty.",
          );
  }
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
