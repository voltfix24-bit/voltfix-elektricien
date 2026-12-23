import type { Antwoord, Contact, Foto, Taal, Vraag, Voorkeur, Werkbon } from "./contract";
import { DIENSTEN } from "./diensten";
import { APPARATEN, KAMERS } from "./huis";
import { bedrag } from "./tarief";

export const ROUTE = {
  monteur: "Monteur inplannen",
  vaste_prijs: "Vaste prijs",
  offerte_op_afstand: "Offerte op afstand",
  fotobeoordeling: "Foto beoordelen",
  schouw: "Schouw",
} as const;
const LABEL: Record<string, string> = {
  waar: "Werkt niet",
  buren: "Buren",
  merkt: "Merkt",
  meterkast: "Meterkast",
  reden: "Reden",
  wensen: "Wensen",
  groepen: "Groepen nu",
  fasen: "Fasen",
  situatie: "Situatie",
  geschikt: "Perilex aanwezig",
  storing: "Probleem",
  apparaat: "Apparaat",
  wanneer_nodig: "Voorrang",
  plek: "Plek",
  gekozen: "Laadpaal gekozen",
  afstand: "Kabelroute",
  apparaten: "Apparaten",
  planning: "Planning",
  leidingen: "Zelfde plek",
  vertrekken: "Vertrekken",
  woning: "Woning",
  werk: "Werk",
  fase: "Fase",
  wat: "Wat",
  vertrek: "Vertrek",
  stroom: "Stroom dichtbij",
  afwerking: "Kabel",
  waarvoor: "Waarvoor",
  rapport: "Rapport gevraagd",
  soort: "Eerste keuring",
  woning_groepen: "Woning",
};

/** Leesbare tekst van één antwoord, voor de klant en voor kantoor. */
export const leesAntwoord = (v: Vraag, a: Antwoord, taal: Taal): string =>
  lees(v, a, taal) || (taal === "nl" ? "Weet ik niet" : "I don't know");
function lees(v: Vraag, a: Antwoord, taal: Taal): string {
  const naam = (code: string) => v.opties?.find((x) => x.code === code)?.naam[taal] ?? code;
  switch (a.soort) {
    case "keuze":
      return naam(a.code) + (a.tekst ? `: ${a.tekst}` : "");
    case "meer":
      return a.codes.map(naam).join(", ");
    case "aantal":
      return Object.entries(a.aantallen)
        .filter(([, n]) => n > 0)
        .map(([c, n]) => `${n}× ${naam(c)}`)
        .join(", ");
    case "tekst":
      return a.tekst;
    case "foto":
      return a.overgeslagen
        ? taal === "nl"
          ? "Geen foto"
          : "No photo"
        : taal === "nl"
          ? "Bijgevoegd"
          : "Attached";
    case "huis":
      if (a.alles) return v.huis?.alles?.[taal] ?? "";
      return a.plekken
        .map((p) => {
          const kamer = KAMERS[p.kamer].naam[taal];
          if (!v.huis?.apparaten || p.kamer === "meterkast") return kamer;
          const dingen = p.alles
            ? [taal === "nl" ? "alles" : "everything"]
            : [
                ...p.apparaten.map((x) =>
                  APPARATEN[x].naam[taal].toLowerCase().replace("eén", "één"),
                ),
                ...(p.anders ? [p.anders] : []),
              ];
          return v.huis.kamers.length === 1 ? dingen.join(", ") : `${kamer}: ${dingen.join(", ")}`;
        })
        .join("; ");
  }
}

const VOORKEUR = {
  zsm: ["Zo snel mogelijk", "As soon as possible"],
  vandaag: ["Vandaag", "Today"],
  morgen: ["Morgen", "Tomorrow"],
  deze_week: ["Later deze week", "Later this week"],
  maand: ["Binnen een maand", "Within a month"],
  later: ["Later, geen haast", "Later, no rush"],
} as const;
export function leesVoorkeur(v: Voorkeur, taal: Taal): string {
  if (v.soort !== "datum") return VOORKEUR[v.soort][taal === "nl" ? 0 : 1];
  const [j, m, d] = v.datum.split("-").map(Number);
  return new Intl.DateTimeFormat(taal === "nl" ? "nl-NL" : "en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date(j, m - 1, d));
}

/** De werkbon voor kantoor en monteur, altijd in het Nederlands. */
export function werkbonRegels(
  w: Werkbon,
  contact: Contact,
  fotos: readonly Pick<Foto, "id">[],
): [string, string][] {
  const def = DIENSTEN[w.dienst];
  const r: [string, string][] = [["Dienst", w.dienst === "storing" ? "Storing" : def.naam.nl]];
  for (const v of def.vragen) {
    const a = w.antwoorden[v.code];
    if (a && a.soort !== "foto") r.push([LABEL[v.code] ?? v.titel.nl, leesAntwoord(v, a, "nl")]);
  }
  const c = w.check && def.controle?.(w.antwoorden);
  if (c && w.check) {
    r.push(
      ["Vermoeden", c.titel.nl],
      ["Zelf gecheckt", w.check.antwoord === null ? "Nog niet" : c.antwoorden[w.check.antwoord].nl],
      ["Meenemen (voorstel)", c.materiaal.join(", ")],
    );
  }
  if (w.extras.length)
    r.push([
      def.extras?.titel.nl === "Handig erbij" ? "Erbij" : "Ook aanwezig of gepland",
      w.extras.map((x) => def.extras?.opties.find((o) => o.code === x)?.naam.nl ?? x).join(", "),
    ]);
  if (w.eigenWoorden) r.push(["Eigen woorden", w.eigenWoorden]);
  r.push(
    ["Foto's en tekeningen", fotos.length ? String(fotos.length) : "Geen"],
    ["Vervolg", ROUTE[w.getoond.route]],
    [
      "Getoonde prijs",
      w.getoond.prijs
        ? `${{ vanaf: "vanaf ", per_uur: "per uur ", richtprijs: "richtprijs ", vast: "", eerste_uur: "eerste uur " }[w.getoond.prijs.vorm]}${bedrag(w.getoond.prijs.totaalCenten, "nl")}`
        : "Geen bedrag genoemd",
    ],
    ["Voorkeur", leesVoorkeur(w.voorkeur, "nl")],
    [
      "Adres",
      `${contact.straat} ${contact.huisnummer}, ${contact.postcode.toUpperCase()} ${contact.plaats}`,
    ],
    ["Klant", `${contact.naam}, ${contact.telefoon}`],
    ["WhatsApp", contact.whatsapp ? "Ja" : "Nee, bellen"],
    ["Taal", w.taal === "nl" ? "Nederlands" : "Engels"],
  );
  return r;
}
