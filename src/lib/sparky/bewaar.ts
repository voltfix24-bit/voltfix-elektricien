import { parseAttachmentSelection, type AttachmentChoice } from "@/lib/booking/attachments";
import type { Contact, Foto, Taal, Werkbon } from "./contract";
import { DIENSTEN, isSchouw } from "./diensten";
import type { Plan } from "./kast";
import type { Bewerk, Gesprek } from "./gesprek";
import { tijdblokken } from "./moment";

/**
 * Het lopende gesprek, zodat verversen of een foto maken niets kost. Het staat alleen in dit
 * tabblad (sessionStorage) en gaat weg na versturen, bij een nieuw gesprek of na een dag.
 * Foto's zijn daar te groot voor en staan in IndexedDB, onder de code van dit gesprek.
 */
export type Poging = {
  sleutel: string;
  /** De exacte uploadreferenties uit de POST, in dezelfde opslagrij als de sleutel. */
  selectie?: AttachmentChoice[];
  /** Wat er verstuurd is. Verandert er iets, dan is het een nieuwe aanvraag met een nieuwe sleutel. */
  inhoud: string;
  werkbon: Werkbon;
  /** Er kwam geen antwoord: misschien is hij wel ontvangen. */
  onbekend: boolean;
};
/** Dezelfde aanvraag houdt zijn sleutel. Is er iets gewijzigd, dan komt er een nieuwe. */
export function pogingVoor(
  oud: Poging | null,
  werkbon: Werkbon,
  contact: Contact,
  fotos: readonly string[],
  sleutel: () => string,
): Poging {
  // Zolang niet bekend is of de vorige binnen is, sturen we precies diezelfde nog eens.
  if (oud?.onbekend) return oud;
  const inhoud = JSON.stringify([werkbon, contact, fotos]);
  return oud?.inhoud === inhoud ? oud : { sleutel: sleutel(), inhoud, werkbon, onbekend: false };
}
/**
 * Wat er in de opslag hoort. Zolang er een poging onderweg is, gaat die altijd voor: anders is de
 * sleutel weg als de klant ververst, en komt er een tweede aanvraag.
 */
export const teBewarenPoging = (onderweg: Poging | null, laatste: Poging | null) =>
  onderweg ?? laatste;
/**
 * Wat er bij een poging de deur uit gaat. Dezelfde sleutel hoort altijd bij dezelfde inhoud, ook als
 * de klant intussen iets aan het gesprek, de gegevens of de foto's veranderde.
 * Zonder lokale bestanden kan alleen de al geüploade selectie nog mee.
 */
export function zendingVan<F extends { id: string }>(
  p: Poging,
  fotos: readonly F[],
): { werkbon: Werkbon; contact: Contact; fotos: F[] } | null {
  const [, contact, ids] = JSON.parse(p.inhoud) as [Werkbon, Contact, string[]];
  const toen = ids.flatMap((id) => fotos.find((f) => f.id === id) ?? []);
  if (toen.length !== ids.length && !p.selectie?.length) return null;
  return { werkbon: p.werkbon, contact, fotos: toen };
}
export type Bewaard = {
  versie: string;
  op: number;
  id: string;
  taal: Taal;
  gesprek: Gesprek;
  bewerk: Bewerk | null;
  contact: Contact;
  /** De klant stond bij het overzicht. */
  controle: boolean;
  /** De laatste poging blijft na verversen, zodat een aanvraag nooit dubbel binnenkomt. */
  poging: Poging | null;
  mijn: string[];
  gelezen: string[];
  fotos: string[];
  ontbrekend?: number;
  /** Tijdens een wijziging: de foto's van daarvoor, zodat "Laat zoals het was" ze terugzet. */
  toen?: { fotos: string[]; mist: number };
  /** De half ingedeelde groepenkast. */
  plan?: Plan;
};
const SLEUTEL = "sparky:gesprek";
const DAG = 24 * 60 * 60_000;
/** Verandert een vragenlijst, dan past een oud gesprek er niet meer op. */
const VERSIE = `2:${Object.values(DIENSTEN)
  .map((d) => d.versie)
  .join(".")}`;

export function bewaar(b: Omit<Bewaard, "versie" | "op">) {
  try {
    const alles: Bewaard = { ...b, versie: VERSIE, op: Date.now() };
    const tekst = JSON.stringify(alles);
    sessionStorage.setItem(SLEUTEL, tekst);
    if (sessionStorage.getItem(SLEUTEL) === tekst) return true;
  } catch {
    /* Vol of uitgezet: de poging blijft in het geheugen. */
  }
  // Geen oud wijzigbaar concept terugzetten na een mogelijke verzending.
  if (b.poging?.onbekend) wis();
  return false;
}
export function wis() {
  try {
    sessionStorage.removeItem(SLEUTEL);
  } catch {
    /* niets te wissen */
  }
}
export function lees(nu = Date.now()): Bewaard | null {
  try {
    const b = JSON.parse(sessionStorage.getItem(SLEUTEL) ?? "null") as Bewaard | null;
    if (b && b.versie === VERSIE && nu - b.op < DAG && Array.isArray(b.gesprek?.pad)) {
      const p = b.poging;
      if (p?.onbekend && !p.selectie) {
        // Oudere tabbladen bewaarden de uploadlijst apart.
        const raw = sessionStorage.getItem("sparky:fotos:" + p.sleutel);
        if (raw) {
          const form = new FormData();
          form.set("attachmentSelection", raw);
          p.selectie = parseAttachmentSelection(form) ?? undefined;
        }
      }
      return b;
    }
  } catch {
    /* onleesbaar */
  }
  wis();
  return null;
}

/** Is het gekozen moment intussen voorbij, dan kiest de klant opnieuw. De rest blijft staan. */
export function metGeldigMoment(g: Gesprek, nu = new Date()): Gesprek {
  const v = g.voorkeur?.soort === "datum" ? g.voorkeur : null;
  const datum = v?.datum ?? g.datum;
  if (!g.dienst || !datum) return g;
  const kan = tijdblokken(g.dienst, datum, nu, isSchouw(g));
  if (v ? kan.includes(v.blok) : kan.length > 0) return g;
  const i = g.pad.findIndex((s) => s.stap === "wanneer");
  return i < 0 ? g : { ...g.pad[i], pad: g.pad.slice(0, i) };
}

/* ---------- Foto's ---------- */
type Rij = { op: number; fotos: Omit<Foto, "url">[] };
function metFotos<R>(doe: (s: IDBObjectStore) => IDBRequest<R> | void): Promise<R | undefined> {
  return new Promise((klaar, mis) => {
    const vraag = indexedDB.open("sparky", 1);
    vraag.onupgradeneeded = () => vraag.result.createObjectStore("fotos");
    vraag.onerror = () => mis(vraag.error);
    vraag.onsuccess = () => {
      const db = vraag.result;
      const t = db.transaction("fotos", "readwrite");
      const r = doe(t.objectStore("fotos"));
      t.oncomplete = () => {
        db.close();
        klaar(r ? r.result : undefined);
      };
      t.onabort = () => {
        db.close();
        mis(t.error);
      };
    };
  });
}
export async function bewaarFotos(id: string, fotos: readonly Foto[]) {
  const rij: Rij = { op: Date.now(), fotos: fotos.map(({ url: _url, ...f }) => f) };
  await metFotos((s) => {
    if (fotos.length) s.put(rij, id);
    else s.delete(id);
  }).catch(() => {});
}
export async function leesFotos(id: string): Promise<Foto[]> {
  const rij = (await metFotos<Rij | undefined>((s) => s.get(id)).catch(() => undefined)) ?? null;
  return (rij?.fotos ?? []).map((f) => ({ ...f, url: URL.createObjectURL(f.bestand) }));
}
/** Foto's van een gesprek dat langer dan een dag stil ligt gaan weg. */
export const ruimFotosOp = () =>
  metFotos((s) => {
    const r = s.openCursor();
    r.onsuccess = () => {
      const c = r.result;
      if (!c) return;
      if (Date.now() - (c.value as Rij).op > DAG) c.delete();
      c.continue();
    };
  }).catch(() => {});
