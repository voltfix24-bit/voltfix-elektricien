import { eurEn, eurNl, prices, warranties } from "@/lib/pricing";
import { plaatsInGebied } from "./adres";
import {
  T,
  type Blok,
  type Contact,
  type Foto,
  type KantoorVraag,
  type SparkyDienst,
  type Taal,
  type Werkbon,
} from "./contract";
import { DIENSTEN } from "./diensten";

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
/** Een antwoord dat Sparky zelf mag geven zodra kantoor akkoord is. */
export type ProefKennis = { id: string; vraag: string; antwoord: string; akkoord: boolean };
export type ProefStand = {
  aanvragen: ProefAanvraag[];
  vragen: ProefVraag[];
  kennis: ProefKennis[];
};

type Regel = [RegExp, (t: Taal) => string, Blok?];
const e = (n: number, t: Taal) => (t === "nl" ? eurNl(n) : eurEn(n));
const ANTWOORDEN: Regel[] = [
  [
    /hoe snel|wanneer kan|hoe laat|how (fast|soon|quick)|when can/i,
    (t) =>
      t === "nl"
        ? "Dat hangt af van de planning. Doe je aanvraag, dan laat kantoor weten wanneer we kunnen komen."
        : "That depends on the schedule. Send your request and the office will let you know when we can come.",
  ],
  [
    /groepenkast|meterkast|fuse ?box/i,
    (t) =>
      t === "nl"
        ? "Je hoeft zelf niet te kiezen. Stuur een foto van je groepenkast voor een vaste prijs."
        : "No need to choose yourself. Send a photo of your fuse box for a fixed price.",
    {
      soort: "prijskaart",
      dienst: "groepenkast",
      kop: T("Inclusief materiaal, montage en btw.", "Materials, fitting and VAT included."),
      kolommen: [
        {
          naam: T("1 fase", "1 phase"),
          euro: prices.groepenkast1Phase,
          vanaf: true,
          tekening: "een_fase",
        },
        {
          naam: T("3 fasen", "3 phases"),
          euro: prices.groepenkast3Phase,
          vanaf: true,
          tekening: "drie_fasen",
        },
      ],
    },
  ],
  [
    /laadpaal|charger/i,
    (t) =>
      t === "nl"
        ? "Dit is het installeren met een eigen groep. De laadpaal zelf zit er niet bij."
        : "This covers installation with its own circuit. The charger itself is not included.",
    {
      soort: "prijzen",
      regels: [
        {
          naam: T("1 fase", "1 phase"),
          euro: prices.laadpaal1PhaseFrom,
          vanaf: true,
          tekening: "een_fase",
        },
        {
          naam: T("3 fasen", "3 phases"),
          euro: prices.laadpaal3PhaseFrom,
          vanaf: true,
          tekening: "drie_fasen",
        },
      ],
    },
  ],
  [
    /garantie|warranty|guarantee/i,
    (t) =>
      t === "nl"
        ? `Je krijgt ${warranties.nl.workmanship} en ${warranties.nl.materials}.`
        : `You get ${warranties.en.workmanship} and a ${warranties.en.materials}.`,
  ],
  [
    /betal|pinnen|factuur|\bpay|invoice/i,
    (t) =>
      t === "nl"
        ? "Je kunt pinnen bij de monteur. Een factuur achteraf kan ook."
        : "You can pay the electrician by card. An invoice afterwards is fine too.",
  ],
  [
    /waar werk|werkgebied|kom(en|t) .*in|which area|where do you/i,
    (t) =>
      t === "nl"
        ? "Woon je daarbuiten? Vraag het gerust, dan kijkt kantoor of we kunnen komen."
        : "Live elsewhere? Just ask and the office will check.",
    { soort: "gebied", plaatsen: ["Amsterdam", "Zaandam", "Diemen", "Amstelveen", "Weesp"] },
  ],
  [
    /kost|prijs|tarief|cost|price|rate|how much/i,
    (t) =>
      t === "nl"
        ? "Dit is het eerste uur, met voorrijden en btw. Je hoort de prijs altijd vooraf."
        : "This is the first hour, with call-out and VAT. You always hear the price upfront.",
    { soort: "tijden", overdag: prices.emergencyFirstHour, daarbuiten: prices.offHoursFirstHour },
  ],
];
const RECLAME =
  /\bseo\b|backlink|marketingbureau|leads kopen|webdesign|samenwerking|guest ?post|promot/i;
const kaal = (x: string) =>
  x
    .toLowerCase()
    .replace(/[^\p{L}\d]+/gu, " ")
    .trim();
const wacht = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function maakProefdienst() {
  let mislukt = false;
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
      {
        id: "voorbeeld",
        vraag: "Mag ik zelf een laadpaal kopen?",
        antwoord:
          "Ja, dat mag. Stuur ons vooraf het merk en type, dan kijken we of hij bij je meterkast past.",
        akkoord: false,
      },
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
      if (RECLAME.test(tekst)) return { soort: "reclame" };
      const geleerd = stand.kennis.find((k) => k.akkoord && kaal(k.vraag) === kaal(tekst));
      if (geleerd) return { soort: "antwoord", tekst: geleerd.antwoord };
      const zoek = klus && /kost|cost/i.test(tekst) ? `${tekst} ${DIENSTEN[klus].naam.nl}` : tekst;
      const r = ANTWOORDEN.find(([patroon]) => patroon.test(zoek));
      if (r) return { soort: "antwoord", tekst: r[1](taal), ...(r[2] ? { blok: r[2] } : {}) };
      nieuweVraag(berichtId, tekst, taal);
      return { soort: "nagevraagd", vraagId: berichtId };
    },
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
    async verstuur({ werkbon, contact, fotos, idempotencyKey }) {
      await wacht(900);
      if (mislukt) {
        mislukt = false;
        return { ok: false, code: "proef" };
      }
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
          ? [{ id, vraag: v.tekst, antwoord, akkoord: false }, ...stand.kennis]
          : stand.kennis,
      });
    },
    kennis: (id: string, nieuw: Partial<ProefKennis> | null) =>
      zet({
        kennis: stand.kennis.flatMap((k) =>
          k.id !== id ? [k] : nieuw ? [{ ...k, ...nieuw }] : [],
        ),
      }),
    laatMislukken: () => void (mislukt = true),
    gezien: (id: string) =>
      zet({ aanvragen: stand.aanvragen.map((a) => (a.id === id ? { ...a, gezien: true } : a)) }),
  };
}
export type Proef = ReturnType<typeof maakProefdienst>;
