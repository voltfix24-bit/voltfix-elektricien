import type { Antwoorden, Plek, Voorkeur } from "./contract";
import { huisVan, type Actie, type Stand } from "./gesprek";
import { ALLES, apparatenUit, herken, isVraag, kamersUit, merktUit, plaats, STUK } from "./herken";
import { KAMERS } from "./huis";

const CORRECTIE = /^(nee|toch|ook|het is|en|oh|sorry|no|actually|also|it'?s|and)\b/i;
const EROOK = /\book\b|\balso\b|\btoo\b/i;

export function voorkeurUit(q: string, storing: boolean, nu = new Date()): Voorkeur | null {
  if (/zo snel|spoed|meteen|\basap\b|as soon as/i.test(q)) return { soort: "zsm" };
  if (storing) {
    if (/\bvandaag\b|\btoday\b|vanavond|tonight/i.test(q)) return { soort: "vandaag" };
    if (/\bmorgen\b|\btomorrow\b/i.test(q)) return { soort: "morgen" };
    if (/deze week|this week/i.test(q) && nu.getDay() >= 1 && nu.getDay() <= 4)
      return { soort: "deze_week" };
    return null;
  }
  return /\blater\b|geen haast|no rush/i.test(q) ? { soort: "later" } : null;
}

/** Een aanvulling of correctie op de lopende klus, zoals "nee, het is de droger". */
export function stuurBij(g: Stand, ruw: string): Actie | null {
  const q = ruw.trim();
  if (!g.dienst) return null;
  const storing = g.dienst === "storing";
  if (g.stap === "uitkomst" || g.stap === "wanneer") {
    const v = /kost|prijs|cost|price/i.test(q) ? null : voorkeurUit(q, storing);
    if (v) return { type: "voorkeur", voorkeur: v };
    if (g.stap === "uitkomst" && /^(ja|oke|oké|prima|graag|yes|ok|okay|sure)\b[^?]{0,20}$/i.test(q))
      return { type: "verder" };
  }
  if (isVraag(q) && !STUK.test(q)) return null;
  const h = herken(q);
  if (!storing) {
    if (h?.dienst !== g.dienst || !Object.keys(h.ingevuld).length) return null;
    return { type: "bijwerken", antwoorden: h.ingevuld };
  }
  if (h && h.dienst !== "storing" && !CORRECTIE.test(q)) return null;
  if (ALLES.test(q) && !apparatenUit(q).length && !kamersUit(q).length)
    return {
      type: "bijwerken",
      antwoorden: { waar: { soort: "huis", alles: true, plekken: [] } },
    };

  const oud = huisVan(g, "waar").plekken;
  const app = apparatenUit(q);
  const kamer = kamersUit(q).filter((k) => k !== "meterkast");
  const merkt = merktUit(q);
  const bij: Antwoorden = merkt && STUK.test(q) ? { merkt: { soort: "keuze", code: merkt } } : {};
  let plekken: Plek[] = [];
  if (app.length) {
    // Zonder vertrek erbij bedoelt iemand het vertrek dat al gekozen is.
    const waar = kamer.length ? kamer : oud.map((p) => p.kamer);
    plekken = plaats(app, waar);
    if (!plekken.length) return null;
  } else if (kamer.length) {
    const mee = oud.flatMap((p) => p.apparaten);
    plekken = plaats(
      mee.filter((a) => kamer.some((k) => KAMERS[k].apparaten.includes(a))),
      kamer,
    );
    if (!plekken.length) return { type: "bijwerken", antwoorden: bij, kamer: kamer[0] };
  }
  if (plekken.length) {
    if (EROOK.test(q)) {
      const samen = oud.map((p) => ({ ...p, apparaten: [...p.apparaten] }));
      for (const p of plekken) {
        const al = samen.find((x) => x.kamer === p.kamer);
        if (al) al.apparaten = [...new Set([...al.apparaten, ...p.apparaten])];
        else samen.push(p);
      }
      plekken = samen;
    }
    bij["waar"] = { soort: "huis", alles: false, plekken };
  }
  return Object.keys(bij).length ? { type: "bijwerken", antwoorden: bij } : null;
}
