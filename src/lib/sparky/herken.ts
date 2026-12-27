import { APPARATEN, KAMERS } from "./huis";
import {
  kamers,
  type Antwoorden,
  type Apparaat,
  type Dienst,
  type Kamer,
  type Plek,
  type Taal,
} from "./contract";

export type Herkend = { dienst: Dienst; ingevuld: Antwoorden; kamer: Kamer | null };

export const STUK =
  /doe(t|n) (het |hij |er |ze )?(\S+ ){0,3}(niet|niks)|werkt (\S+ )?niet|\bkapot|\bstuk\b|(valt?|vallen) (\S+ ){0,4}uit\b|sla(at|an) (\S+ ){0,3}(uit|door)\b|uitgeslagen|doorgeslagen|uitgevallen|uitval\b|vlieg(t|en) (\S+ ){0,3}uit\b|stroom (is |ligt )?(\S+ ){0,2}(uit|weg)\b|(zonder|heb geen) (stroom|elektriciteit)|gesprongen|springt|klapt|knipper|flikker|geen (stroom|licht)|storing|kortsluit|not work|isn'?t working|doesn'?t work|\bdead\b|broken|trip(s|ping|ped)|flicker|goes? out|no (power|light|electricity)|without (power|electricity)|power('s| is| went) (out|off)\b|^power (out|off)\b|lost power|power cut|outage|blackout/i;
export const ALLES =
  /\b(alles|heel het huis|het hele huis|hele huis|everything|whole house)\b.*(uit|donker|geen stroom|out|dark|no power)|(geen stroom|no power).*(hele huis|overal|whole house|everywhere)|overal (donker|geen stroom)/i;
const AANLEG =
  /erbij|aanleg|aansluit|plaats|ophang|installe|extra|verplaats|nieuwe?\b|vervang|add|fit|hang|install|new|move|replace/i;
/** Iemand zoekt een elektricien, maar zegt niet waarvoor. Dan vragen we dat, en gaat het niet naar kantoor. */
export const isAlgemeen = (q: string) =>
  q.split(/\s+/).length < 9 &&
  /\b(zoek|nodig|wil|wilt|need|want|looking for)\b/i.test(q) &&
  /elektric|electric|monteur|vakman/i.test(q);
export const isVraag = (q: string) =>
  /\?|^(wat kost|hoeveel|hoe |kunnen|kun |kan |werken|doen jullie|what|how|do you|can you|is there)/i.test(
    q.trim(),
  );

export const kamersUit = (q: string): Kamer[] => kamers.filter((k) => KAMERS[k].herken.test(q));
export function apparatenUit(q: string): Apparaat[] {
  const app = (Object.keys(APPARATEN) as Apparaat[]).filter((a) => APPARATEN[a].herken.test(q));
  return app.filter(
    (a) =>
      !(a === "licht" && app.includes("buitenlicht")) &&
      !(a === "stop" && (app.includes("stops") || app.includes("buitenstop"))),
  );
}
/** Zet apparaten in het vertrek waar ze horen. Is dat niet zeker, dan blijft het weg. */
export function plaats(app: Apparaat[], plekKamers: Kamer[]): Plek[] {
  const plekken: Plek[] = [];
  for (const a of app) {
    let waar = plekKamers.filter((k) => KAMERS[k].apparaten.includes(a));
    if (!waar.length) {
      const kan = kamers.filter((k) => KAMERS[k].apparaten.includes(a));
      if (kan.length === 1 || a === "wasmachine" || a === "droger") waar = [kan[0]];
    }
    for (const k of waar) {
      const p = plekken.find((x) => x.kamer === k);
      if (p) p.apparaten.push(a);
      else plekken.push({ kamer: k, alles: false, apparaten: [a], anders: "" });
    }
  }
  return plekken;
}
export function merktUit(q: string): string {
  return /sla(at|an)|geslagen|klapt|(valt|vallen).*uit|vlieg|springt|gesprongen|aardlek|trip|goes? out/i.test(
    q,
  )
    ? "slaat"
    : /knipper|flikker|af en toe|flicker/i.test(q)
      ? "knippert"
      : /niks|niet|kapot|stuk|dead|not|broken/i.test(q)
        ? "niks"
        : "";
}

/** De stukken tekst die Sparky begrijpt, als [begin, eind]. */
export function begrepen(q: string): [number, number][] {
  const alle = [
    ...Object.values(KAMERS).map((k) => k.herken),
    ...Object.values(APPARATEN).map((a) => a.herken),
    STUK,
    /groepenkast|perilex|keuring|verbouw\w*|nieuwe keuken|\bspots?\b|\b[13] ?fasen?\b|alles|donker|kost|everything|dark|fuse ?box/i,
  ]
    .flatMap((r): [number, number][] => {
      const m = r.exec(q);
      if (!m) return [];
      let [a, b] = [m.index, m.index + m[0].length];
      while (a > 0 && /[\p{L}\d]/u.test(q[a - 1])) a--;
      while (b < q.length && /[\p{L}\d]/u.test(q[b])) b++;
      return [[a, b]];
    })
    .sort((x, y) => x[0] - y[0]);
  const uit: [number, number][] = [];
  for (const [a, b] of alle) {
    const l = uit.at(-1);
    if (l && a <= l[1]) l[1] = Math.max(l[1], b);
    else uit.push([a, b]);
  }
  return uit;
}

/** Haalt codes uit eigen woorden. Kan het niet met zekerheid, dan null. */
export function herken(q: string): Herkend | null {
  const plekKamers = kamersUit(q);
  const app = apparatenUit(q);
  const klus = (dienst: Dienst, ingevuld: Antwoorden = {}): Herkend => ({
    dienst,
    ingevuld: { ...gedeeld(q), ...ingevuld },
    kamer: null,
  });

  if (ALLES.test(q) && !app.length && !plekKamers.length)
    return {
      dienst: "storing",
      ingevuld: { waar: { soort: "huis", alles: true, plekken: [] } },
      kamer: null,
    };

  if (!STUK.test(q)) {
    if (/renov|verbouw|hele woning/i.test(q)) return klus("renovatie");
    if (/nieuwe keuken|new kitchen/i.test(q)) return klus("keuken");
    if (/groepenkast|stoppenkast|meterkast|fuse ?box|groepen ?tekort/i.test(q))
      return klus("groepenkast", wensen(q));
    if (/laadpaal|laadpunt|ev charger|charging point/i.test(q)) return klus("laadpaal");
    if (/perilex|inductie|kookplaat|fornuis|induction|\bhob\b|cooker/i.test(q))
      return klus("perilex");
    if (
      AANLEG.test(q) &&
      /stopcontact|lamp|spot|dimmer|verlicht|licht|\bgroep\b|outlet|socket|light|circuit/i.test(q)
    )
      return klus("stopcontact_verlichting");
    return null;
  }

  const plekken = plaats(app, plekKamers);
  const merkt = merktUit(q);
  return {
    dienst: "storing",
    ingevuld: {
      ...(plekken.length ? { waar: { soort: "huis" as const, alles: false, plekken } } : {}),
      ...(merkt ? { merkt: { soort: "keuze" as const, code: merkt } } : {}),
    },
    kamer: plekken.length ? null : (plekKamers.find((k) => k !== "meterkast") ?? null),
  };
}

function gedeeld(q: string): Antwoorden {
  if (/\b(3|drie|three)[ -]?(fase|phase)/i.test(q))
    return { fasen: { soort: "keuze", code: "drie" } };
  if (/\b(1|één|een|one|single)[ -]?(fase|phase)/i.test(q))
    return { fasen: { soort: "keuze", code: "een" } };
  return {};
}
function wensen(q: string): Antwoorden {
  const codes = [
    ["koken", /inductie|elektrisch koken|kookplaat|induction|\bhob\b/i],
    ["zon", /zonnepan|solar/i],
    ["laadpaal", /laadpaal|laadpunt|charger/i],
    ["warmtepomp", /warmtepomp|heat pump/i],
  ].flatMap(([c, r]) => ((r as RegExp).test(q) ? [c as string] : []));
  return codes.length ? { wensen: { soort: "meer", codes } } : {};
}

/** Alleen wisselen als de tekst duidelijk in de andere taal is. */
export function taalVan(q: string, nu: Taal): Taal {
  const en = (
    q.match(
      /\b(i|an|the|my|not|is|working|have|how|much|need|what|when|and|want|you|can|please|electrician)\b/gi,
    ) ?? []
  ).length;
  const nl = (q.match(/\b(de|het|een|mijn|niet|als|hoe|wat|ik|en|kost|doet|wil)\b/gi) ?? []).length;
  return en >= 2 && en > nl ? "en" : nl >= 2 && nl > en ? "nl" : nu;
}
