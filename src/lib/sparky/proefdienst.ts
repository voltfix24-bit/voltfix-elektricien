import { gevaarTekst } from "./gevaar";
import { losseProef, telefoonProef } from "./kast-route";
import { plaatsInGebied } from "./adres";
import {
  type Contact,
  type Foto,
  type KantoorVraag,
  type SparkyDienst,
  type Taal,
  type Werkbon,
} from "./contract";
import { DIENSTEN } from "./diensten";
import { antwoordOp } from "./antwoord";
import { KENNISBANK, precies, vraagtNaarWet, zegt, type Kennis } from "./kennisbank";

/**
 * Nagemaakte achterkant voor de preview. Verstuurt niets en bewaart niets:
 * alles staat in het geheugen van deze pagina.
 */
export type ProefAanvraag = {
  id: string;
  nummer: number;
  op: Date;
  werkbon: Werkbon;
  contact: Contact;
  fotos: Foto[];
  gezien: boolean;
};
export type ProefVraag = KantoorVraag & { kenmerk: string; op: Date; taal: Taal };
export type ProefStand = {
  aanvragen: ProefAanvraag[];
  vragen: ProefVraag[];
  /** Antwoorden die Sparky zelf mag geven zodra kantoor akkoord is. */
  kennis: Kennis[];
};

const vanKantoor = (id: string, vraag: string, antwoord: string, taal: Taal): Kennis => ({
  id,
  onderwerp: "Van kantoor",
  vragen: [vraag],
  nl: taal === "nl" ? antwoord : "",
  en: taal === "en" ? antwoord : "",
  daarna: "",
  bron: "",
  akkoord: false,
});
const wacht = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function maakProefdienst() {
  let mislukt: "fout" | "geen_antwoord" | null = null;
  let stand: ProefStand = {
    aanvragen: [],
    vragen: [
      {
        id: "voorbeeld",
        tekst: "Kunnen jullie ook een oude kroonluchter ophangen?",
        taal: "nl",
        kenmerk: "",
        antwoord: null,
        op: new Date(Date.now() - 12 * 60_000),
      },
    ],
    kennis: [
      vanKantoor(
        "voorbeeld",
        "Mag ik zelf een laadpaal kopen?",
        "Ja, dat mag. Stuur ons vooraf het merk en type, dan kijken we of hij bij je meterkast past.",
        "nl",
      ),
      ...KENNISBANK,
    ],
  };
  const luisteraars = new Set<() => void>();
  const zet = (n: Partial<ProefStand>) => {
    stand = { ...stand, ...n };
    luisteraars.forEach((l) => l());
  };
  const gedaan = new Map<string, string>();
  const nieuweVraag = (id: string, tekst: string, taal: Taal, kenmerk = "") => {
    if (!stand.vragen.some((v) => v.id === id))
      zet({
        vragen: [...stand.vragen, { id, tekst, taal, kenmerk, antwoord: null, op: new Date() }],
      });
  };
  const dienst: SparkyDienst = {
    // In het echt leest hier een elektricien mee. De preview geeft een voorbeeldantwoord.
    async kijkMee({ antwoorden, fotos, taal }) {
      await wacht(5000);
      const c = DIENSTEN.storing.controle!(antwoorden)!;
      const nl = taal === "nl";
      const gezien = fotos.length
        ? nl
          ? "Ik heb je foto bekeken."
          : "I've looked at your photo."
        : nl
          ? "Ik heb je antwoorden bekeken."
          : "I've read your answers.";
      const let_op = /^losse_|^cv$/.test(c.vermoeden) ? ` ${c.uitleg[taal]}` : "";
      return {
        tekst: `${gezien} ${c.titel[taal]}.${let_op}\n\n${c.check[taal]}`,
        knoppen: [c.antwoorden[0][taal], c.antwoorden[1][taal]],
        eersteLostOp: c.eersteLostOp,
      };
    },
    async bericht({ berichtId, tekst, taal, dienst: klus }) {
      await wacht(900);
      const r = antwoordOp(stand.kennis, tekst, taal, klus);
      if (r) return r;
      nieuweVraag(berichtId, tekst, taal);
      return { soort: "nagevraagd", vraagId: berichtId };
    },
    kent: (tekst, taal) =>
      !vraagtNaarWet(tekst) && zegt(precies(stand.kennis, tekst), taal) !== null,
    vast: (id, taal) =>
      zegt(
        stand.kennis.find((k) => k.id === id),
        taal,
      ) || gevaarTekst(id, taal),
    async vraag({ vraagId, tekst, taal, kenmerk }) {
      await wacht(500);
      nieuweVraag(vraagId, tekst, taal, kenmerk);
    },
    volgVragen(bij) {
      const l = () => bij(stand.vragen);
      luisteraars.add(l);
      l();
      return () => luisteraars.delete(l);
    },
    async sluit() {},
    async verstuur({ werkbon, contact, fotos, idempotencyKey, voorPost, fotoVoortgang }) {
      await wacht(900);
      fotos.forEach((_, i) => fotoVoortgang?.(i + 1, fotos.length));
      const mis = mislukt;
      mislukt = null;
      if (mis === "fout") return { ok: false, code: "proef" };
      if (werkbon.groepenkastV1 && !losseProef) {
        if (!telefoonProef && (!import.meta.env.DEV || location.hostname !== "127.0.0.1"))
          return { ok: false, code: "proef" };
        const { kastForm } = await import("./kast-form");
        if (voorPost && !voorPost([])) return { ok: false, code: "proef" };
        const r = await fetch(
          telefoonProef
            ? location.pathname + "/api/public/quote-request"
            : "/api/public/quote-request",
          {
            method: "POST",
            headers: { "X-Sparky-Proef": "1" },
            body: kastForm({ werkbon, contact, fotos, idempotencyKey }),
          },
        );
        // Een storing op de server: dan is niet zeker of de aanvraag is opgeslagen.
        if (r.status >= 500) throw Error("geen antwoord");
        if (!r.ok) return { ok: false, code: "proef" };
        return { ok: true, aanvraagId: (await r.json()).id };
      }
      if (voorPost && !voorPost([])) return { ok: false, code: "proef" };
      const bestaat = gedaan.get(idempotencyKey);
      if (bestaat) return { ok: true, aanvraagId: bestaat };
      const id = crypto.randomUUID();
      gedaan.set(idempotencyKey, id);
      zet({
        aanvragen: [
          {
            id,
            nummer: 101 + stand.aanvragen.length,
            op: new Date(),
            werkbon,
            contact,
            fotos,
            gezien: false,
          },
          ...stand.aanvragen,
        ],
      });
      // Nagemaakt: de aanvraag kwam aan, maar het antwoord raakte onderweg kwijt.
      if (mis === "geen_antwoord") throw Error("geen antwoord");
      return { ok: true, aanvraagId: id };
    },
    async zoekAdres(postcode) {
      await wacht(300);
      const plaats = plaatsInGebied(postcode);
      return plaats ? { straat: "Voorbeeldstraat", plaats } : null;
    },
  };
  return {
    dienst,
    lees: () => stand,
    volg: (l: () => void) => {
      luisteraars.add(l);
      return () => void luisteraars.delete(l);
    },
    beantwoord: (id: string, antwoord: string, onthoud: boolean) => {
      const v = stand.vragen.find((x) => x.id === id);
      if (!v || v.antwoord) return;
      zet({
        vragen: stand.vragen.map((x) => (x.id === id ? { ...x, antwoord } : x)),
        kennis: onthoud
          ? [vanKantoor(id, v.tekst, antwoord, v.taal), ...stand.kennis]
          : stand.kennis,
      });
    },
    kennis: (id: string, nieuw: Partial<Kennis> | null) =>
      zet({
        kennis: stand.kennis.flatMap((k) =>
          k.id !== id ? [k] : nieuw ? [{ ...k, ...nieuw }] : [],
        ),
      }),
    laatMislukken: (hoe: "fout" | "geen_antwoord" = "fout") => void (mislukt = hoe),
    gezien: (id: string) =>
      zet({ aanvragen: stand.aanvragen.map((a) => (a.id === id ? { ...a, gezien: true } : a)) }),
  };
}
export type Proef = ReturnType<typeof maakProefdienst>;
