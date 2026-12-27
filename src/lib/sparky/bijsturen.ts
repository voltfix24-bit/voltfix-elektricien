import type { Antwoorden, Plek } from "./contract";
import { isSchouw } from "./diensten";
import { huisVan, type Actie, type Stand } from "./gesprek";
import { ALLES, apparatenUit, herken, isVraag, kamersUit, merktUit, plaats, STUK } from "./herken";
import { KAMERS } from "./huis";
import { keuze } from "./diensten/delen";
import { blokUit, dagUit, EERSTE_DAG, overDagen, tijdblokken } from "./moment";

const CORRECTIE = /^(nee|toch|ook|het is|en|oh|sorry|no|actually|also|it'?s|and)\b/i;
const EROOK = /\book\b|\balso\b|\btoo\b/i;

/** Bij een storing gaat kantoor meteen aan de slag. Bij ander werk staan de eerste dagen al klaar. */
export const zoSnel = (g: Stand): Actie =>
  g.dienst === "storing" || keuze(g.antwoorden, "wanneer_nodig") === "priority_24h"
    ? { type: "voorkeur", voorkeur: { soort: "zsm" } }
    : { type: "naar", stap: "wanneer" };

/** Een moment in eigen woorden: "morgen om 14 uur", "liever vrijdag", "geen haast". */
export function momentUit(g: Stand, q: string, nu = new Date()): Actie | null {
  if (!g.dienst || /kost|prijs|cost|price/i.test(q)) return null;
  if (/zo snel|spoed|meteen|\basap\b|as soon as/i.test(q)) return zoSnel(g);
  const datum = dagUit(q, nu) ?? (g.stap === "tijd" ? g.datum : null);
  if (datum) {
    const kan = tijdblokken(g.dienst, datum, nu, isSchouw(g));
    const blok = blokUit(q, kan);
    if (blok) return { type: "voorkeur", voorkeur: { soort: "datum", datum, blok } };
    if (datum === g.datum && g.stap === "tijd") return null;
    // Kan die dag niet, dan laat de datumkiezer zien welke dagen wel kunnen.
    if (kan.length) return { type: "dag", datum };
    return { type: "naar", stap: datum < overDagen(EERSTE_DAG, nu) ? "wanneer" : "dag" };
  }
  if (/andere dag|another day|other day/i.test(q)) return { type: "naar", stap: "dag" };
  return g.dienst !== "storing" && /\blater\b|geen haast|no rush/i.test(q)
    ? { type: "naar", stap: "dag" }
    : null;
}

/** Een aanvulling of correctie op de lopende klus, zoals "nee, het is de droger". */
export function stuurBij(g: Stand, ruw: string): Actie | null {
  const q = ruw.trim();
  if (!g.dienst) return null;
  const storing = g.dienst === "storing";
  if (["uitkomst", "wanneer", "dag", "tijd"].includes(g.stap)) {
    const moment = momentUit(g, q);
    if (moment) return moment;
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
