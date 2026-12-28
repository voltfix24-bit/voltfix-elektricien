import { gevaarTekst } from "./gevaar";
import { appendAdClick } from "@/lib/ad-click";
import { trackLeadSuccess } from "@/lib/analytics";
import {
  attachmentSelection,
  prepareAttachmentFile,
  uploadAttachment,
  type AttachmentItem,
} from "@/lib/booking/attachment-upload";
import { attachmentRules, type AttachmentChoice } from "@/lib/booking/attachments";
import { isAddressAnswer } from "@/lib/contact-address";
import { appendFormTest } from "@/lib/form-test-link";
import type { Goedgekeurd } from "./antwoord";
import { plaatsInGebied, schoonPostcode, schoonTelefoon } from "./adres";
import type { BerichtAntwoord, Foto, SparkyDienst } from "./contract";
import { precies, vraagtNaarWet } from "./kennis-zoek";

const BERICHT = "/api/public/sparky-bericht";
const AANVRAAG = "/api/public/quote-request";
/** Zo lang wachten we op een antwoord van de server. */
const ANTWOORD = 15_000;
const VERSTUREN = 45_000;
const ADRES = 6_000;

const metKlok = (ms: number) => ({ signal: AbortSignal.timeout(ms) });

/* ---------- Foto's ---------- */
/**
 * Bij een tweede poging staan de foto's er al en horen ze misschien al bij de aanvraag. Dan sturen
 * we precies dezelfde lijst. Dat onthouden we ook na verversen.
 */
type Uploads = WeakMap<File, { sleutel: string; id: string; item: AttachmentItem }>;
async function stuurFotos(
  sleutel: string,
  fotos: Foto[],
  uploads: Uploads,
  voortgang?: (klaar: number, totaal: number) => void,
): Promise<AttachmentChoice[] | string> {
  if (!fotos.length) return [];
  const items: AttachmentItem[] = [];
  let klaar = 0;
  for (const f of fotos) {
    try {
      const eerder = uploads.get(f.bestand);
      let gelukt: AttachmentItem;
      if (
        eerder?.sleutel === sleutel &&
        eerder.id === f.id &&
        eerder.item.category === f.categorie
      ) {
        gelukt = eerder.item;
      } else {
        const bestand = await prepareAttachmentFile(
          f.bestand,
          attachmentRules.perilex.imageTargetBytes,
        );
        if (!bestand) return f.id;
        const item: AttachmentItem = {
          id: f.id,
          file: bestand,
          category: f.categorie,
          name: bestand.name,
          size: bestand.size,
          mime: bestand.type,
          status: "uploading",
        };
        const r = await uploadAttachment({ draftId: sleutel, item, items });
        if (!r.ok) return f.id;
        gelukt = { ...item, id: r.attachmentId, status: "uploaded" };
        uploads.set(f.bestand, { sleutel, id: f.id, item: gelukt });
      }
      // Twee keer dezelfde foto telt één keer.
      if (!items.some((x) => x.id === gelukt.id)) items.push(gelukt);
      voortgang?.(++klaar, fotos.length);
    } catch {
      return f.id;
    }
  }
  return attachmentSelection(items);
}

/* ---------- Dienst ---------- */
/** Verbindt de chat met de website. Meekijken en vragen aan kantoor bestaan hier nog niet. */
export function maakEchteDienst(opties: { controle: () => Promise<string> }): SparkyDienst {
  const uploads: Uploads = new WeakMap();
  let lijst: Goedgekeurd[] = [];
  void fetch(BERICHT, metKlok(ANTWOORD))
    .then((r) => (r.ok ? r.json() : []))
    .then((l: unknown) => void (lijst = Array.isArray(l) ? l : []))
    .catch(() => {});
  return {
    // Een foto over een trage verbinding duurt langer dan 30 seconden. Elke stap heeft zijn eigen klok.
    geduld: 10 * 60_000,
    kent: (tekst, taal) => !vraagtNaarWet(tekst) && Boolean(precies(lijst, tekst)?.[taal]),
    vast: (id, taal) => lijst.find((k) => k.id === id)?.[taal] || gevaarTekst(id, taal),
    async bericht({ tekst, taal, dienst }) {
      const r = await fetch(BERICHT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tekst, taal, dienst }),
        ...metKlok(ANTWOORD),
      });
      if (!r.ok) throw Error("geen antwoord");
      return (await r.json()) as BerichtAntwoord;
    },
    volgVragen: () => () => {},
    async sluit() {},
    async zoekAdres(postcode, huisnummer, signal) {
      const pc = schoonPostcode(postcode);
      const plaats = plaatsInGebied(pc);
      try {
        const q = encodeURIComponent(`postcode:${pc} and huisnummer:${parseInt(huisnummer, 10)}`);
        const r = await fetch(
          `https://api.pdok.nl/bzk/locatieserver/search/v3_1/free?fq=type:adres&rows=1&q=${q}`,
          // Oudere iPhones kennen AbortSignal.any niet. Een oud antwoord wordt daar genegeerd.
          signal && "any" in AbortSignal
            ? { signal: AbortSignal.any([signal, AbortSignal.timeout(ADRES)]) }
            : metKlok(ADRES),
        );
        const doc = (await r.json()).response?.docs?.[0];
        if (doc?.straatnaam && doc.woonplaatsnaam && isAddressAnswer(doc, pc, huisnummer))
          return { straat: doc.straatnaam, plaats: doc.woonplaatsnaam };
      } catch {
        /* Dan vult de klant de straat zelf in. */
      }
      return plaats ? { straat: "", plaats } : null;
    },
    async verstuur({ werkbon, contact, fotos, idempotencyKey, selectie, voorPost, fotoVoortgang }) {
      // Tot hier is er nog geen aanvraag verstuurd, dus een fout is gewoon "mislukt".
      let token: string;
      try {
        token = await opties.controle();
      } catch {
        return { ok: false, code: "controle" };
      }
      const keuze = selectie ?? (await stuurFotos(idempotencyKey, fotos, uploads, fotoVoortgang));
      if (selectie?.length) fotoVoortgang?.(selectie.length, selectie.length);
      if (typeof keuze === "string") return { ok: false, code: "fotos", fotoId: keuze };
      if (!keuze || (fotos.length && !keuze.length)) return { ok: false, code: "fotos" };

      const form = new FormData();
      const velden = {
        name: contact.naam.trim(),
        phone: schoonTelefoon(contact.telefoon),
        email: contact.email.trim(),
        postalCode: schoonPostcode(contact.postcode),
        locale: werkbon.taal,
        sourcePath: location.pathname,
        hp: "",
        idempotencyKey,
        turnstileToken: token,
        sparkyBooking: JSON.stringify({
          werkbon,
          adres: { straat: contact.straat, huisnummer: contact.huisnummer, plaats: contact.plaats },
        }),
      };
      for (const [k, v] of Object.entries(velden)) form.set(k, v);
      if (keuze.length) {
        form.set("attachmentDraftId", idempotencyKey);
        form.set("attachmentSelection", JSON.stringify(keuze));
      }
      appendAdClick(form);
      appendFormTest(form);
      // Gaat hier iets mis, dan is niet zeker of de aanvraag er is. Dan gooit dit een fout.
      const init = { method: "POST", body: form, ...metKlok(VERSTUREN) };
      if (voorPost && !voorPost(keuze)) return { ok: false, code: "verlopen" };
      const r = await fetch(AANVRAAG, init);
      if (r.status >= 500) throw Error("geen antwoord");
      const data = (await r.json().catch(() => ({}))) as {
        success?: boolean;
        id?: string;
        stored?: boolean;
        code?: string;
        nieuwePrijs?: import("./contract").NieuwePrijs;
      };
      const p = data.nieuwePrijs;
      if (
        r.status === 409 &&
        data.code === "price_changed" &&
        p &&
        Number.isSafeInteger(p.totaalCenten) &&
        p.totaalCenten >= 0 &&
        ["eerste_uur", "vast", "vanaf", "per_uur", "richtprijs"].includes(p.vorm)
      )
        return { ok: false, code: data.code, nieuwePrijs: p };
      if (!r.ok) return { ok: false, code: data.code ?? "geweigerd" };
      const id = data.id ? String(data.id) : null;
      if (id)
        trackLeadSuccess({
          type: "quote",
          leadId: id,
          language: werkbon.taal,
          pagePath: location.pathname,
          location: "sparky",
        });
      return { ok: true, aanvraagId: id, bewaard: data.stored === true };
    },
  };
}
