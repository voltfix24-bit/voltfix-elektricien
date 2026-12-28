import type { Contact, Taal } from "./contract";
import { DIENSTEN } from "./diensten";
import type { Stand } from "./gesprek";
import { kastInvoer, kastRegels } from "./kast-route";
import { vraag as kastVraag } from "./kast";
import { leesMerk } from "./merk";
import { leesAntwoord, leesVoorkeur, naamVan } from "./werkbon";

/** Een langere tekst past niet in een link naar WhatsApp of mail. */
export const MAX_BERICHT = 1500;

/**
 * Wat de klant al invulde, als bericht aan kantoor. De klant ziet het eerst zelf in WhatsApp of
 * mail en verstuurt het zelf. Alleen wat er echt is: geen lege regels en geen "Weet ik niet".
 */
export function doorgeefBericht(
  g: Stand,
  taal: Taal,
  contact: Contact,
  fotos: number,
  bedrijf: string,
  /** De vraag waar de chatbot geen antwoord op had. */
  vraag = "",
): string {
  const nl = taal === "nl";
  const regels: [string, string][] = [];
  if (g.dienst) {
    const def = DIENSTEN[g.dienst];
    regels.push([nl ? "Klus" : "Job", def.naam[taal]]);
    if (g.kast && kastVraag(g.kast).soort === "overdracht") {
      regels.push(...kastRegels(kastInvoer(g.kast, ""), taal, true));
      if (g.merk) regels.push([nl ? "Merk" : "Brand", leesMerk(g.merk, taal)]);
    }
    for (const v of def.vragen) {
      const a = g.antwoorden[v.code];
      if (a && a.soort !== "foto" && g.klaar.includes(v.code))
        regels.push([naamVan(v)[taal], leesAntwoord(v, a, taal)]);
    }
    const extras = g.extras.flatMap((x) => {
      const naam = def.extras?.opties.find((o) => o.code === x)?.naam[taal];
      return naam ? [naam] : [];
    });
    if (extras.length) regels.push([nl ? "Erbij" : "Extras", extras.join(", ")]);
  }
  if (g.eigenWoorden.trim() && g.eigenWoorden.trim() !== vraag.trim())
    regels.push([nl ? "In mijn woorden" : "In my words", g.eigenWoorden.trim()]);
  if (g.voorkeur) regels.push([nl ? "Wanneer" : "When", leesVoorkeur(g.voorkeur, taal)]);
  const adres = [
    [contact.straat, contact.huisnummer].filter((x) => x.trim()).join(" "),
    [contact.postcode.toUpperCase(), contact.plaats].filter((x) => x.trim()).join(" "),
  ].filter(Boolean);
  if (contact.postcode.trim()) regels.push([nl ? "Adres" : "Address", adres.join(", ")]);
  if (contact.naam.trim()) regels.push([nl ? "Naam" : "Name", contact.naam.trim()]);
  if (contact.telefoon.trim()) regels.push([nl ? "Telefoon" : "Phone", contact.telefoon.trim()]);
  if (fotos)
    regels.push([
      nl ? "Foto's" : "Photos",
      nl ? "stuur ik mee in dit gesprek" : "I'll add them to this message",
    ]);
  const begin = nl ? `Hoi ${bedrijf},` : `Hi ${bedrijf},`;
  const eigen = vraag.trim()
    ? `${nl ? "Mijn vraag" : "My question"}: ${vraag.trim().slice(0, 500)}`
    : nl
      ? "Ik wil graag even overleggen."
      : "I'd like to talk this through.";
  const kop = [begin, "", eigen, ...(regels.length ? [""] : [])];
  let tekst = kop.join("\n");
  for (const [k, v] of regels) {
    const regel = `\n${k}: ${v.replace(/\s*\n\s*/g, ", ")}`;
    if (tekst.length + regel.length <= MAX_BERICHT) tekst += regel;
  }
  return tekst;
}
