import { kastRegels } from "./kast-route";
import { bevestigVia } from "./adres";
import {
  T,
  type Antwoord,
  type Contact,
  type Foto,
  type Taal,
  type Tekst,
  type Vraag,
  type Voorkeur,
  type Werkbon,
} from "./contract";
import { DIENSTEN } from "./diensten";
import { APPARATEN, KAMERS } from "./huis";
import { leesBlok, leesDag } from "./moment";
import { bedrag } from "./tarief";

export const ROUTE = {
  monteur: "Monteur inplannen",
  vaste_prijs: "Vaste prijs",
  offerte_op_afstand: "Offerte op afstand",
  fotobeoordeling: "Foto beoordelen",
  schouw: "Schouw",
} as const;
const LABEL: Record<string, Tekst> = {
  waar: T("Werkt niet", "Not working"),
  buren: T("Buren", "Neighbours"),
  merkt: T("Merkt", "You notice"),
  meterkast: T("Meterkast", "Fuse box"),
  reden: T("Reden", "Reason"),
  wensen: T("Wensen", "Wishes"),
  groepen: T("Groepen nu", "Circuits now"),
  fasen: T("Fasen", "Phases"),
  situatie: T("Situatie", "Situation"),
  geschikt: T("Perilex aanwezig", "Perilex present"),
  storing: T("Probleem", "Problem"),
  apparaat: T("Apparaat", "Appliance"),
  wanneer_nodig: T("Voorrang", "Priority"),
  plek: T("Plek", "Place"),
  gekozen: T("Laadpaal gekozen", "Charger chosen"),
  afstand: T("Kabelroute", "Cable route"),
  apparaten: T("Apparaten", "Appliances"),
  planning: T("Planning", "Planning"),
  leidingen: T("Zelfde plek", "Same place"),
  vertrekken: T("Vertrekken", "Rooms"),
  woning: T("Woning", "Home"),
  werk: T("Werk", "Work"),
  fase: T("Fase", "Stage"),
  wat: T("Wat", "What"),
  vertrek: T("Vertrek", "Room"),
  stroom: T("Stroom dichtbij", "Power nearby"),
  afwerking: T("Kabel", "Cable"),
};

/** De korte naam van een vraag, voor een overzicht. */
export const naamVan = (v: Vraag): Tekst =>
  v.soort === "foto" ? T("Foto", "Photo") : (LABEL[v.code] ?? v.titel);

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

export function leesVoorkeur(v: Voorkeur, taal: Taal): string {
  const nl = taal === "nl";
  if (v.soort === "zsm") return nl ? "Zo snel mogelijk" : "As soon as possible";
  if (v.soort === "later") return nl ? "Later, geen haast" : "Later, no rush";
  const blok = leesBlok(v.blok, taal);
  return `${leesDag(v.datum, taal)}, ${blok[0].toLowerCase()}${blok.slice(1)}`;
}

/** De werkbon voor kantoor en monteur, altijd in het Nederlands. */
export function werkbonRegels(
  w: Werkbon,
  contact: Contact,
  fotos: readonly Pick<Foto, "id">[],
): [string, string][] {
  const def = DIENSTEN[w.dienst];
  const r: [string, string][] = [["Dienst", w.dienst === "storing" ? "Storing" : def.naam.nl]];
  if (w.groepenkastV1) r.push(...kastRegels(w.groepenkastV1));
  for (const v of def.vragen) {
    const a = w.antwoorden[v.code];
    if (a && a.soort !== "foto") r.push([naamVan(v).nl, leesAntwoord(v, a, "nl")]);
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
    ...(w.getoond.route === "schouw" ? [["Tijd nodig", "1 uur"] as [string, string]] : []),
    [
      "Adres",
      `${contact.straat} ${contact.huisnummer}, ${contact.postcode.toUpperCase()} ${contact.plaats}`,
    ],
    ["Klant", `${contact.naam}, ${contact.telefoon}`],
    ...(contact.email ? [["E-mail", contact.email] as [string, string]] : []),
    ["Bevestiging via", bevestigVia(contact).nl],
    ["Taal", w.taal === "nl" ? "Nederlands" : "Engels"],
  );
  return r;
}

/** Kort genoeg om door de telefoon te noemen. */
export const kenmerkVan = (id: string) => id.replaceAll("-", "").slice(0, 8).toUpperCase();
