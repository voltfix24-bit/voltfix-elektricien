import type { Contact, Taal } from "./contract";
import { DIENSTEN } from "./diensten";
import type { Stand } from "./gesprek";
import { vindGevaar } from "./gevaar";
import type { Concept, Invoer } from "./kast";
import { kastRegels } from "./kast-route";
import { leesMerk } from "./merk";
import { leesAntwoord, leesVoorkeur, naamVan } from "./werkbon";

/** Een langere tekst past niet in een link naar WhatsApp of mail. */
export const MAX_BERICHT = 1500;

/** Ook een kast die nog niet af is: wat nog niet is gevraagd, telt als onbekend. */
function kastTotNu(k: Concept, taal: Taal): [string, string][] {
  const basis = { versie: 1 as const, opmerking: k.opmerking ?? "" };
  const lijsten = {
    groepen: k.groepen ?? null,
    existing: k.existing ?? null,
    now: k.now ?? null,
    later: k.later ?? null,
  };
  const i: Invoer =
    k.route === "zelf" && k.plan
      ? { ...basis, route: "zelf", plan: k.plan }
      : { ...basis, route: "hulp", ...lijsten };
  try {
    return kastRegels(i, taal, true);
  } catch {
    // Een ontwerp dat nog niet past heeft geen samenvatting. De rest gaat wel mee.
    return kastRegels({ ...basis, route: "hulp", ...lijsten }, taal, true);
  }
}

/**
 * Alles wat de klant zelf typte gaat vóór het doorgeven nog eens langs de vaste gevaarregel.
 * Naam en adres niet, net als op de server: Vonk, Brand en Rook zijn gewone achternamen.
 */
export function gevaarBijDoorgeven(g: Stand, vraag = "") {
  const k = g.kast;
  const apparaten = [
    ...(k?.plan?.devices ?? []),
    ...(k?.existing ?? []),
    ...(k?.now ?? []),
    ...(k?.later ?? []),
  ];
  const teksten = [
    vraag,
    g.eigenWoorden,
    k?.opmerking,
    ...apparaten.flatMap((d) => [d.name, d.model, d.detail]),
    ...Object.values(g.antwoorden).flatMap((a) =>
      a.soort === "tekst" || a.soort === "keuze"
        ? [a.tekst]
        : a.soort === "huis"
          ? a.plekken.map((p) => p.anders)
          : [],
    ),
  ];
  for (const x of teksten) {
    const gevaar = x ? vindGevaar(x) : null;
    if (gevaar) return gevaar;
  }
  return null;
}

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
    if (g.kast) {
      regels.push(...kastTotNu(g.kast, taal));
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
  if (contact.email.trim()) regels.push([nl ? "E-mail" : "Email", contact.email.trim()]);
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
  // Past het niet, dan worden de langste antwoorden korter. Er valt nooit stil een regel weg.
  const maak = (max: number) => {
    let ingekort = false;
    const lijst = regels.map(([k, v]) => {
      const waarde = v.replace(/\s*\n\s*/g, ", ");
      if (waarde.length <= max) return `${k}: ${waarde}`;
      ingekort = true;
      return `${k}: ${waarde.slice(0, max).replace(/[\uD800-\uDBFF]$/, "")}…`;
    });
    const slot = nl ? "(Lange antwoorden zijn ingekort.)" : "(Long answers were shortened.)";
    return [...kop, ...lijst, ...(ingekort ? ["", slot] : [])].join("\n");
  };
  for (const max of [1500, 700, 400, 250, 150, 100]) {
    const tekst = maak(max);
    if (tekst.length <= MAX_BERICHT) return tekst;
  }
  return maak(60);
}
