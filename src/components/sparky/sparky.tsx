import {
  useEffect,
  useImperativeHandle,
  useReducer,
  useRef,
  useState,
  type ReactNode,
  type Ref,
} from "react";
import {
  leegContact,
  T,
  type BerichtAntwoord,
  type Contact,
  type Foto,
  type FotoCategorie,
  type KantoorVraag,
  type NieuwePrijs,
  type Prijs,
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
  beurtVan,
  doe,
  herkendNaarActie,
  huidigeVraag,
  huisVan,
  isKlaar,
  metKastFoto,
  type Fase,
  nieuwGesprek,
  terugNaar,
  type Actie,
  type Bewerk,
  type Gesprek,
  type Stand,
} from "@/lib/sparky/gesprek";
import {
  bewaar,
  pogingVoor,
  type Poging,
  bewaarFotos,
  lees,
  leesFotos,
  metGeldigMoment,
  ruimFotosOp,
  teBewarenPoging,
  wis,
  zendingVan,
} from "@/lib/sparky/bewaar";
import { herken, isAlgemeen, isVraag, taalVan } from "@/lib/sparky/herken";
import { stuurBij } from "@/lib/sparky/bijsturen";
import { doorNaar, metingen, stapCode, type Meting } from "@/lib/sparky/meting";
import { TARIEVEN, vraagtTarieven } from "@/lib/sparky/tarieven";
import { uitslagVan } from "@/lib/sparky/uitslag";
import { Denkt, VOORBEELDEN, Zin } from "./bouw";
import { KAMERS } from "@/lib/sparky/huis";
import { leesBlok, leesDag, opMoment } from "@/lib/sparky/moment";
import { prijsMetExtras } from "@/lib/sparky/prijs";
import { bedrag } from "@/lib/sparky/tarief";
import { kenmerkVan, leesAntwoord, leesVoorkeur } from "@/lib/sparky/werkbon";
import { Beeld, KlantProvider, VOLTFIX, type Klant } from "./klant";
import {
  AntwoordScherm,
  Adres,
  Begin,
  Bewaard,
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
  Tijd,
  UitkomstScherm,
  Voorbij,
  VraagScherm,
  Wanneer,
  type Omgeving,
  type Verzonden,
} from "./schermen";
import { Bijschrift, lampsterkte } from "./vorm";
import "./sparky.css";
import "./jas.css";
import "./prijskaart.css";
import { rustig, useScrollen } from "./scrollen";
import { useToetsenbord } from "./toetsenbord";

export type SparkyHandvat = {
  open: (acties?: Actie[], contact?: Partial<Contact>, zin?: string) => void;
  /** Loopt er al een gesprek? Dan gaat een knop op de pagina daarmee verder, in plaats van opnieuw. */
  loopt: () => boolean;
};
type Props = {
  /**
   * Wat er op de pagina zelf staat: alles, alleen de vraag met de knop, of niets. Bij niets opent
   * een knop van de website de chat, via `ref`.
   */
  toon?: "alles" | "vraag" | "niets";
  taal: Taal;
  opTaal: (t: Taal) => void;
  dienst: SparkyDienst;
  /** Naam, logo, kleuren en teksten van het bedrijf. */
  klant?: Klant;
  /** Alleen voor een preview: vangt bellen op in plaats van echt te bellen. */
  opBel?: () => void;
  /** Het gesprek van eerder in dit tabblad is teruggehaald, of er was er geen. */
  opKlaar?: () => void;
  /** Loopt er een gesprek waar de klant mee verder kan? Voor de knoppen op de pagina. */
  opLoopt?: (loopt: boolean) => void;
  /** Waar de focus heen gaat als de knop die de chat opende intussen weg is. */
  terugPlek?: () => HTMLElement | null;
  /** Komt onderin het venster van de chat, bijvoorbeeld de onzichtbare controle tegen spam. */
  extra?: ReactNode;
  /** Meldt elke nieuwe stap één keer per gesprek, zonder antwoorden of gegevens. */
  opStap?: (m: Meting) => void;
  /** Het gesprek is gewist; wat hierna komt, hoort bij een nieuw gesprek. */
  opOpnieuw?: () => void;
  ref?: Ref<SparkyHandvat>;
};
const MAX_FOTOS = 8;
import { vraag as kastVraag } from "@/lib/sparky/kast";
import { kastAan, kastInvoer } from "@/lib/sparky/kast-route";
import { kastTekst } from "@/lib/sparky/kast-taal";
import { doorgeefBericht, gevaarBijDoorgeven } from "@/lib/sparky/doorgeven";
import { KastStap } from "./kast-stap";
const MAX_MB = 10;
/** Zo lang na een antwoord telt een tik niet: een dubbele tik mag niet de volgende vraag raken. */
const DUBBEL = 350;
/** Hoort de chat zo lang niets na het versturen, dan zegt hij eerlijk dat het onduidelijk is. */
const GEDULD = 30_000;
/** Vanaf deze breedte staat de chat als paneel naast de pagina. Zie .paneel in jas.css. */
const BREED = "(min-width: 1024px)";

/** Waarom de server een aanvraag niet aannam, als de klant er iets aan kan doen. */
const WEIGERING: Partial<Record<string, Tekst>> = {
  price_changed: T(
    "De prijs is intussen veranderd. Kijk het overzicht nog een keer na.",
    "The price has changed. Please check the overview again.",
  ),
  moment: T(
    "Dit moment kan niet meer. Kies een nieuw moment.",
    "This time is no longer available. Please pick a new one.",
  ),
  vragen_gewijzigd: T(
    "Onze vragen zijn net vernieuwd. Ververs de pagina en probeer het opnieuw.",
    "Our questions were just updated. Refresh the page and try again.",
  ),
  fotos: T(
    "Een foto versturen lukte niet. Probeer het opnieuw of haal de foto weg.",
    "A photo couldn't be sent. Try again or remove the photo.",
  ),
  controle: T(
    "De controle tegen spam lukte niet. Probeer het opnieuw.",
    "The spam check didn't work. Please try again.",
  ),
};
/** Wat er veranderde, met het oude en het nieuwe bedrag. */
const nieuwBedrag = (was: Prijs | null, nu: NieuwePrijs, taal: Taal, bekend: boolean): string => {
  const [a, b] = [was && bedrag(was.totaalCenten, taal), bedrag(nu.totaalCenten, taal)];
  return taal === "nl"
    ? `De prijs is intussen veranderd: ${a ? `eerst ${a}, nu ${b}` : `nu ${b}`}. ${
        bekend
          ? "Ga je akkoord? Verstuur dan opnieuw."
          : "Ververs de pagina om verder te gaan. Je gegevens blijven staan."
      }`
    : `The price has changed: ${a ? `it was ${a}, now ${b}` : `now ${b}`}. ${
        bekend
          ? "Happy with this? Then send again."
          : "Refresh the page to continue. Your details will still be there."
      }`;
};
/** Bij deze antwoorden heeft de server gekeken: de aanvraag is er niet. */
const ZEKER_NIET = new Set([
  "price_changed",
  "moment",
  "vragen_gewijzigd",
  "ongeldig",
  "gevaar",
  "proef",
]);
/** Staat de chat als eigen plek in de geschiedenis? Dan sluit de terugknop alleen de chat. */
const inGesprek = () => Boolean((history.state as { sparky?: boolean } | null)?.sparky);
const inGeschiedenis = () => {
  if (inGesprek()) return;
  try {
    history.pushState({ ...history.state, sparky: true }, "");
  } catch {
    /* Mag het hier niet, dan sluit alleen het kruisje de chat. */
  }
};

function maakWerkbon(g: Gesprek, taal: Taal, whatsapp: boolean): Werkbon | null {
  if (!g.dienst || !g.voorkeur) return null;
  const def = DIENSTEN[g.dienst];
  const u = opMoment(def.uitkomst(g.antwoorden, new Date()), g.voorkeur);
  const c = def.controle?.(g.antwoorden);
  return {
    versie: 1,
    dienst: g.dienst,
    dienstVersie: def.versie,
    ...(g.kast ? { groepenkastV1: kastInvoer(g.kast, g.eigenWoorden, g.merk) } : {}),
    taal,
    antwoorden: g.antwoorden,
    check: g.check ?? (c ? { vermoeden: c.vermoeden, antwoord: null } : null),
    extras: g.extras,
    eigenWoorden: g.eigenWoorden,
    voorkeur: g.voorkeur,
    getoond: { route: u.route, prijs: g.kast ? null : prijsMetExtras(g, u) },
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
        : hoofdletter(leesVoorkeur(a.voorkeur, taal));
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

export function Sparky({
  taal,
  opTaal,
  dienst,
  klant = VOLTFIX,
  toon: opPagina = "alles",
  opBel,
  opStap,
  opOpnieuw,
  opKlaar,
  opLoopt,
  terugPlek,
  extra,
  ref,
}: Props) {
  const [gesprek, zetGesprek] = useReducer(doe, undefined, nieuwGesprek);
  /**
   * De rem: staat er een aanvraag onderweg, dan verandert er niets aan het gesprek, de gegevens of de
   * foto's. Alleen `verstuur` zelf mag er dan bij, met zetGesprek.
   */
  const bezigMetSturen = useRef(false);
  const stuur = (a: Actie) => {
    if (!bezigMetSturen.current) zetGesprek(a);
  };
  const g = gesprek;
  const [open, zetOpen] = useState(false);
  const [contact, zetContact] = useState(leegContact);
  const [fotos, zetFotos] = useState<Foto[]>([]);
  const [vragen, zetVragen] = useState<KantoorVraag[]>([]);
  const [mijn, zetMijn] = useState<string[]>([]);
  const [gelezen, zetGelezen] = useState<string[]>([]);
  const [tekst, zetTekst] = useState("");
  /** De vraag die Sparky nu opzoekt. Op een tik en op wat het zelf herkent antwoordt het meteen. */
  const [denkt, zetDenkt] = useState<{ zin: string } | null>(null);
  /** Het gesprek zoals het was toen de klant op Wijzig tikte. */
  const [bewerk, zetBewerk] = useState<Bewerk | null>(null);
  const bezig = denkt !== null;
  const [melding, zetMelding] = useState("");
  /** Zonder `id` heeft kantoor de gegevens wel, maar is er nog geen aanvraagnummer. */
  const [verstuurd, zetVerstuurd] = useState<{
    werkbon: Werkbon;
    contact: Contact;
    id: string | null;
  } | null>(null);
  /** De aanvraag is onderweg: het scherm laat dan niets wijzigen, wissen of opnieuw beginnen. */
  const [verstuurt, zetVerstuurt] = useState(false);
  /** De klant staat bij het overzicht. Na een wijziging komt hij daar terug. */
  const [controle, zetControle] = useState(false);
  const [poging, zetPoging] = useState<Poging | null>(null);
  const [zeker, zetZeker] = useState(false);
  /** Hoeveel foto's er al weg zijn, tijdens het versturen. */
  const [fotoStand, zetFotoStand] = useState<[klaar: number, totaal: number] | null>(null);
  /** Deze foto kwam niet aan. */
  const [fotoMis, zetFotoMis] = useState<string | null>(null);
  /** Waarom de laatste poging niet lukte, als dat bekend is. Dat blijft bij de knop staan. */
  const [waarom, zetWaarom] = useState("");
  const [voorgelezen, zetVoorgelezen] = useState("");
  const venster = useRef<HTMLDialogElement>(null);
  const vak = useRef<HTMLDivElement>(null);
  const podium = useRef<HTMLDivElement>(null);
  const laatste = useRef<HTMLDivElement>(null);
  const veld = useRef<HTMLInputElement>(null);
  const bestand = useRef<HTMLInputElement>(null);
  const categorieen = useRef<readonly FotoCategorie[]>(["other"]);
  /** De gekozen foto is het begin van een nieuwe groepenkast. */
  const voorKast = useRef<Fase | boolean>(false);
  const beurt = useRef(0);
  /** De poging die nu onderweg is. Die gaat bij het opslaan altijd voor. */
  const onderwegNu = useRef<Poging | null>(null);
  /** Waar de focus heen gaat als de chat sluit. */
  const opener = useRef<HTMLElement | null>(null);
  const ingang = useRef<HTMLButtonElement>(null);
  const klaarOp = useRef(0);
  const code = useRef("");
  const ontbrekend = useRef(0);
  const [mist, zetMist] = useState(0);
  const mistFotos = (n: number) => {
    ontbrekend.current = n;
    zetMist(n);
  };
  /** De foto's van vóór de wijziging. Die gaan pas echt weg als de wijziging klaar is. */
  const fotosToen = useRef<{ fotos: Foto[]; mist: number } | null>(null);
  /** De prijs die in het overzicht stond. 's Avonds geldt een ander tarief dan een minuut eerder. */
  const prijsGezien = useRef<Prijs | null>(null);
  const kastConcept = useRef<import("@/lib/sparky/kast").Plan | undefined>(undefined);
  const t = (x: Tekst) => x[taal];
  useToetsenbord(vak);
  const { meer, verder, naTik } = useScrollen(podium, laatste, open);

  useEffect(() => dienst.volgVragen(zetVragen), [dienst]);
  useEffect(() => {
    if (!melding) return;
    const id = setTimeout(() => zetMelding(""), 5000);
    return () => clearTimeout(id);
  }, [melding]);

  /* ---------- Meten waar mensen afhaken ---------- */
  const gemeld = useRef(new Set<string>());
  const meld = useRef(opStap);
  meld.current = opStap;
  useEffect(() => {
    if (open) metingen(g, gemeld.current).forEach((m) => meld.current?.(m));
  }, [open, g]);
  const meet = (soort: "geopend" | "doorverwezen" | "fout", stap: string) =>
    meld.current?.({ soort, dienst: g.dienst, stap });

  /* ---------- Openen en sluiten ---------- */
  const opnieuw = () => {
    if (bezigMetSturen.current) return;
    beurt.current++;
    zetPoging(null);
    zetControle(false);
    zetZeker(false);
    gemeld.current = new Set();
    opOpnieuw?.();
    kastConcept.current = undefined;
    zetDenkt(null);
    zetVerstuurd(null);
    zetBewerk(null);
    fotos.forEach((f) => URL.revokeObjectURL(f.url));
    zetFotos([]);
    if (code.current) void bewaarFotos(code.current, []);
    code.current = "";
    mistFotos(0);
    zetFotoMis(null);
    zetWaarom("");
    zetTekst("");
    stuur({ type: "opnieuw" });
  };
  // De waarschuwing zelf is geen gesprek, wat ervoor kwam wel.
  const heeftChat = g.pad.length > (g.stap === "gevaar" ? 1 : 0);
  /** Ook een losse foto is iets om te bewaren. */
  const heeftIets = heeftChat || fotos.length > 0;
  const toon = () => {
    const d = venster.current;
    if (d && !d.open) {
      const nu = document.activeElement;
      opener.current = nu instanceof HTMLElement && nu !== document.body ? nu : null;
      // Naast de pagina blijft de pagina bruikbaar. Op een telefoon vult de chat het scherm.
      if (klant.paneel && matchMedia(BREED).matches) d.show();
      else {
        d.showModal();
        document.documentElement.style.overflow = "hidden";
      }
      meet("geopend", heeftChat ? "verder" : "nieuw");
    }
    inGeschiedenis();
    zetOpen(true);
  };
  const doeOpen = (acties?: Actie[], c?: Partial<Contact>, begin?: string) => {
    // Een knop op de pagina toont dan alleen de lopende chat.
    if (bezigMetSturen.current || poging?.onbekend) return toon();
    if (acties) opnieuw();
    else if (g.stap === "gevaar") stuur({ type: "terug" });
    if (c) zetContact((oud) => ({ ...oud, ...c }));
    if (acties?.length)
      stuur({
        type: "herstel",
        gesprek: acties.reduce((s, a) => {
          const zin = zinVan(a, s, taal);
          return doe(s, zin === null ? a : { type: "met", zin, actie: a });
        }, nieuwGesprek()),
      });
    toon();
    if (begin) void zeg(begin, true);
    // Bij een vraag met knoppen zou het toetsenbord die juist bedekken.
    else if (!acties?.length && ["begin", "gevaar"].includes(g.stap))
      setTimeout(() => veld.current?.focus());
  };
  const naDicht = () => {
    beurt.current++;
    zetDenkt(null);
    document.documentElement.style.overflow = "";
    zetOpen(false);
    const terug = opener.current?.isConnected
      ? opener.current
      : (ingang.current ?? terugPlek?.() ?? null);
    // Is de klant intussen op de pagina bezig, dan pakken we de focus niet af.
    const nu = document.activeElement;
    if (!nu || nu === document.body || venster.current?.contains(nu)) terug?.focus();
    if (inGesprek()) {
      loopt.current = true;
      history.back();
    }
  };
  const sluit = () => venster.current?.close();
  useImperativeHandle(ref, () => ({ open: doeOpen, loopt: () => heeftIets }));

  /* ---------- De terugknop van de telefoon sluit de chat, niet de site ---------- */
  const loopt = useRef(false);
  const laatOpen = useRef(toon);
  laatOpen.current = toon;
  useEffect(() => {
    const terug = () => {
      const staat = venster.current?.open;
      if (loopt.current) {
        loopt.current = false;
        if (staat) inGeschiedenis();
      } else if (inGesprek()) {
        if (!staat) laatOpen.current();
      } else if (staat) venster.current?.close();
    };
    window.addEventListener("popstate", terug);
    // Na verversen blijft de chat dicht. De plek die hij in de geschiedenis had, ruimen we op.
    if (inGesprek() && !venster.current?.open && !loopt.current) {
      loopt.current = true;
      // Was de kast open, dan staat die plek nog boven op die van de chat.
      history.go((history.state as { kast?: unknown }).kast ? -2 : -1);
    }
    return () => window.removeEventListener("popstate", terug);
  }, []);

  /* ---------- Verversen kost niets: het gesprek blijft in dit tabblad ---------- */
  const [teruggehaald, zetTeruggehaald] = useState(false);
  const begonnen = useRef(false);
  begonnen.current = open || g.pad.length > 0;
  useEffect(() => {
    let weg = false;
    const b = lees();
    void ruimFotosOp();
    const haal = async () => {
      if (!b) return;
      const lokaal = b.fotos.length || b.toen?.fotos.length ? await leesFotos(b.id) : [];
      const terug = lokaal.filter((f) => b.fotos.includes(f.id));
      if (weg || (begonnen.current && !b.poging?.onbekend))
        return lokaal.forEach((f) => URL.revokeObjectURL(f.url));
      code.current = b.id;
      zetPoging(b.poging);
      zetControle(b.controle);
      let gesprek = b.poging?.onbekend ? b.gesprek : metGeldigMoment(b.gesprek);
      let bewerkt = b.bewerk;
      // Zijn de foto's weg, dan vragen we ze opnieuw. Anders denkt kantoor dat ze er zijn.
      mistFotos(
        (b.ontbrekend ?? 0) + b.fotos.filter((id) => !terug.some((f) => f.id === id)).length,
      );
      if (ontbrekend.current && !b.poging?.onbekend) {
        zetControle(false);
        const alle: Stand[] = [...gesprek.pad, gesprek];
        const i = alle.findIndex((s) =>
          Object.values(s.antwoorden).some((a) => a?.soort === "foto" && !a.overgeslagen),
        );
        if (i > 0) {
          gesprek = terugNaar(gesprek, i);
          bewerkt = null;
        }
        zetMelding(
          T(
            "Je foto is niet bewaard. Stuur hem opnieuw of ga zonder foto verder.",
            "Your photo wasn't kept. Send it again or continue without it.",
          )[b.taal],
        );
      }
      if (b.taal !== taal) opTaal(b.taal);
      stuur({ type: "herstel", gesprek });
      if (bewerkt) {
        const oud = lokaal.filter((f) => b.toen?.fotos.includes(f.id));
        const kwijt = (b.toen?.fotos.length ?? 0) - oud.length;
        fotosToen.current = b.toen
          ? { fotos: oud, mist: b.toen.mist + kwijt }
          : { fotos: terug, mist: ontbrekend.current };
      }
      for (const f of lokaal)
        if (!terug.includes(f) && !fotosToen.current?.fotos.includes(f)) URL.revokeObjectURL(f.url);
      zetBewerk(bewerkt);
      zetContact(b.contact);
      zetFotos(terug);
      zetMijn(b.mijn);
      zetGelezen(b.gelezen);
      if (b.plan) kastConcept.current = b.plan;
    };
    void haal().finally(() => !weg && zetTeruggehaald(true));
    return () => {
      weg = true;
    };
    // Eén keer, bij het laden van de pagina.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (bewerk || !fotosToen.current) return;
    for (const f of fotosToen.current.fotos) if (!fotos.includes(f)) URL.revokeObjectURL(f.url);
    fotosToen.current = null;
    // Alleen als een wijziging klaar is.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bewerk]);
  const bewaarNu = () => {
    if (!teruggehaald) return;
    // Een foto vóór het eerste bericht telt ook als begin.
    if (verstuurd || !heeftIets) return wis();
    const nu = g.stap === "gevaar" ? doe(g, { type: "terug" }) : g;
    code.current ||= crypto.randomUUID();
    return bewaar({
      id: code.current,
      taal,
      gesprek: nu,
      bewerk,
      plan: kastConcept.current,
      contact,
      controle,
      poging: teBewarenPoging(onderwegNu.current, poging),
      mijn,
      gelezen,
      fotos: fotos.map((f) => f.id),
      ontbrekend: ontbrekend.current,
      toen:
        bewerk && fotosToen.current
          ? { ...fotosToen.current, fotos: fotosToen.current.fotos.map((f) => f.id) }
          : undefined,
    });
  };
  useEffect(
    () => {
      bewaarNu();
    },
    // Alleen bewaren als er echt iets verandert.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      teruggehaald,
      verstuurd,
      g,
      controle,
      poging,
      taal,
      bewerk,
      contact,
      mijn,
      gelezen,
      fotos,
      mist,
    ],
  );
  useEffect(() => {
    if (!teruggehaald) return;
    if (fotos.length) code.current ||= crypto.randomUUID();
    const toen = bewerk ? (fotosToen.current?.fotos ?? []) : [];
    const alle = [...fotos, ...toen.filter((f) => !fotos.includes(f))];
    if (code.current) void bewaarFotos(code.current, verstuurd ? [] : alle);
  }, [teruggehaald, verstuurd, fotos, bewerk]);
  useEffect(() => () => void (document.documentElement.style.overflow = ""), []);

  const klaarMelder = useRef(opKlaar);
  klaarMelder.current = opKlaar;
  useEffect(() => {
    if (teruggehaald) klaarMelder.current?.();
  }, [teruggehaald]);
  const looptMelder = useRef(opLoopt);
  looptMelder.current = opLoopt;
  useEffect(() => {
    if (teruggehaald) looptMelder.current?.(heeftIets);
  }, [teruggehaald, heeftIets]);

  /* ---------- Het nieuwste bericht komt bovenaan, de rest staat erboven ---------- */
  const vraag = huidigeVraag(g);
  const eerder = useRef("");
  const aantal = g.pad.length + (bezig ? 2 : 1);
  /** Het formulier en het overzicht zijn dezelfde beurt, maar wel een ander scherm. */
  const beeld = `${aantal}:${controle}:${poging?.onbekend ?? false}`;
  const metAdvies = g.advies !== null;
  const [stapNu, denktNu] = [useRef(g.stap), useRef(bezig)];
  stapNu.current = g.stap;
  denktNu.current = bezig;
  useEffect(() => {
    const vak = podium.current;
    const el = laatste.current;
    if (!open || !vak || !el) return void (eerder.current = "");
    const boven = el.getBoundingClientRect().top - vak.getBoundingClientRect().top + vak.scrollTop;
    vak.scrollTo({
      top: aantal === 1 ? 0 : boven - 44,
      behavior: eerder.current && !rustig() ? "smooth" : "instant",
    });
    // Op een telefoon bedekt het toetsenbord anders de knoppen van de volgende vraag.
    if (
      eerder.current !== beeld &&
      document.activeElement === veld.current &&
      matchMedia("(pointer: coarse)").matches &&
      !denktNu.current &&
      !["begin", "antwoord"].includes(stapNu.current)
    )
      veld.current?.blur();
    if (eerder.current && eerder.current !== beeld && document.activeElement?.tagName !== "INPUT")
      el.focus({ preventScroll: true });
    eerder.current = beeld;
    // denktNu en stapNu zijn refs en veranderen nooit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aantal, beeld, open]);
  /** Bij een waarschuwing gaat de aandacht daarheen, ook van het toetsenbord en de schermlezer. */
  const gevaarNu = open && g.stap === "gevaar";
  useEffect(() => {
    if (!gevaarNu) return;
    podium.current?.scrollTo({ top: 0, behavior: "instant" });
    podium.current?.querySelector<HTMLElement>("[data-gevaar]")?.focus({ preventScroll: true });
  }, [gevaarNu]);
  useEffect(() => {
    if (!metAdvies) return;
    // Leest de klant intussen iets terug, dan blijft dat staan.
    const [v, l] = [podium.current, laatste.current].map((x) => x?.getBoundingClientRect());
    if (v && l && (l.top > v.bottom || l.bottom < v.top)) return;
    // Eerst groeit het vlak uit, dan pas is te zien hoeveel ruimte het nodig heeft.
    const id = setTimeout(
      () =>
        laatste.current?.lastElementChild?.scrollIntoView({
          block: "nearest",
          behavior: rustig() ? "instant" : "smooth",
        }),
      500,
    );
    return () => clearTimeout(id);
  }, [metAdvies]);

  /* ---------- Foto's ---------- */
  const kiesFoto = (c: readonly FotoCategorie[] = ["other"], kast: Fase | boolean = false) => {
    if (bezigMetSturen.current) return;
    voorKast.current = kast;
    categorieen.current = c;
    bestand.current?.click();
  };
  const voegToe = (lijst: File[]) => {
    if (bezigMetSturen.current) return;
    const soorten = categorieen.current;
    if (
      (g.kast || (kastAan && voorKast.current)) &&
      (lijst.length + fotos.length > 3 ||
        lijst.some(
          (f) => !["image/png", "image/jpeg", "image/webp", "image/heic"].includes(f.type),
        ))
    )
      return zetMelding(
        t(
          T(
            "Kies maximaal drie afbeeldingen (JPG, PNG, WebP of HEIC).",
            "Choose up to three images (JPG, PNG, WebP or HEIC).",
          ),
        ),
      );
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
    mistFotos(Math.max(0, ontbrekend.current - nieuw.length));
    zetFotos([...fotos, ...nieuw]);
    if (voorKast.current && nieuw.length && !bezig)
      return void volg(
        metKastFoto(g, voorKast.current === true ? null : voorKast.current),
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
    if (bezigMetSturen.current) return;
    const f = fotos.find((x) => x.id === id);
    if (f && !fotosToen.current?.fotos.includes(f)) URL.revokeObjectURL(f.url);
    zetFotos(fotos.filter((x) => x.id !== id));
    if (fotoMis === id) zetFotoMis(null);
  };

  /* ---------- Eigen woorden ---------- */
  /** Wat de klant zei en het antwoord erop komen meteen in de chat. */
  const volg = (actie: Actie, zin: string, getypt = false) => {
    beurt.current++;
    beurtKlaar(actie, zin, getypt);
  };
  /** Zet het bericht in de chat. Bij een wijziging komen de latere antwoorden terug. */
  const beurtKlaar = (actie: Actie, zin: string, getypt: boolean) => {
    if (bezigMetSturen.current) return;
    const aangepast = Boolean(bewerk) || actie.type === "bijwerken";
    const a: Actie = { type: "met", zin, actie, getypt, aangepast, bewerk };
    klaarOp.current = performance.now();
    if (bewerk && isKlaar(doe(g, actie), bewerk)) zetBewerk(null);
    stuur(a);
  };
  const tik = (a: Actie) => {
    if (bezig || bezigMetSturen.current) return;
    // Kiest de klant bij de fotovraag zelf hoe hij verdergaat, dan missen we geen oude foto meer.
    if (a.type === "antwoord" && a.antwoord.soort === "foto") mistFotos(0);
    if (a.type === "met") return void volg(a.actie, a.zin);
    const zin = zinVan(a, g, taal);
    if (zin === null) return stuur(a);
    void volg(a, zin);
  };
  /** Klapt een eerder antwoord weer open. */
  const wijzig = (i: number) => {
    if (bezigMetSturen.current) return;
    const s = i === g.pad.length ? g : g.pad[i];
    const terug = terugNaar(g, i);
    fotosToen.current = { fotos, mist: ontbrekend.current };
    zetBewerk({ oud: g, beurt: i, code: terug.stap === "vraag" ? terug.vraag : null });
    stuur({ type: "herstel", gesprek: terug });
    if (s.getypt) {
      zetTekst(s.zin);
      veld.current?.focus();
    }
  };
  /** "Laat zoals het was": ook de foto's zijn dan weer die van daarvoor. */
  const laatZo = () => {
    if (!bewerk || bezigMetSturen.current) return;
    const toen = fotosToen.current;
    if (toen) {
      for (const f of fotos) if (!toen.fotos.includes(f)) URL.revokeObjectURL(f.url);
      zetFotos(toen.fotos);
      mistFotos(toen.mist);
    }
    stuur({ type: "herstel", gesprek: bewerk.oud });
    zetBewerk(null);
    zetTekst("");
  };
  const zeg = async (ruw: string, vers = false) => {
    const q = ruw.trim().slice(0, 400);
    if (!q || (bezig && !vers) || bezigMetSturen.current) return;
    const g = vers ? nieuwGesprek() : gesprek;
    const vraag = huidigeVraag(g);
    const nieuweTaal = taalVan(q, taal);
    if (nieuweTaal !== taal) opTaal(nieuweTaal);
    const gevaar = vindGevaar(q);
    if (gevaar) return stuur({ type: "naar", stap: "gevaar", gevaar });
    if (vraagtTarieven(q))
      return volg(
        {
          type: "naar",
          stap: "antwoord",
          tekst: TARIEVEN.tekst[nieuweTaal],
          blok: TARIEVEN.blok,
          pagina: TARIEVEN.pagina,
        },
        q,
        true,
      );

    if (g.stap === "vraag" && vraag && !isVraag(q)) {
      const plat = q.toLowerCase();
      const optie = /weet (ik )?(het )?niet|geen idee|don'?t know|no idea|not sure/i.test(q)
        ? vraag.opties?.find((x) => x.code === "weet_niet")
        : vraag.opties?.find((x) => [x.naam.nl, x.naam.en].some((n) => n.toLowerCase() === plat));
      if (optie && vraag.soort === "keuze" && !optie.invul)
        return optie.gevaar
          ? stuur({ type: "naar", stap: "gevaar", gevaar: optie.gevaar })
          : volg({ type: "antwoord", antwoord: { soort: "keuze", code: optie.code } }, q, true);
      if (vraag.soort === "tekst")
        return volg(
          { type: "antwoord", antwoord: { soort: "tekst", tekst: q.slice(0, 120) } },
          q,
          true,
        );
    }
    if (
      kastAan &&
      g.dienst !== "storing" &&
      ((g.blok?.soort === "prijskaart" &&
        /ik wil dit laten doen|groepenkast aanvragen|request a fuse box/i.test(q)) ||
        (/inductie/i.test(q) &&
          /later|volgend jaar/i.test(q) &&
          /laadpaal/i.test(q) &&
          !/storing|stroom uit|valt uit/i.test(q)))
    )
      return volg({ type: "dienst", dienst: "groepenkast", woorden: q }, q, true);
    if (g.kast && g.stap === "kast" && !isVraag(q) && herken(q)?.dienst !== "storing") {
      const stap = kastVraag(g.kast);
      if (stap.soort === "tekst")
        return volg({ type: "kast", key: stap.key, waarde: q.slice(0, 3000) }, q, true);
      if (stap.soort === "aantal" && /^[1-9]\d{0,2}$/.test(q))
        return volg({ type: "kast", key: stap.key, waarde: Number(q) }, q, true);
      if (stap.soort === "keuze") {
        const k = stap.keuzes.find((k) =>
          [k.label, kastTekst(k.label, "en")].some((x) => x.toLowerCase() === q.toLowerCase()),
        );
        if (k) return volg({ type: "kast", key: stap.key, waarde: k.waarde }, q, true);
      }
      return zetMelding(
        T(
          "Kies een antwoord bij de vraag hierboven.",
          "Please pick an answer to the question above.",
        )[nieuweTaal],
      );
    }
    // Een goedgekeurd antwoord op precies deze zin gaat voor op de vragen over een klus.
    const bekend = dienst.kent?.(q, nieuweTaal) ?? false;
    const bij = bekend ? null : stuurBij(g, q);
    if (bij) return volg(bij, q, true);
    const h = herken(q);
    const defect = h?.dienst === "storing" && !/kost|prijs|cost|price|how much/i.test(q);
    if (h && !bekend && (!isVraag(q) || defect)) return volg(herkendNaarActie(h, q), q, true);
    if (
      !bekend &&
      !isVraag(q) &&
      (q.split(/\s+/).length < 3 || isAlgemeen(q)) &&
      !/keur|inspect|klacht|complain|factuur|invoice|afspraak|appointment|garantie|warranty/i.test(
        q,
      )
    )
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
    zetDenkt({ zin: q });
    let r: BerichtAntwoord | null = null;
    try {
      r = await dienst.bericht({
        berichtId,
        tekst: q,
        taal: nieuweTaal,
        ...(g.dienst ? { dienst: g.dienst } : {}),
      });
    } catch {
      /* hieronder afgehandeld */
    }
    if (ik !== beurt.current) return;
    zetDenkt(null);
    if (!r) {
      meet("fout", "bericht");
      zetTekst(q);
      return zetMelding(
        T(
          "Dat lukte niet. Je tekst staat er nog, probeer het opnieuw.",
          "That didn't work. Your text is still there, please try again.",
        )[nieuweTaal],
      );
    }
    if (r.soort === "gevaar") return stuur({ type: "naar", stap: "gevaar", gevaar: r.gevaar });
    if (r.soort === "dienst")
      return beurtKlaar(
        { type: "dienst", dienst: r.dienst, ingevuld: r.ingevuld, woorden: q },
        q,
        true,
      );
    if (r.soort === "weet_niet") {
      meet("doorverwezen", "mens");
      return beurtKlaar({ type: "naar", stap: "kantoorvraag", tekst: q }, q, true);
    }
    if (r.soort === "nagevraagd") {
      meet("doorverwezen", "kantoor");
      zetMijn((m) => [...m, berichtId]);
      return beurtKlaar({ type: "naar", stap: "nagevraagd", tekst: r.vraagId }, q, true);
    }
    beurtKlaar(
      {
        type: "naar",
        stap: "antwoord",
        voorstel: h?.dienst ?? null,
        blok: r.soort === "antwoord" ? r.blok : null,
        pagina: r.soort === "antwoord" ? r.pagina : null,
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
    if (!dienst.vraag || bezigMetSturen.current) return;
    const vraagId = crypto.randomUUID();
    try {
      await dienst.vraag({ vraagId, tekst: q, taal, ...(kenmerk ? { kenmerk } : {}) });
    } catch (e) {
      meet("fout", "kantoorvraag");
      throw e;
    }
    meet("doorverwezen", "kantoor");
    zetMijn((m) => [...m, vraagId]);
    beurtKlaar({ type: "naar", stap: "nagevraagd", tekst: vraagId }, q, false);
  };
  useEffect(() => {
    if (controle)
      prijsGezien.current = maakWerkbon(g, taal, contact.whatsapp)?.getoond.prijs ?? null;
    // Alleen als het overzicht opnieuw wordt opgebouwd.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [controle, g]);
  const verstuur = async (): Promise<Verzonden> => {
    const bon = maakWerkbon(g, taal, contact.whatsapp);
    // Twee keer tikken levert maar één aanvraag op.
    if (!bon || bezigMetSturen.current) return "mislukt";
    const [toen, nu] = [prijsGezien.current, bon.getoond.prijs];
    if (!poging?.onbekend && toen && nu && toen.totaalCenten !== nu.totaalCenten) {
      prijsGezien.current = nu;
      zetWaarom(nieuwBedrag(toen, nu, taal, true));
      return "mislukt";
    }
    const p = pogingVoor(
      poging,
      bon,
      contact,
      fotos.map((f) => f.id),
      () => crypto.randomUUID(),
    );
    const zending = zendingVan(p, fotos);
    if (!zending || (ontbrekend.current && !p.onbekend)) {
      zetMelding(
        t(
          p.onbekend
            ? T(
                "De oorspronkelijke foto's ontbreken. Bel ons om je aanvraag te controleren.",
                "The original photos are missing. Call us to check your request.",
              )
            : T(
                "Je foto is niet bewaard. Voeg hem opnieuw toe of ga zonder foto verder.",
                "Your photo wasn't kept. Add it again or continue without it.",
              ),
        ),
      );
      return p.onbekend ? "onbekend" : "mislukt";
    }
    bezigMetSturen.current = true;
    zetVerstuurt(true);
    zetZeker(false);
    zetFotoMis(null);
    zetWaarom("");
    zetFotoStand(zending.fotos.length ? [0, zending.fotos.length] : null);
    let actief = true;
    let klok = 0;
    try {
      const r = await Promise.race([
        dienst.verstuur({
          ...zending,
          idempotencyKey: p.sleutel,
          selectie: p.selectie,
          fotoVoortgang: (klaar, totaal) => actief && zetFotoStand([klaar, totaal]),
          voorPost(selectie) {
            if (!actief) return false;
            onderwegNu.current = { ...p, selectie, onbekend: true };
            if (!bewaarNu()) {
              zetMelding(
                t(
                  T(
                    "Opslag lukt niet. Houd dit tabblad open tot je antwoord krijgt.",
                    "Storage is unavailable. Keep this tab open until you get a response.",
                  ),
                ),
              );
            }
            return true;
          },
        }),
        new Promise<never>((_, mis) => {
          klok = window.setTimeout(() => mis(Error("geen antwoord")), dienst.geduld ?? GEDULD);
        }),
      ]);
      if (!r.ok) {
        // Was al onduidelijk of de vorige poging binnen is, dan telt alleen een antwoord dat dat uitsluit.
        const nogOnbekend = p.onbekend && !ZEKER_NIET.has(r.code);
        zetPoging({ ...(onderwegNu.current ?? p), onbekend: nogOnbekend });
        meet("fout", "versturen");
        zetFotoMis(r.fotoId ?? null);
        const reden = WEIGERING[r.code];
        if (r.nieuwePrijs) {
          // Kent deze pagina de nieuwe prijs nog niet, dan helpt alleen verversen.
          const vers = maakWerkbon(g, taal, contact.whatsapp)?.getoond.prijs?.totaalCenten;
          zetWaarom(
            nieuwBedrag(
              bon.getoond.prijs,
              r.nieuwePrijs,
              taal,
              vers === r.nieuwePrijs.totaalCenten,
            ),
          );
        } else if (reden) zetWaarom(t(reden));
        // Dan staat de klant niet meer bij de verzendknop.
        if (reden && (r.code === "moment" || nogOnbekend)) zetMelding(t(reden));
        // Is het moment intussen voorbij, dan kiest de klant opnieuw. De rest blijft staan.
        if (r.code === "moment") zetGesprek({ type: "herstel", gesprek: metGeldigMoment(g) });
        if (r.code === "gevaar") zetGesprek({ type: "naar", stap: "gevaar" });
        return nogOnbekend ? "onbekend" : "mislukt";
      }
      const u = uitslagVan(r);
      // Geen nummer en niet bewaard: dan is niet zeker dat de aanvraag er is.
      if (u.soort === "onbekend") throw Error("geen nummer");
      zetVerstuurd({ ...zending, id: u.soort === "ontvangen" ? u.id : null });
      const c = zending.contact;
      zetGesprek({
        type: "met",
        zin: `${c.straat} ${c.huisnummer}, ${c.plaats}\n${c.naam}, ${c.telefoon}`,
        actie: { type: "naar", stap: u.soort === "ontvangen" ? "klaar" : "bewaard" },
      });
      return "ok";
    } catch {
      const pogingNu = onderwegNu.current ?? p;
      zetPoging(pogingNu);
      if (!pogingNu.onbekend) {
        meet("fout", "versturen");
        return "mislukt";
      }
      meet("fout", "onbekend");
      return "onbekend";
    } finally {
      actief = false;
      clearTimeout(klok);
      bezigMetSturen.current = false;
      onderwegNu.current = null;
      zetVerstuurt(false);
      zetFotoStand(null);
    }
  };

  /* ---------- Een elektricien kijkt mee ---------- */
  const meekijken = dienst.kijkMee;
  const kijktMee =
    meekijken !== undefined &&
    open &&
    !bezig &&
    g.stap === "check" &&
    !g.advies &&
    (g.meekijken || fotos.some((f) => !f.pdf));
  const inhoud = JSON.stringify(g.antwoorden);
  useEffect(() => {
    if (!kijktMee) return;
    let weg = false;
    meekijken({ antwoorden: JSON.parse(inhoud) as Gesprek["antwoorden"], fotos, taal })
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
    (v) =>
      !verstuurt &&
      mijn.includes(v.id) &&
      v.antwoord &&
      !gelezen.includes(v.id) &&
      v.id !== kijktNaar,
  );
  const huidigBeantwoord = vragen.some((v) => v.id === kijktNaar && v.antwoord);
  useEffect(() => {
    if (huidigBeantwoord) zetGelezen((l) => (l.includes(kijktNaar) ? l : [...l, kijktNaar]));
  }, [huidigBeantwoord, kijktNaar]);
  /* ---------- Een schermlezer leest elk nieuw bericht voor ---------- */
  useEffect(() => {
    if (!open) return void zetVoorgelezen("");
    const id = setTimeout(() => {
      const delen = [
        ...(laatste.current?.querySelectorAll(
          ".vorm h2, .vorm .uitleg, .vorm .zegt, .vorm .wie, .beurt > .terug, .bij, .intro",
        ) ?? []),
      ];
      zetVoorgelezen(
        delen
          .map((x) => x.textContent?.trim())
          .filter(Boolean)
          .join(". "),
      );
    }, 400);
    return () => clearTimeout(id);
  }, [open, aantal, metAdvies, controle, poging?.onbekend, huidigBeantwoord, taal]);

  const NIEUWS = T("Kantoor heeft geantwoord", "The office has replied");

  /* ---------- Scherm ---------- */
  const bel = (e: React.MouseEvent) => {
    const naar = doorNaar((e.currentTarget as HTMLAnchorElement).getAttribute("href") ?? "");
    if (open) meet("doorverwezen", naar);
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
  /** WhatsApp is voor veel klanten de kortste weg naar een mens. */
  const app = (plek: string, bericht?: string) => ({
    href: klant.whatsapp(bericht ?? t(klant.teksten.appBericht), plek, taal),
    target: "_blank",
    rel: "noopener",
    onClick: (e: React.MouseEvent) => {
      meet("doorverwezen", "whatsapp");
      if (!opBel) return;
      e.preventDefault();
      zetMelding(
        t(T("Op de echte site opent hier WhatsApp.", "On the live site this opens WhatsApp.")),
      );
    },
  });
  /**
   * Naar WhatsApp of mail met alles wat al is ingevuld. Bewust geen link: de tekst bevat
   * gegevens van de klant en die horen niet in een klikmeting.
   */
  const geefDoor = (naar: "whatsapp" | "mail", plek: string, vraag?: string) => {
    const nu =
      g.kast?.route === "zelf" && !g.kast.plan && kastConcept.current
        ? { ...g, kast: { ...g.kast, plan: kastConcept.current } }
        : g;
    const gevaar = gevaarBijDoorgeven(nu, vraag);
    if (gevaar) return stuur({ type: "naar", stap: "gevaar", gevaar });
    meet("doorverwezen", naar);
    if (opBel) {
      zetMelding(
        naar === "mail"
          ? t(T("Op de echte site opent hier je mail.", "On the live site this opens your email."))
          : t(T("Op de echte site opent hier WhatsApp.", "On the live site this opens WhatsApp.")),
      );
      return;
    }
    const tekst = doorgeefBericht(nu, taal, contact, fotos.length, klant.bedrijf, vraag);
    if (naar === "whatsapp") {
      window.open(klant.whatsapp(tekst, plek, taal), "_blank", "noopener");
      return;
    }
    const onderwerp = t(T("Vraag via Sparky", "Question via Sparky"));
    window.location.href = `mailto:${klant.mail}?subject=${encodeURIComponent(onderwerp)}&body=${encodeURIComponent(tekst.replaceAll("\n", "\r\n"))}`;
  };
  const beginNieuw = () => {
    if (bezigMetSturen.current) return;
    opnieuw();
  };
  /** Echt alles weg, ook naam en adres. */
  const wisAlles = () => {
    if (bezigMetSturen.current) return;
    opnieuw();
    zetContact(leegContact);
    zetMijn([]);
    zetGelezen([]);
    wis();
  };
  const omgeving = (s: Stand): Omgeving => {
    const ack = reactie(s);
    return {
      klant,
      wijzig: (wat) => {
        const i = beurtVan(g, wat);
        return i > 0 ? () => wijzig(i) : undefined;
      },
      g: { ...s, pad: [] },
      taal,
      doe: tik,
      ack: ack ? t(ack) : "",
      sluit,
      nieuw: beginNieuw,
      verstuurd: verstuurd !== null,
      bel,
      app,
      geefDoor,
      fotos,
      kiesFoto,
      kastFoto: (fase) => kiesFoto(vraagMeterkast.fotos, fase ?? true),
      haalWeg,
      fotoMis,
      plan: kastConcept,
      bewaarPlan: () => void bewaarNu(),
      vast: (id) => dienst.vast?.(id, taal) ?? null,
      kanMeekijken: meekijken !== undefined,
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
      case "kast":
        return s.kast ? (
          <KastStap key={kastVraag(s.kast).key} o={o} oud={bewerk?.oud.kast} />
        ) : null;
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
            zet={(c) => {
              if (!bezigMetSturen.current) zetContact((oud) => ({ ...oud, ...c }));
            }}
            zoek={dienst.zoekAdres}
            verstuur={verstuur}
            controle={controle}
            zetControle={(aan) => {
              if (!bezigMetSturen.current) zetControle(aan);
            }}
            onbekend={poging?.onbekend ?? false}
            bezig={verstuurt}
            waarom={waarom}
            fotoStand={fotoStand}
            mist={mist}
            zonderFoto={() => mistFotos(0)}
          />
        );
      case "klaar":
        return verstuurd?.id ? (
          <Klaar
            o={o}
            werkbon={verstuurd.werkbon}
            contact={verstuurd.contact}
            kenmerk={kenmerkVan(verstuurd.id)}
          />
        ) : null;
      case "bewaard":
        return verstuurd ? (
          <Bewaard o={o} werkbon={verstuurd.werkbon} contact={verstuurd.contact} />
        ) : null;
      case "antwoord":
        return <AntwoordScherm o={o} />;
      case "nagevraagd":
        return <Nagevraagd o={o} vraag={vragen.find((x) => x.id === s.antwoordTekst)} />;
      case "kantoorvraag":
        return <KantoorVraagScherm o={o} vraag={dienst.vraag ? vraagKantoor : undefined} />;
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
    !verstuurt &&
    !poging?.onbekend &&
    i > 0 &&
    (standen[i].getypt ||
      ["begin", "diensten", "kast", "vraag", "check", "wanneer", "dag", "tijd"].includes(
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
        i < standen.length &&
        heeftFoto(standen[i].antwoorden, "foto_meterkast");
      return kast ? fotos.filter((f) => vraagMeterkast.fotos?.includes(f.categorie)) : [];
    }
    const a = standen[i]?.antwoorden[v.code];
    return a?.soort === "foto" && !a.overgeslagen
      ? fotos.filter((f) => v.fotos?.includes(f.categorie))
      : [];
  };
  const aan = g.stap === "klaar" || g.stap === "opgelost";
  // Op het beginscherm staat de lamp bij de vraag zelf, daarna blijft hij boven de chat staan.
  const metLamp = g.stap !== "gevaar" && (bezig || g.stap !== "begin");
  // Een vraag tussendoor dimt de lamp niet: Sparky weet dan nog net zoveel.
  const klus =
    [...standen]
      .reverse()
      .find((s) => !["antwoord", "nagevraagd", "kantoorvraag"].includes(s.stap)) ?? g;
  const nacht = g.dienst === "storing" && huisVan(g, "waar").alles && !aan;
  const metTyp =
    !verstuurd &&
    !["gevaar", "adres", "klaar", "bewaard", ...(dienst.vraag ? ["kantoorvraag"] : [])].includes(
      g.stap,
    );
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
    <a className="rd" href={klant.telefoon.link} onClick={bel}>
      {t(T("Bel", "Call"))}
    </a>
  );

  const { Logo, teksten } = klant;
  return (
    <KlantProvider value={klant}>
      <div className="sparky" lang={taal} style={klant.kleuren as React.CSSProperties | undefined}>
        {opPagina === "alles" ? (
          <header className="top">
            <span className="logo" role="img" aria-label={klant.bedrijf}>
              <Logo />
            </span>
            {taalKnop}
            {belKnop}
          </header>
        ) : null}
        {opPagina === "niets" ? null : (
          <div className="hero">
            <Beeld sterkte={0.06} />
            <h1>
              <small>{t(teksten.boven)}</small>
              {t(teksten.kop)}
            </h1>
            <button ref={ingang} className="balk" onClick={() => doeOpen()}>
              <span>
                {heeftChat
                  ? t(T("Verder met je gesprek", "Continue your chat"))
                  : t(teksten.ingang)}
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
            {verstuurt ? null : heeftChat ? (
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
            <p className="stil">{t(teksten.onder)}</p>
          </div>
        )}

        <dialog
          ref={venster}
          className={`sparky-venster${klant.paneel ? " paneel" : ""}`}
          onClose={naDicht}
          onKeyDown={(e) => {
            // Een gewoon venster sluit de browser zelf met Escape, een paneel niet.
            if (e.key === "Escape" && !venster.current?.matches(":modal")) sluit();
          }}
          aria-label={t(
            T(
              `Chat met ${klant.bot}, de chatbot van ${klant.bedrijf}`,
              `Chat with ${klant.bot}, the ${klant.bedrijf} chatbot`,
            ),
          )}
        >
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
              <span className="logo" role="img" aria-label={klant.bedrijf}>
                <Logo />
              </span>
              {metLamp ? (
                <div className={`lampplek${bezig ? " bezig" : ""}`}>
                  <Beeld sterkte={lampsterkte(klus)} aan={aan && !bezig} />
                </div>
              ) : null}
              {g.stap === "begin" && !bezig ? taalKnop : null}
              {belKnop}
              <button onClick={sluit} aria-label={t(T("Sluiten", "Close"))}>
                <Kruis />
              </button>
            </div>
            {melding ? (
              <p className="toast" role="status">
                {melding}
              </p>
            ) : null}
            <p className="alleen-voorlezen" aria-live="polite">
              {voorgelezen}
            </p>
            <div
              className="podium"
              ref={podium}
              onClickCapture={(e) => {
                if (e.detail && performance.now() - klaarOp.current < DUBBEL) {
                  e.preventDefault();
                  return e.stopPropagation();
                }
                naTik(e);
              }}
            >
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
                          role="group"
                          aria-label={
                            nu
                              ? t(T("Nieuwste bericht", "Latest message"))
                              : t(T("Eerder", "Earlier"))
                          }
                        >
                          {zin ? (
                            <Zin
                              tekst={zin}
                              taal={taal}
                              leest={!s || (nu && s.getypt)}
                              fotos={fotosBij(i)}
                              wijzig={s && teWijzigen(i) ? () => wijzig(i) : undefined}
                            />
                          ) : null}
                          {s ? (
                            <Voorbij.Provider value={!nu}>{bericht(s)}</Voorbij.Provider>
                          ) : (
                            <Denkt taal={taal} />
                          )}
                          {nu && s ? <Bijschrift g={s} taal={taal} /> : null}
                          {nu && bewerk && !bezig && !verstuurt ? (
                            <button className="link" onClick={laatZo}>
                              {t(T("Laat zoals het was", "Leave it as it was"))}
                            </button>
                          ) : null}
                        </div>
                      );
                    })}
              </div>
            </div>
            {meer && g.stap !== "gevaar" ? (
              <div className={`omlaag${["wanneer", "adres"].includes(g.stap) ? " midden" : ""}`}>
                <button onClick={verder} aria-label={t(T("Verder naar beneden", "Scroll down"))}>
                  <svg
                    aria-hidden="true"
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M12 5v14M6 13l6 6 6-6" />
                  </svg>
                </button>
              </div>
            ) : null}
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
                  // Met alleen een foto weten we nog niet wat er is. Dan kiest de klant de klus.
                  if (!q.trim()) {
                    if (fotos.length && g.stap === "begin")
                      tik({
                        type: "met",
                        zin: t(T("Hier is mijn foto", "Here's my photo")),
                        actie: { type: "naar", stap: "diensten" },
                      });
                    else veld.current?.focus();
                    return;
                  }
                  zetTekst("");
                  void zeg(q);
                }}
              >
                <button
                  type="button"
                  className="plus"
                  onClick={() =>
                    kiesFoto(
                      vraag?.soort === "foto"
                        ? vraag.fotos
                        : g.kast
                          ? vraagMeterkast.fotos
                          : undefined,
                    )
                  }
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
                  aria-label={t(T(`Bericht aan ${klant.bot}`, `Message ${klant.bot}`))}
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
              <div className="label">
                <p>
                  {t(teksten.label)}. {t(T("Liever een mens?", "Prefer a person?"))}
                </p>
                {zeker ? (
                  <p className="voetlinks">
                    <span>{t(T("Alles wissen?", "Clear everything?"))}</span>
                    <button
                      type="button"
                      onClick={() => {
                        wisAlles();
                        zetMelding(t(T("Je begint opnieuw.", "Starting over.")));
                      }}
                    >
                      {t(T("Ja, wis alles", "Yes, clear"))}
                    </button>
                    <button type="button" onClick={() => zetZeker(false)}>
                      {t(T("Nee", "No"))}
                    </button>
                  </p>
                ) : (
                  <p className="voetlinks">
                    <a {...app("voet")}>{t(T("App ons", "WhatsApp us"))}</a>
                    <a href={klant.privacy[taal]} target="_blank" rel="noopener">
                      Privacy
                    </a>
                    {heeftChat && !verstuurd && !verstuurt ? (
                      <button type="button" onClick={() => zetZeker(true)}>
                        {t(T("Opnieuw beginnen", "Start over"))}
                      </button>
                    ) : null}
                  </p>
                )}
              </div>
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
          {extra}
        </dialog>
      </div>
    </KlantProvider>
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
