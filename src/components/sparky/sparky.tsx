import { useEffect, useImperativeHandle, useReducer, useRef, useState, type Ref } from "react";
import { telHref } from "@/lib/business";
import { aggregateRating } from "@/data/reviews";
import {
  leegContact,
  T,
  type Advies,
  type BerichtAntwoord,
  type Blok,
  type Contact,
  type Dienst,
  type Foto,
  type FotoCategorie,
  type KantoorVraag,
  type SparkyDienst,
  type Taal,
  type Tekst,
  type Werkbon,
} from "@/lib/sparky/contract";
import { DIENSTEN } from "@/lib/sparky/diensten";
import { vindGevaar } from "@/lib/sparky/gevaar";
import {
  doe,
  herkendNaarActie,
  huidigeVraag,
  huisVan,
  nieuwGesprek,
  type Actie,
  type Gesprek,
} from "@/lib/sparky/gesprek";
import { herken, isVraag, taalVan } from "@/lib/sparky/herken";
import { stuurBij } from "@/lib/sparky/bijsturen";
import { Denkt, DENKTIJD, useVoorbeeldzin, VOORBEELDEN, Zin } from "./bouw";
import { KAMERS } from "@/lib/sparky/huis";
import { leesAntwoord } from "@/lib/sparky/werkbon";
import { Lamp } from "./lamp";
import { Logo } from "./logo";
import {
  AntwoordScherm,
  Adres,
  Begin,
  Check,
  Diensten,
  Gevaar,
  KantoorVraagScherm,
  Klaar,
  Kruis,
  Nagevraagd,
  Opgelost,
  prijsMetExtras,
  UitkomstScherm,
  VraagScherm,
  Wanneer,
  type Omgeving,
} from "./schermen";
import "./sparky.css";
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
  const u = def.uitkomst(g.antwoorden, new Date());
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
      return v && g.antwoorden[v.code] ? leesAntwoord(v, g.antwoorden[v.code], taal) : null;
    case "kamer":
      return v?.huis?.apparaten ? KAMERS[a.kamer].naam[taal] : null;
    case "dienst":
      return DIENSTEN[a.dienst].naam[taal];
    default:
      return null;
  }
}

/** Een korte reactie, zodat de klant merkt dat het antwoord is aangekomen. */
function reactie(g: Gesprek, bijgesteld: boolean): Tekst | null {
  if (g.stap !== "vraag" || !g.zin) return null;
  if (bijgesteld) return T("Oké, aangepast.", "Okay, changed.");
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
  const [denkt, zetDenkt] = useState<{ zin: string; lang: boolean } | null>(null);
  const bezig = denkt !== null;
  const [advies, zetAdvies] = useState<Advies | null>(null);
  const [blok, zetBlok] = useState<Blok | null>(null);
  /** Hoe diep het gesprek was toen er iets werd bijgesteld. */
  const [bijgesteld, zetBijgesteld] = useState(-1);
  const [melding, zetMelding] = useState("");
  const [voorstel, zetVoorstel] = useState<Dienst | null>(null);
  const [verstuurd, zetVerstuurd] = useState<Werkbon | null>(null);
  const venster = useRef<HTMLDialogElement>(null);
  const vak = useRef<HTMLDivElement>(null);
  const podium = useRef<HTMLDivElement>(null);
  const spel = useRef<HTMLDivElement>(null);
  const veld = useRef<HTMLInputElement>(null);
  const bestand = useRef<HTMLInputElement>(null);
  const categorieen = useRef<readonly FotoCategorie[]>(["other"]);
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
    zetVoorstel(null);
    zetVerstuurd(null);
    zetBijgesteld(-1);
    stuur({ type: "opnieuw" });
  };
  const doeOpen = (acties?: Actie[], c?: Partial<Contact>, begin?: string) => {
    if (acties || ["klaar", "opgelost", "gevaar", "antwoord"].includes(g.stap)) opnieuw();
    if (g.stap === "klaar") zetFotos([]);
    if (c) zetContact((oud) => ({ ...oud, ...c }));
    acties?.forEach(stuur);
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

  /* ---------- Elk nieuw scherm begint bovenaan ---------- */
  const vraag = huidigeVraag(g);
  const scherm = bezig ? "denkt" : `${g.stap}:${g.vraag ?? ""}`;
  const vorig = useRef("begin:");
  useEffect(() => {
    podium.current?.scrollTo(0, 0);
    if (vorig.current !== scherm && open && document.activeElement?.tagName !== "INPUT")
      spel.current?.focus({ preventScroll: true });
    vorig.current = scherm;
  }, [scherm, g.kamer, open]);

  /* ---------- Foto's ---------- */
  const kiesFoto = (c: readonly FotoCategorie[] = ["other"]) => {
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
  const volg = async (actie: Actie, zin: string, lang = false, bij = -1) => {
    const ik = ++beurt.current;
    zetDenkt({ zin, lang });
    await new Promise((r) => setTimeout(r, lang ? DENKTIJD.bericht : DENKTIJD.tik));
    if (ik !== beurt.current) return;
    zetDenkt(null);
    zetBijgesteld(bij);
    stuur({ type: "met", zin, actie });
  };
  const tik = (a: Actie) => {
    if (bezig) return;
    if (a.type === "met") return void volg(a.actie, a.zin);
    const zin = zinVan(a, g, taal);
    if (zin === null) return stuur(a);
    void volg(a, zin);
  };
  const zeg = async (ruw: string, vers = false) => {
    const q = ruw.trim().slice(0, 400);
    if (!q || (bezig && !vers)) return;
    const g = vers ? nieuwGesprek() : gesprek;
    const vraag = huidigeVraag(g);
    zetBlok(null);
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
    if (bij) return volg(bij, q, true, bij.type === "bijwerken" ? g.pad.length + 1 : -1);
    const h = herken(q);
    const defect = h?.dienst === "storing" && !/kost|prijs|cost|price|how much/i.test(q);
    if (h && (!isVraag(q) || defect)) {
      if (["antwoord", "nagevraagd", "opgelost"].includes(g.stap) && !g.dienst) opnieuw();
      return volg(herkendNaarActie(h, q), q, true);
    }
    zetVoorstel(h?.dienst ?? null);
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
    zetDenkt({ zin: q, lang: true });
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
      return stuur({
        type: "met",
        zin: q,
        actie: { type: "dienst", dienst: r.dienst, ingevuld: r.ingevuld, woorden: q },
      });
    if (r.soort === "nagevraagd") {
      zetMijn((m) => [...m, berichtId]);
      return stuur({ type: "naar", stap: "nagevraagd", tekst: r.vraagId });
    }
    if (r.soort === "antwoord") zetBlok(r.blok ?? null);
    stuur({
      type: "met",
      zin: q,
      actie: {
        type: "naar",
        stap: "antwoord",
        tekst:
          r.soort === "antwoord"
            ? r.tekst
            : T(
                "Deze chat is er voor klanten met een vraag over elektra.",
                "This chat is for customers with an electrical question.",
              )[nieuweTaal],
      },
    });
  };
  const vraagKantoor = async (q: string, kenmerk: string) => {
    const vraagId = crypto.randomUUID();
    await dienst.vraag({ vraagId, tekst: q, taal, ...(kenmerk ? { kenmerk } : {}) });
    zetMijn((m) => [...m, vraagId]);
    stuur({ type: "naar", stap: "nagevraagd", tekst: vraagId });
  };
  const verstuur = async () => {
    const werkbon = maakWerkbon(g, taal, contact.whatsapp);
    if (!werkbon) return false;
    sleutel.current ||= crypto.randomUUID();
    const r = await dienst.verstuur({ werkbon, contact, fotos, idempotencyKey: sleutel.current });
    if (!r.ok) return false;
    zetVerstuurd(werkbon);
    stuur({ type: "naar", stap: "klaar" });
    return true;
  };

  /* ---------- Een elektricien kijkt mee ---------- */
  const kijktMee = open && g.stap === "check";
  const inhoud = JSON.stringify(g.antwoorden);
  useEffect(() => {
    if (!kijktMee) return;
    let weg = false;
    zetAdvies(null);
    dienst
      .kijkMee({ antwoorden: JSON.parse(inhoud) as Gesprek["antwoorden"], fotos, taal })
      .then((x) => !weg && zetAdvies(x))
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
  const ack = reactie(g, bijgesteld === g.pad.length);
  const o: Omgeving = {
    g,
    taal,
    doe: tik,
    ack: ack ? `${t(ack)} ` : "",
    sluit,
    bel,
    fotos,
    kiesFoto,
    haalWeg,
  };
  const aan = g.stap === "klaar" || g.stap === "opgelost";
  const nacht = g.dienst === "storing" && huisVan(g, "waar").alles && !aan;
  const metTyp = !["gevaar", "adres", "klaar", "kantoorvraag"].includes(g.stap);
  const voorbeeldzin = useVoorbeeldzin(taal, !open);
  const metLamp = ["begin", "klaar"].includes(g.stap);
  const metZin = ["vraag", "check", "uitkomst", "wanneer", "antwoord", "opgelost"].includes(g.stap);
  // Alleen bij het begin staat de foto nog nergens anders op het scherm.
  const los = g.stap === "begin" ? fotos : [];
  const terug = () => {
    if (bezig) {
      beurt.current++;
      return zetDenkt(null);
    }
    stuur({ type: "terug" });
  };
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
        <Lamp sterkte={0.05} />
        <h1>
          <small>{t(T("Elektricien Amsterdam", "Electrician in Amsterdam"))}</small>
          {t(T("Wat is er aan de hand met je stroom?", "What's going on with your power?"))}
        </h1>
        <button
          className="balk"
          onClick={() => doeOpen()}
          aria-label={t(T("Vertel het Sparky", "Tell Sparky"))}
        >
          <span className={g.stap === "begin" || aan ? "schrijft" : ""}>
            {g.stap === "begin" || aan
              ? voorbeeldzin
              : t(T("Verder waar je was", "Continue where you left off"))}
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
        <Pillen
          taal={taal}
          zeg={(x) => doeOpen([], undefined, x)}
          diensten={() => doeOpen([{ type: "naar", stap: "diensten" }])}
        />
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
            {(g.pad.length && g.stap !== "klaar") || bezig ? (
              <button onClick={terug} aria-label={t(T("Terug", "Back"))}>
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
          {melding ? (
            <p className="toast" role="status">
              {melding}
            </p>
          ) : null}
          <div className="podium" ref={podium}>
            <div className="spel" ref={spel} tabIndex={-1}>
              {metLamp && !bezig ? <Lamp sterkte={0.05} aan={aan} /> : null}
              {nieuws && g.stap !== "gevaar" ? (
                <button
                  className="nieuws"
                  onClick={() => stuur({ type: "naar", stap: "nagevraagd", tekst: nieuws.id })}
                >
                  {t(NIEUWS)}
                </button>
              ) : null}
              {!bezig && metZin && g.zin ? <Zin tekst={g.zin} /> : null}
              {denkt ? (
                <Denkt tekst={denkt.zin} taal={taal} lang={denkt.lang} />
              ) : (
                {
                  begin: () => <Begin o={o} start={tik} />,
                  diensten: () => <Diensten o={o} />,
                  vraag: () => (vraag ? <VraagScherm key={vraag.code} o={o} v={vraag} /> : null),
                  check: () => <Check o={o} advies={advies} />,
                  opgelost: () => <Opgelost o={o} />,
                  uitkomst: () => <UitkomstScherm o={o} />,
                  wanneer: () => <Wanneer o={o} />,
                  adres: () => (
                    <Adres
                      o={o}
                      contact={contact}
                      zet={(c) => zetContact((oud) => ({ ...oud, ...c }))}
                      zoek={dienst.zoekAdres}
                      verstuur={verstuur}
                    />
                  ),
                  klaar: () => {
                    const w = verstuurd ?? maakWerkbon(g, taal, contact.whatsapp);
                    return w ? <Klaar o={o} werkbon={w} contact={contact} /> : null;
                  },
                  gevaar: () => <Gevaar o={o} />,
                  antwoord: () => <AntwoordScherm o={o} voorstel={voorstel} blok={blok} />,
                  nagevraagd: () => (
                    <Nagevraagd o={o} vraag={vragen.find((v) => v.id === g.antwoordTekst)} />
                  ),
                  kantoorvraag: () => <KantoorVraagScherm o={o} vraag={vraagKantoor} />,
                }[g.stap]()
              )}
            </div>
          </div>
          <div className="typ" hidden={!metTyp}>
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
