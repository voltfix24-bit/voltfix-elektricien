import { useEffect, useImperativeHandle, useReducer, useRef, useState, type Ref } from "react";
import { telHref } from "@/lib/business";
import { aggregateRating } from "@/data/reviews";
import {
  leegContact,
  T,
  type BerichtAntwoord,
  type Contact,
  type Foto,
  type FotoCategorie,
  type KantoorVraag,
  type SparkyDienst,
  type Taal,
  type Tekst,
  type Vraag,
  type Werkbon,
} from "@/lib/sparky/contract";
import { DIENSTEN } from "@/lib/sparky/diensten";
import { heeftFoto, vraagMeterkast } from "@/lib/sparky/diensten/delen";
import { vindGevaar } from "@/lib/sparky/gevaar";
import {
  doe,
  herkendNaarActie,
  huidigeVraag,
  huisVan,
  isKlaar,
  metKastFoto,
  nieuwGesprek,
  terugNaar,
  type Actie,
  type Bewerk,
  type Gesprek,
  type Stand,
} from "@/lib/sparky/gesprek";
import { herken, isVraag, taalVan } from "@/lib/sparky/herken";
import { stuurBij } from "@/lib/sparky/bijsturen";
import { Denkt, DENKTIJD, useVoorbeeldzin, VOORBEELDEN, Zin } from "./bouw";
import { KAMERS } from "@/lib/sparky/huis";
import { leesBlok, leesDag, opMoment } from "@/lib/sparky/moment";
import { leesAntwoord, leesVoorkeur } from "@/lib/sparky/werkbon";
import { Lamp } from "./lamp";
import { Logo } from "./logo";
import {
  AntwoordScherm,
  Adres,
  Begin,
  Check,
  Dag,
  Diensten,
  Gevaar,
  hoofdletter,
  KantoorVraagScherm,
  Klaar,
  Kruis,
  Nagevraagd,
  Opgelost,
  prijsMetExtras,
  Tijd,
  UitkomstScherm,
  Voorbij,
  VraagScherm,
  Wanneer,
  type Omgeving,
} from "./schermen";
import { Bijschrift, lampsterkte } from "./vorm";
import "./sparky.css";
import "./jas.css";
import "./prijskaart.css";
import { useToetsenbord } from "./toetsenbord";

export type SparkyHandvat = {
  open: (acties?: Actie[], contact?: Partial<Contact>, zin?: string) => void;
};
type Props = {
  taal: Taal;
  opTaal: (t: Taal) => void;
  dienst: SparkyDienst;
  /** Alleen voor een preview: vangt bellen op in plaats van echt te bellen. */
  opBel?: () => void;
  ref?: Ref<SparkyHandvat>;
};
const MAX_FOTOS = 8;
const MAX_MB = 10;

function maakWerkbon(g: Gesprek, taal: Taal, whatsapp: boolean): Werkbon | null {
  if (!g.dienst || !g.voorkeur) return null;
  const def = DIENSTEN[g.dienst];
  const u = opMoment(def.uitkomst(g.antwoorden, new Date()), g.voorkeur);
  const c = def.controle?.(g.antwoorden);
  return {
    versie: 1,
    dienst: g.dienst,
    dienstVersie: def.versie,
    taal,
    antwoorden: g.antwoorden,
    check: g.check ?? (c ? { vermoeden: c.vermoeden, antwoord: null } : null),
    extras: g.extras,
    eigenWoorden: g.eigenWoorden,
    voorkeur: g.voorkeur,
    getoond: { route: u.route, prijs: prijsMetExtras(g, u) },
    whatsapp,
  };
}

/** Het vertrek staat al in het bericht erboven, dus bij één vertrek alleen de apparaten. */
function watErNiet(g: Gesprek, v: Vraag, taal: Taal): string {
  const tekst = leesAntwoord(v, g.antwoorden[v.code], taal);
  const kort =
    g.kamer && huisVan(g, v.code).plekken.length === 1 ? tekst.split(": ").at(-1)! : tekst;
  return kort[0].toUpperCase() + kort.slice(1);
}

/** Wat de klant met een tik zegt. Null: geen beurt in het gesprek, dan reageert het scherm meteen. */
function zinVan(a: Actie, g: Gesprek, taal: Taal): string | null {
  const v = huidigeVraag(g);
  const nl = taal === "nl";
  switch (a.type) {
    case "antwoord":
      if (a.open || !v) return null;
      if (a.antwoord.soort === "foto")
        return a.antwoord.overgeslagen
          ? nl
            ? "Ik heb nu geen foto"
            : "I don't have a photo right now"
          : nl
            ? "Hier is mijn foto"
            : "Here's my photo";
      return leesAntwoord(v, a.antwoord, taal);
    case "verder":
      if (g.stap === "uitkomst") return nl ? "Ik wil een afspraak" : "I'd like an appointment";
      return v && g.antwoorden[v.code] ? watErNiet(g, v, taal) : null;
    case "huis":
      return v
        ? `${watErNiet(g, v, taal)}. ${nl ? "En nog ergens anders" : "And somewhere else"}`
        : null;
    case "dag":
      return hoofdletter(leesDag(a.datum, taal));
    case "voorkeur":
      // De dag staat dan al in de chat.
      return a.voorkeur.soort === "datum" && g.stap === "tijd"
        ? leesBlok(a.voorkeur.blok, taal)
        : leesVoorkeur(a.voorkeur, taal);
    case "kamer":
      return v?.huis?.apparaten ? KAMERS[a.kamer].naam[taal] : null;
    case "dienst":
      return DIENSTEN[a.dienst].naam[taal];
    default:
      return null;
  }
}

/** Een korte reactie, zodat de klant merkt dat het antwoord is aangekomen. */
function reactie(g: Stand): Tekst | null {
  if (g.stap !== "vraag" || !g.zin) return null;
  if (g.aangepast) return T("Oké, aangepast.", "Okay, changed.");
  if (g.dienst === "storing" && g.vraag === "waar")
    return g.kamer ? null : T("Wat vervelend.", "Sorry to hear that.");
  return [
    T("Goed.", "Sure."),
    T("Oké.", "Okay."),
    T("Duidelijk.", "Got it."),
    T("Dank je.", "Thanks."),
  ][g.klaar.length % 4];
}

export function Sparky({ taal, opTaal, dienst, opBel, ref }: Props) {
  const [gesprek, stuur] = useReducer(doe, undefined, nieuwGesprek);
  const g = gesprek;
  const [open, zetOpen] = useState(false);
  const [contact, zetContact] = useState(leegContact);
  const [fotos, zetFotos] = useState<Foto[]>([]);
  const [vragen, zetVragen] = useState<KantoorVraag[]>([]);
  const [mijn, zetMijn] = useState<string[]>([]);
  const [gelezen, zetGelezen] = useState<string[]>([]);
  const [tekst, zetTekst] = useState("");
  /** De beurt van de klant waar Sparky nu op reageert. */
  const [denkt, zetDenkt] = useState<{
    zin: string;
    lang: boolean;
    foto?: boolean;
    zoekt?: boolean;
  } | null>(null);
  /** Het gesprek zoals het was toen de klant op Wijzig tikte. */
  const [bewerk, zetBewerk] = useState<Bewerk | null>(null);
  const bezig = denkt !== null;
  const [melding, zetMelding] = useState("");
  const [verstuurd, zetVerstuurd] = useState<Werkbon | null>(null);
  const venster = useRef<HTMLDialogElement>(null);
  const vak = useRef<HTMLDivElement>(null);
  const podium = useRef<HTMLDivElement>(null);
  const laatste = useRef<HTMLDivElement>(null);
  const veld = useRef<HTMLInputElement>(null);
  const bestand = useRef<HTMLInputElement>(null);
  const categorieen = useRef<readonly FotoCategorie[]>(["other"]);
  /** De gekozen foto is het begin van een nieuwe groepenkast. */
  const voorKast = useRef(false);
  const beurt = useRef(0);
  const sleutel = useRef("");
  const t = (x: Tekst) => x[taal];
  useToetsenbord(vak);

  useEffect(() => dienst.volgVragen(zetVragen), [dienst]);
  useEffect(() => {
    if (!melding) return;
    const id = setTimeout(() => zetMelding(""), 5000);
    return () => clearTimeout(id);
  }, [melding]);

  /* ---------- Openen en sluiten ---------- */
  const opnieuw = () => {
    beurt.current++;
    sleutel.current = "";
    zetDenkt(null);
    zetVerstuurd(null);
    zetBewerk(null);
    zetFotos([]);
    stuur({ type: "opnieuw" });
  };
  const doeOpen = (acties?: Actie[], c?: Partial<Contact>, begin?: string) => {
    if (acties || g.stap === "gevaar") opnieuw();
    if (c) zetContact((oud) => ({ ...oud, ...c }));
    if (acties?.length)
      stuur({
        type: "herstel",
        gesprek: acties.reduce((s, a) => {
          const zin = zinVan(a, s, taal);
          return doe(s, zin === null ? a : { type: "met", zin, actie: a });
        }, nieuwGesprek()),
      });
    if (!venster.current?.open) venster.current?.showModal();
    document.documentElement.style.overflow = "hidden";
    zetOpen(true);
    if (begin) void zeg(begin, true);
    else if (!acties && g.stap === "begin") veld.current?.focus();
  };
  const naDicht = () => {
    beurt.current++;
    zetDenkt(null);
    document.documentElement.style.overflow = "";
    zetOpen(false);
  };
  const sluit = () => venster.current?.close();
  useImperativeHandle(ref, () => ({ open: doeOpen }));
  useEffect(() => () => void (document.documentElement.style.overflow = ""), []);

  /* ---------- Het nieuwste bericht komt bovenaan, de rest staat erboven ---------- */
  const vraag = huidigeVraag(g);
  const eerder = useRef(0);
  const aantal = g.pad.length + (bezig ? 2 : 1);
  const metAdvies = g.advies !== null;
  useEffect(() => {
    const vak = podium.current;
    const el = laatste.current;
    if (!open || !vak || !el) return void (eerder.current = 0);
    const boven = el.getBoundingClientRect().top - vak.getBoundingClientRect().top + vak.scrollTop;
    const rustig = matchMedia("(prefers-reduced-motion: reduce)").matches;
    vak.scrollTo({
      top: aantal === 1 ? 0 : boven - 44,
      behavior: eerder.current && !rustig ? "smooth" : "instant",
    });
    if (eerder.current && eerder.current !== aantal && document.activeElement?.tagName !== "INPUT")
      el.focus({ preventScroll: true });
    eerder.current = aantal;
  }, [aantal, open]);
  useEffect(() => {
    if (!metAdvies) return;
    // Eerst groeit het vlak uit, dan pas is te zien hoeveel ruimte het nodig heeft.
    const id = setTimeout(
      () =>
        laatste.current?.lastElementChild?.scrollIntoView({ block: "nearest", behavior: "smooth" }),
      500,
    );
    return () => clearTimeout(id);
  }, [metAdvies]);

  /* ---------- Foto's ---------- */
  const kiesFoto = (c: readonly FotoCategorie[] = ["other"], kast = false) => {
    voorKast.current = kast;
    categorieen.current = c;
    bestand.current?.click();
  };
  const voegToe = (lijst: File[]) => {
    const soorten = categorieen.current;
    const goed = lijst.filter(
      (f) =>
        (f.type.startsWith("image/") || f.type === "application/pdf") &&
        f.size <= MAX_MB * 1024 * 1024,
    );
    const nieuw: Foto[] = [];
    for (const f of goed.slice(0, MAX_FOTOS - fotos.length)) {
      const alle = [...fotos, ...nieuw];
      const categorie =
        soorten.find((c) => !alle.some((x) => x.categorie === c)) ?? soorten[soorten.length - 1];
      nieuw.push({
        id: crypto.randomUUID(),
        url: URL.createObjectURL(f),
        naam: f.name,
        categorie,
        bestand: f,
        pdf: f.type === "application/pdf",
      });
    }
    if (nieuw.length < lijst.length)
      zetMelding(
        t(
          T(
            `Niet alles past. Kies foto's of een PDF, samen hoogstens ${MAX_FOTOS} en elk tot ${MAX_MB} MB.`,
            `Not everything fits. Choose photos or a PDF, up to ${MAX_FOTOS} in total and ${MAX_MB} MB each.`,
          ),
        ),
      );
    zetFotos([...fotos, ...nieuw]);
    if (voorKast.current && nieuw.length && !bezig)
      return void volg(
        metKastFoto(g),
        t(T("Hier is een foto van mijn groepenkast", "Here's a photo of my fuse box")),
      );
    if (
      nieuw.length &&
      nieuw.length === lijst.length &&
      g.stap !== "begin" &&
      vraag?.soort !== "foto"
    )
      zetMelding(t(T("Je foto gaat mee.", "Your photo is attached.")));
  };
  const haalWeg = (id: string) => {
    const f = fotos.find((x) => x.id === id);
    if (f) URL.revokeObjectURL(f.url);
    zetFotos(fotos.filter((x) => x.id !== id));
  };

  /* ---------- Eigen woorden ---------- */
  /** Toont eerst wat de klant zei, wacht even en reageert dan. */
  const volg = async (actie: Actie, zin: string, lang = false) => {
    const ik = ++beurt.current;
    const foto =
      actie.type === "antwoord"
        ? actie.antwoord.soort === "foto" && !actie.antwoord.overgeslagen
        : heeftFoto(
            actie.type === "dienst"
              ? (actie.ingevuld ?? {})
              : actie.type === "bijwerken"
                ? actie.antwoorden
                : {},
            "foto_meterkast",
          );
    zetDenkt({ zin, lang, foto });
    await new Promise((r) => setTimeout(r, lang ? DENKTIJD.bericht : DENKTIJD.tik));
    if (ik !== beurt.current) return;
    zetDenkt(null);
    beurtKlaar(actie, zin, lang);
  };
  /** Zet het bericht in de chat. Bij een wijziging komen de latere antwoorden terug. */
  const beurtKlaar = (actie: Actie, zin: string, getypt: boolean) => {
    const aangepast = Boolean(bewerk) || actie.type === "bijwerken";
    const a: Actie = { type: "met", zin, actie, getypt, aangepast, bewerk };
    if (bewerk && isKlaar(doe(g, actie), bewerk)) zetBewerk(null);
    stuur(a);
  };
  const tik = (a: Actie) => {
    if (bezig) return;
    if (a.type === "met") return void volg(a.actie, a.zin);
    const zin = zinVan(a, g, taal);
    if (zin === null) return stuur(a);
    void volg(a, zin);
  };
  /** Klapt een eerder antwoord weer open. */
  const wijzig = (i: number) => {
    const s = i === g.pad.length ? g : g.pad[i];
    const terug = terugNaar(g, i);
    zetBewerk({ oud: g, beurt: i, code: terug.stap === "vraag" ? terug.vraag : null });
    stuur({ type: "herstel", gesprek: terug });
    if (s.getypt) {
      zetTekst(s.zin);
      veld.current?.focus();
    }
  };
  const zeg = async (ruw: string, vers = false) => {
    const q = ruw.trim().slice(0, 400);
    if (!q || (bezig && !vers)) return;
    const g = vers ? nieuwGesprek() : gesprek;
    const vraag = huidigeVraag(g);
    const nieuweTaal = taalVan(q, taal);
    if (nieuweTaal !== taal) opTaal(nieuweTaal);
    if (vindGevaar(q)) return stuur({ type: "naar", stap: "gevaar" });

    if (g.stap === "vraag" && vraag && !isVraag(q)) {
      const plat = q.toLowerCase();
      const optie = /weet (ik )?(het )?niet|geen idee|don'?t know|no idea|not sure/i.test(q)
        ? vraag.opties?.find((x) => x.code === "weet_niet")
        : vraag.opties?.find((x) => [x.naam.nl, x.naam.en].some((n) => n.toLowerCase() === plat));
      if (optie && vraag.soort === "keuze" && !optie.invul)
        return optie.gevaar
          ? stuur({ type: "naar", stap: "gevaar" })
          : volg({ type: "antwoord", antwoord: { soort: "keuze", code: optie.code } }, q, true);
      if (vraag.soort === "tekst")
        return volg(
          { type: "antwoord", antwoord: { soort: "tekst", tekst: q.slice(0, 120) } },
          q,
          true,
        );
    }
    const bij = stuurBij(g, q);
    if (bij) return volg(bij, q, true);
    const h = herken(q);
    const defect = h?.dienst === "storing" && !/kost|prijs|cost|price|how much/i.test(q);
    if (h && (!isVraag(q) || defect)) return volg(herkendNaarActie(h, q), q, true);
    if (!isVraag(q) && q.split(/\s+/).length < 3)
      return volg(
        {
          type: "naar",
          stap: "antwoord",
          tekst: T(
            "Ik wil je goed begrijpen. Wat doet het niet, of wat wil je laten doen?",
            "I want to get this right. What isn't working, or what do you need done?",
          )[nieuweTaal],
        },
        q,
        true,
      );

    const ik = ++beurt.current;
    const berichtId = crypto.randomUUID();
    zetDenkt({ zin: q, lang: true, zoekt: true });
    let r: BerichtAntwoord | null = null;
    try {
      const rust = new Promise((klaar) => setTimeout(klaar, DENKTIJD.bericht));
      r = await dienst.bericht({
        berichtId,
        tekst: q,
        taal: nieuweTaal,
        ...(g.dienst ? { dienst: g.dienst } : {}),
      });
      await rust;
    } catch {
      /* hieronder afgehandeld */
    }
    if (ik !== beurt.current) return;
    zetDenkt(null);
    if (!r) {
      zetTekst(q);
      return zetMelding(
        T(
          "Dat lukte niet. Je tekst staat er nog, probeer het opnieuw.",
          "That didn't work. Your text is still there, please try again.",
        )[nieuweTaal],
      );
    }
    if (r.soort === "gevaar") return stuur({ type: "naar", stap: "gevaar" });
    if (r.soort === "dienst")
      return beurtKlaar(
        { type: "dienst", dienst: r.dienst, ingevuld: r.ingevuld, woorden: q },
        q,
        true,
      );
    if (r.soort === "nagevraagd") {
      zetMijn((m) => [...m, berichtId]);
      return beurtKlaar({ type: "naar", stap: "nagevraagd", tekst: r.vraagId }, q, true);
    }
    beurtKlaar(
      {
        type: "naar",
        stap: "antwoord",
        voorstel: h?.dienst ?? null,
        blok: r.soort === "antwoord" ? r.blok : null,
        tekst:
          r.soort === "antwoord"
            ? r.tekst
            : T(
                "Deze chat is er voor klanten met een vraag over elektra.",
                "This chat is for customers with an electrical question.",
              )[nieuweTaal],
      },
      q,
      true,
    );
  };
  const vraagKantoor = async (q: string, kenmerk: string) => {
    const vraagId = crypto.randomUUID();
    await dienst.vraag({ vraagId, tekst: q, taal, ...(kenmerk ? { kenmerk } : {}) });
    zetMijn((m) => [...m, vraagId]);
    beurtKlaar({ type: "naar", stap: "nagevraagd", tekst: vraagId }, q, false);
  };
  const verstuur = async () => {
    const werkbon = maakWerkbon(g, taal, contact.whatsapp);
    if (!werkbon) return false;
    sleutel.current ||= crypto.randomUUID();
    const r = await dienst.verstuur({ werkbon, contact, fotos, idempotencyKey: sleutel.current });
    if (!r.ok) return false;
    zetVerstuurd(werkbon);
    stuur({
      type: "met",
      zin: `${contact.straat} ${contact.huisnummer}, ${contact.plaats}\n${contact.naam}, ${contact.telefoon}`,
      actie: { type: "naar", stap: "klaar" },
    });
    return true;
  };

  /* ---------- Een elektricien kijkt mee ---------- */
  const kijktMee = open && !bezig && g.stap === "check" && !g.advies;
  const inhoud = JSON.stringify(g.antwoorden);
  useEffect(() => {
    if (!kijktMee) return;
    let weg = false;
    dienst
      .kijkMee({ antwoorden: JSON.parse(inhoud) as Gesprek["antwoorden"], fotos, taal })
      .then((x) => !weg && stuur({ type: "advies", advies: x }))
      .catch(() => !weg && stuur({ type: "naar", stap: "uitkomst" }));
    return () => {
      weg = true;
    };
    // De foto's staan vast zodra de klant hier is.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kijktMee, inhoud, taal, dienst]);

  /* ---------- Antwoord van kantoor ---------- */
  const kijktNaar = open && g.stap === "nagevraagd" ? g.antwoordTekst : "";
  const nieuws = vragen.find(
    (v) => mijn.includes(v.id) && v.antwoord && !gelezen.includes(v.id) && v.id !== kijktNaar,
  );
  const huidigBeantwoord = vragen.some((v) => v.id === kijktNaar && v.antwoord);
  useEffect(() => {
    if (huidigBeantwoord) zetGelezen((l) => (l.includes(kijktNaar) ? l : [...l, kijktNaar]));
  }, [huidigBeantwoord, kijktNaar]);
  const NIEUWS = T("Kantoor heeft geantwoord", "The office has replied");

  /* ---------- Scherm ---------- */
  const bel = (e: React.MouseEvent) => {
    if (!opBel) return;
    e.preventDefault();
    opBel();
    zetMelding(
      t(
        T(
          "Op de echte site belt deze knop meteen.",
          "On the live site this button calls right away.",
        ),
      ),
    );
  };
  const beginNieuw = () => {
    opnieuw();
    zetTekst("");
  };
  const omgeving = (s: Stand): Omgeving => {
    const ack = reactie(s);
    return {
      g: { ...s, pad: [] },
      taal,
      doe: tik,
      ack: ack ? t(ack) : "",
      sluit,
      nieuw: beginNieuw,
      verstuurd: verstuurd !== null,
      bel,
      fotos,
      kiesFoto,
      kastFoto: () => kiesFoto(vraagMeterkast.fotos, true),
      haalWeg,
    };
  };
  /** Wat Sparky in deze beurt zegt en laat kiezen. */
  const bericht = (s: Stand) => {
    const o = omgeving(s);
    const v = huidigeVraag(s);
    switch (s.stap) {
      case "begin":
        return <Begin o={o} />;
      case "diensten":
        return <Diensten o={o} />;
      case "vraag":
        return v ? <VraagScherm key={`${v.code}:${s.kamer}`} o={o} v={v} /> : null;
      case "check":
        return <Check o={o} />;
      case "opgelost":
        return <Opgelost o={o} />;
      case "uitkomst":
        return <UitkomstScherm o={o} />;
      case "wanneer":
        return <Wanneer o={o} />;
      case "dag":
        return <Dag o={o} />;
      case "tijd":
        return <Tijd o={o} />;
      case "adres":
        return (
          <Adres
            o={o}
            contact={contact}
            zet={(c) => zetContact((oud) => ({ ...oud, ...c }))}
            zoek={dienst.zoekAdres}
            verstuur={verstuur}
          />
        );
      case "klaar": {
        const w = verstuurd ?? maakWerkbon(o.g, taal, contact.whatsapp);
        return w ? <Klaar o={o} werkbon={w} contact={contact} /> : null;
      }
      case "antwoord":
        return <AntwoordScherm o={o} />;
      case "nagevraagd":
        return <Nagevraagd o={o} vraag={vragen.find((x) => x.id === s.antwoordTekst)} />;
      case "kantoorvraag":
        return <KantoorVraagScherm o={o} vraag={vraagKantoor} />;
      case "gevaar":
        return <Gevaar o={o} />;
    }
  };
  const standen: Stand[] = [...g.pad, g];
  const rondes: (Stand | null)[] = bezig ? [...standen, null] : standen;
  const teWijzigen = (i: number) =>
    !bezig &&
    !bewerk &&
    !verstuurd &&
    i > 0 &&
    (standen[i].getypt ||
      ["begin", "diensten", "vraag", "check", "wanneer", "dag", "tijd"].includes(
        standen[i - 1].stap,
      ));
  /** De foto's die bij dit bericht hoorden. */
  const fotosBij = (i: number): Foto[] => {
    const v = i > 0 ? huidigeVraag(standen[i - 1]) : null;
    if (v?.soort !== "foto") {
      // Of de foto kwam van de prijskaart.
      const kast =
        i > 0 &&
        standen[i - 1].blok?.soort === "prijskaart" &&
        (i < standen.length ? heeftFoto(standen[i].antwoorden, "foto_meterkast") : denkt?.foto);
      return kast ? fotos.filter((f) => vraagMeterkast.fotos?.includes(f.categorie)) : [];
    }
    const a = standen[i]?.antwoorden[v.code];
    const erbij = i < standen.length ? a?.soort === "foto" && !a.overgeslagen : denkt?.foto;
    return erbij ? fotos.filter((f) => v.fotos?.includes(f.categorie)) : [];
  };
  const aan = g.stap === "klaar" || g.stap === "opgelost";
  // Op het beginscherm staat de lamp bij de vraag zelf, daarna blijft hij boven de chat staan.
  const metLamp = g.stap !== "gevaar" && (bezig || g.stap !== "begin");
  // Een vraag tussendoor dimt de lamp niet: Sparky weet dan nog net zoveel.
  const klus =
    [...standen]
      .reverse()
      .find((s) => !["antwoord", "nagevraagd", "kantoorvraag"].includes(s.stap)) ?? g;
  const heeftChat = g.pad.length > 0 && g.stap !== "gevaar";
  const nacht = g.dienst === "storing" && huisVan(g, "waar").alles && !aan;
  const metTyp = !verstuurd && !["gevaar", "adres", "klaar", "kantoorvraag"].includes(g.stap);
  const voorbeeldzin = useVoorbeeldzin(taal, !open);
  // Alleen bij het begin staat de foto nog nergens anders op het scherm.
  const los = g.stap === "begin" ? fotos : [];
  const taalKnop = (
    <button
      onClick={() => opTaal(taal === "nl" ? "en" : "nl")}
      aria-label={taal === "nl" ? "Switch to English" : "Naar Nederlands"}
    >
      {taal === "nl" ? "EN" : "NL"}
    </button>
  );
  const belKnop = (
    <a className="rd" href={telHref} onClick={bel}>
      {t(T("Bel", "Call"))}
    </a>
  );

  return (
    <div className="sparky" lang={taal}>
      <header className="top">
        <span className="logo" role="img" aria-label="VoltFix">
          <Logo />
        </span>
        {taalKnop}
        {belKnop}
      </header>
      <div className="hero">
        <Lamp sterkte={0.06} />
        <h1>
          <small>{t(T("Elektricien Amsterdam", "Electrician in Amsterdam"))}</small>
          {t(T("Wat is er aan de hand met je stroom?", "What's going on with your power?"))}
        </h1>
        <button
          className="balk"
          onClick={() => doeOpen()}
          aria-label={t(T("Vertel het Sparky", "Tell Sparky"))}
        >
          <span className={heeftChat ? "" : "schrijft"}>
            {heeftChat ? t(T("Verder met je gesprek", "Continue your chat")) : voorbeeldzin}
          </span>
          <i>
            <svg
              aria-hidden="true"
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 19V5M5 12l7-7 7 7" />
            </svg>
          </i>
        </button>
        {nieuws ? (
          <button
            className="nieuws"
            onClick={() => {
              doeOpen();
              stuur({ type: "naar", stap: "nagevraagd", tekst: nieuws.id });
            }}
          >
            {t(NIEUWS)}
          </button>
        ) : null}
        {heeftChat ? (
          <button
            className="link"
            onClick={() => {
              beginNieuw();
              doeOpen([]);
            }}
          >
            {t(T("Nieuw gesprek", "New chat"))}
          </button>
        ) : (
          <Pillen
            taal={taal}
            zeg={(x) => doeOpen([], undefined, x)}
            diensten={() =>
              doeOpen([
                {
                  type: "met",
                  zin: t(T("Ik wil iets laten doen", "I want something done")),
                  actie: { type: "naar", stap: "diensten" },
                },
              ])
            }
          />
        )}
        <p className="stil">
          {t(
            T(
              `${aggregateRating.ratingValue.toFixed(1).replace(".", ",")} op Google, ${aggregateRating.reviewCount} reviews. Sparky is de chatbot van VoltFix.`,
              `${aggregateRating.ratingValue.toFixed(1)} on Google, ${aggregateRating.reviewCount} reviews. Sparky is the VoltFix chatbot.`,
            ),
          )}
        </p>
      </div>

      <dialog ref={venster} className="sparky-venster" onClose={naDicht} aria-label="Sparky">
        <div
          ref={vak}
          className={`sp${g.stap === "gevaar" ? " gevaar" : nacht ? " nacht" : ""}`}
          hidden={!open}
        >
          <div className="top">
            {g.stap === "gevaar" ? (
              <button onClick={() => stuur({ type: "terug" })} aria-label={t(T("Terug", "Back"))}>
                <svg
                  aria-hidden="true"
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M15 5l-7 7 7 7" />
                </svg>
              </button>
            ) : null}
            <span className="logo" role="img" aria-label="VoltFix">
              <Logo />
            </span>
            {g.stap === "begin" && !bezig ? taalKnop : null}
            {belKnop}
            <button onClick={sluit} aria-label={t(T("Sluiten", "Close"))}>
              <Kruis />
            </button>
          </div>
          {metLamp ? (
            <div className={`lampplek${bezig ? " bezig" : ""}`}>
              <Lamp sterkte={lampsterkte(klus)} aan={aan && !bezig} />
            </div>
          ) : null}
          {melding ? (
            <p className="toast" role="status">
              {melding}
            </p>
          ) : null}
          <div className="podium" ref={podium}>
            <div className="spel">
              {g.stap === "gevaar"
                ? bericht(g)
                : rondes.map((s, i) => {
                    const nu = i === rondes.length - 1;
                    const zin = s ? s.zin : (denkt?.zin ?? "");
                    return (
                      <div
                        key={i}
                        className={`ronde${nu ? " nu" : ""}`}
                        ref={nu ? laatste : undefined}
                        tabIndex={nu ? -1 : undefined}
                      >
                        {zin ? (
                          <Zin
                            tekst={zin}
                            taal={taal}
                            leest={!s && Boolean(denkt?.lang)}
                            fotos={fotosBij(i)}
                            wijzig={s && teWijzigen(i) ? () => wijzig(i) : undefined}
                          />
                        ) : null}
                        {s ? (
                          <Voorbij.Provider value={!nu}>{bericht(s)}</Voorbij.Provider>
                        ) : (
                          <Denkt
                            taal={taal}
                            lang={Boolean(denkt?.lang)}
                            zoekt={Boolean(denkt?.zoekt)}
                          />
                        )}
                        {nu && s ? <Bijschrift g={s} taal={taal} /> : null}
                        {nu && bewerk && !bezig ? (
                          <button
                            className="link"
                            onClick={() => {
                              stuur({ type: "herstel", gesprek: bewerk.oud });
                              zetBewerk(null);
                              zetTekst("");
                            }}
                          >
                            {t(T("Laat zoals het was", "Leave it as it was"))}
                          </button>
                        ) : null}
                      </div>
                    );
                  })}
            </div>
          </div>
          {nieuws && !bezig && g.stap !== "gevaar" ? (
            <button
              className="nieuws"
              onClick={() => stuur({ type: "naar", stap: "nagevraagd", tekst: nieuws.id })}
            >
              {t(NIEUWS)}
            </button>
          ) : null}
          <div className="typ" hidden={g.stap === "gevaar"}>
            {los.length ? (
              <div className="bijl">
                {los[0].pdf ? null : <img src={los[0].url} alt="" />}
                <span>
                  {los.length === 1
                    ? t(T("Je foto gaat mee.", "Your photo is attached."))
                    : t(T(`${los.length} foto's gaan mee.`, `${los.length} photos attached.`))}
                </span>
                <button
                  onClick={() => haalWeg(los[los.length - 1].id)}
                  aria-label={t(T("Laatste foto weghalen", "Remove last photo"))}
                >
                  <Kruis />
                </button>
              </div>
            ) : null}
            <form
              hidden={!metTyp}
              onSubmit={(e) => {
                e.preventDefault();
                if (bezig) return;
                const q = tekst;
                zetTekst("");
                veld.current?.blur();
                if (!q.trim() && fotos.length && g.stap === "begin")
                  return tik({ type: "dienst", dienst: "storing" });
                void zeg(q);
              }}
            >
              <button
                type="button"
                className="plus"
                onClick={() => kiesFoto(vraag?.soort === "foto" ? vraag.fotos : undefined)}
                aria-label={t(T("Foto toevoegen", "Add a photo"))}
              >
                <svg
                  aria-hidden="true"
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                >
                  <path d="M12 5v14M5 12h14" />
                </svg>
              </button>
              <input
                ref={veld}
                className="q"
                value={tekst}
                onChange={(e) => zetTekst(e.target.value)}
                maxLength={400}
                enterKeyHint="send"
                autoComplete="off"
                aria-label={t(T("Bericht aan Sparky", "Message Sparky"))}
                placeholder={
                  g.stap === "begin"
                    ? t(T("Bijv. de vaatwasser doet niks", "E.g. the dishwasher is dead"))
                    : t(T("Typ je antwoord of vraag", "Type an answer or question"))
                }
              />
              <button aria-label={t(T("Verstuur", "Send"))}>
                <svg
                  aria-hidden="true"
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M12 19V5M5 12l7-7 7 7" />
                </svg>
              </button>
            </form>
            <p className="label">
              {t(T("Sparky is de chatbot van VoltFix", "Sparky is the VoltFix chatbot"))}
            </p>
          </div>
          <input
            ref={bestand}
            type="file"
            accept="image/*,application/pdf"
            multiple
            hidden
            onChange={(e) => {
              const l = [...(e.target.files ?? [])];
              e.target.value = "";
              if (l.length) voegToe(l);
            }}
          />
        </div>
      </dialog>
    </div>
  );
}

const Pillen = ({
  taal,
  zeg,
  diensten,
}: {
  taal: Taal;
  zeg: (zin: string) => void;
  diensten: () => void;
}) => (
  <div className="pillen">
    {VOORBEELDEN.slice(0, 2).map((x) => (
      <button key={x.nl} onClick={() => zeg(x[taal])}>
        {x[taal]}
      </button>
    ))}
    <button onClick={diensten}>{T("Iets laten doen", "Get a job done")[taal]}</button>
  </div>
);
