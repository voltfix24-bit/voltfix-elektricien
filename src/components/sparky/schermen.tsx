import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { business, telHref } from "@/lib/business";
import { prices } from "@/lib/pricing";
import { isPostcode, plaatsInGebied, schoonPostcode } from "@/lib/sparky/adres";
import {
  T,
  type Blok,
  type Contact,
  type Dienst,
  type Foto,
  type FotoCategorie,
  type Kamer,
  type KantoorVraag,
  type Optie,
  type Prijs,
  type Taal,
  type Tekst,
  type Uitkomst,
  type Vraag,
  type Werkbon,
} from "@/lib/sparky/contract";
import { DIENSTEN } from "@/lib/sparky/diensten";
import { heelHuisUit } from "@/lib/sparky/diensten/storing";
import { vindGevaar } from "@/lib/sparky/gevaar";
import { huisVan, plekVan, type Actie, type Gesprek } from "@/lib/sparky/gesprek";
import { APPARATEN, KAMERS } from "@/lib/sparky/huis";
import {
  andereDagen,
  leesBlok,
  leesDag,
  overDagen,
  tariefOp,
  tijdblokken,
  vanIso,
} from "@/lib/sparky/moment";
import { bedrag } from "@/lib/sparky/tarief";
import { leesVoorkeur, werkbonRegels } from "@/lib/sparky/werkbon";
import { BlokView, PrijskaartBlok, Puntjes, Wie, type Spreker } from "./bouw";
import { FotoKnop } from "./prijskaart";
import { Huis } from "./huis";
import { Lamp } from "./lamp";
import { Fasen, Voorbeeld } from "./voorbeeld";
import { Vorm } from "./vorm";

export type Omgeving = {
  g: Gesprek;
  taal: Taal;
  doe: (a: Actie) => void;
  /** Korte reactie op het vorige antwoord, of leeg. */
  ack: string;
  sluit: () => void;
  nieuw: () => void;
  /** De aanvraag is weg: er valt niets meer te wijzigen. */
  verstuurd: boolean;
  bel: (e: React.MouseEvent) => void;
  fotos: Foto[];
  kiesFoto: (categorieen?: readonly FotoCategorie[]) => void;
  /** Een foto als begin van een nieuwe groepenkast. */
  kastFoto: () => void;
  haalWeg: (id: string) => void;
};

/** Waar: deze beurt is al geweest. Dan blijft alleen staan wat er gezegd is. */
export const Voorbij = createContext(false);

/**
 * Eén bericht van Sparky, kantoor of de elektricien. Nu staat het in het witte vlak met de keuzes
 * erbij; is de beurt voorbij, dan blijft het als ballon in de chat staan, met wat er in `toont` stond.
 */
const Kaart = ({
  taal,
  kop,
  zegt = "",
  uitleg,
  wie,
  toont,
  children,
}: {
  taal: Taal;
  kop: string;
  /** Een korte reactie, als eigen ballon boven het vlak. */
  zegt?: string;
  uitleg?: string;
  wie?: Spreker;
  toont?: ReactNode;
  children?: ReactNode;
}) => {
  const voorbij = useContext(Voorbij);
  const mens = wie ? <Wie taal={taal} wie={wie} /> : null;
  const erbij = uitleg ? <p className="uitleg">{uitleg}</p> : null;
  if (voorbij)
    return (
      <section className="beurt voorbij">
        <div className="terug">
          {mens}
          <p>{`${zegt} ${kop}`.trim()}</p>
          {erbij}
          {toont}
        </div>
      </section>
    );
  return (
    <section className="beurt">
      {zegt ? <p className="terug">{zegt}</p> : null}
      <Vorm>
        {mens}
        <h2>{kop}</h2>
        {erbij}
        {toont}
        {children}
      </Vorm>
    </section>
  );
};
export const Vink = () => (
  <svg
    aria-hidden="true"
    width="15"
    height="15"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="4"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M4 13l5 5L20 6" />
  </svg>
);
export const Kruis = () => (
  <svg
    aria-hidden="true"
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="3"
    strokeLinecap="round"
  >
    <path d="M5 5l14 14M19 5L5 19" />
  </svg>
);

/* ---------- Begin en diensten ---------- */
export function Begin({ o }: { o: Omgeving }) {
  const t = (x: Tekst) => x[o.taal];
  const kies = (zin: Tekst, actie: Actie, klasse = "") => (
    <button className={klasse} onClick={() => o.doe({ type: "met", zin: t(zin), actie })}>
      {t(zin)}
    </button>
  );
  const kop = t(T("Vertel het maar. Wat is er aan de hand?", "Tell me. What's going on?"));
  if (useContext(Voorbij)) return <Kaart taal={o.taal} kop={kop} />;
  return (
    <section className="beurt begin">
      <Lamp sterkte={0.06} />
      <h2 className="bij">{kop}</h2>
      <div className="pillen">
        {kies(T("Ik heb een storing", "I have a power problem"), {
          type: "dienst",
          dienst: "storing",
        })}
        {kies(T("Ik wil iets laten doen", "I want something done"), {
          type: "naar",
          stap: "diensten",
        })}
        {kies(T("Vraag over mijn afspraak", "Question about my appointment"), {
          type: "naar",
          stap: "kantoorvraag",
        })}
        <button className="heet" onClick={() => o.doe({ type: "naar", stap: "gevaar" })}>
          {t(T("Ik ruik brandlucht", "I smell burning"))}
        </button>
      </div>
    </section>
  );
}

export function Diensten({ o }: { o: Omgeving }) {
  return (
    <Kaart
      taal={o.taal}
      kop={o.taal === "nl" ? "Wat wil je laten doen?" : "What would you like done?"}
    >
      <div className="keuze">
        {(Object.keys(DIENSTEN) as Dienst[])
          .filter((d) => d !== "storing")
          .map((d) => (
            <button
              key={d}
              aria-pressed={o.g.dienst === d}
              onClick={() => o.doe({ type: "dienst", dienst: d })}
            >
              {DIENSTEN[d].naam[o.taal]}
            </button>
          ))}
        <button
          className="zacht"
          onClick={() =>
            o.doe({
              type: "met",
              zin: o.taal === "nl" ? "Iets anders" : "Something else",
              actie: { type: "naar", stap: "kantoorvraag" },
            })
          }
        >
          {o.taal === "nl" ? "Iets anders" : "Something else"}
        </button>
      </div>
    </Kaart>
  );
}

/* ---------- Vragen ---------- */
export function VraagScherm({ o, v }: { o: Omgeving; v: Vraag }) {
  if (v.soort === "huis" && v.huis)
    return v.huis.apparaten ? <HuisVraag o={o} v={v} /> : <VertrekVraag o={o} v={v} />;
  return (
    <Kaart taal={o.taal} zegt={o.ack} kop={v.titel[o.taal]} uitleg={v.uitleg?.[o.taal]}>
      {v.voorbeeld && v.soort !== "foto" ? <Voorbeeld soort={v.voorbeeld} /> : null}
      {v.soort === "keuze" ? <Keuze o={o} v={v} /> : null}
      {v.soort === "meer" ? <Meer o={o} v={v} /> : null}
      {v.soort === "aantal" ? <Aantal o={o} v={v} /> : null}
      {v.soort === "tekst" ? <TekstVraag o={o} v={v} /> : null}
      {v.soort === "foto" ? <FotoVraag o={o} v={v} /> : null}
    </Kaart>
  );
}

const WEET_NIET = T("Weet ik niet", "I don't know");
const VERDER = T("Verder", "Continue");
/** Elk vrij tekstveld gaat eerst langs de vaste gevaarregel. */
const veilig = (o: Omgeving, tekst: string, verder: () => void) =>
  vindGevaar(tekst) ? o.doe({ type: "naar", stap: "gevaar" }) : verder();

function Keuze({ o, v }: { o: Omgeving; v: Vraag }) {
  const nu = v.code in o.g.antwoorden ? o.g.antwoorden[v.code] : undefined;
  const gekozen = nu?.soort === "keuze" ? nu : null;
  const [open, zetOpen] = useState<Optie | null>(
    () => v.opties?.find((x) => x.code === gekozen?.code && x.invul) ?? null,
  );
  const [tekst, zetTekst] = useState(gekozen?.tekst ?? "");
  const kies = (x: Optie) => {
    if (x.gevaar) return o.doe({ type: "naar", stap: "gevaar" });
    if (x.invul) return zetOpen(x);
    o.doe({ type: "antwoord", antwoord: { soort: "keuze", code: x.code } });
  };
  return (
    <form
      className="keuze"
      onSubmit={(e) => {
        e.preventDefault();
        if (open)
          veilig(o, tekst, () =>
            o.doe({
              type: "antwoord",
              antwoord: {
                soort: "keuze",
                code: open.code,
                ...(tekst.trim() ? { tekst: tekst.trim() } : {}),
              },
            }),
          );
      }}
    >
      {v.opties?.map((x) => (
        <div key={x.code} className="keuze">
          <button
            type="button"
            className={x.gevaar ? "heet" : x.code === "weet_niet" ? "zacht" : ""}
            aria-pressed={(open?.code ?? gekozen?.code) === x.code}
            onClick={() => kies(x)}
          >
            <span>{x.naam[o.taal]}</span>
            {x.tekening ? <Fasen drie={x.tekening === "drie_fasen"} /> : null}
          </button>
          {open?.code === x.code && x.invul ? (
            <>
              <input
                className="los1"
                autoFocus
                maxLength={80}
                value={tekst}
                onChange={(e) => zetTekst(e.target.value)}
                aria-label={x.invul[o.taal]}
                placeholder={x.invul[o.taal]}
              />
              <div className="kn">
                <button className="ja">
                  {tekst.trim()
                    ? VERDER[o.taal]
                    : o.taal === "nl"
                      ? "Verder zonder"
                      : "Continue without"}
                </button>
              </div>
            </>
          ) : null}
        </div>
      ))}
    </form>
  );
}

function Meer({ o, v }: { o: Omgeving; v: Vraag }) {
  const nu = o.g.antwoorden[v.code];
  const codes = nu?.soort === "meer" ? nu.codes : [];
  const zet = (x: Optie) => {
    if (x.alleen) return o.doe({ type: "antwoord", antwoord: { soort: "meer", codes: [x.code] } });
    const echt = codes.filter((c) => !v.opties?.find((y) => y.code === c)?.alleen);
    o.doe({
      type: "antwoord",
      open: true,
      antwoord: {
        soort: "meer",
        codes: echt.includes(x.code) ? echt.filter((c) => c !== x.code) : [...echt, x.code],
      },
    });
  };
  return (
    <>
      <div className="keuze vink">
        {v.opties?.map((x) => (
          <button
            key={x.code}
            className={x.code === "weet_niet" ? "zacht" : ""}
            aria-pressed={codes.includes(x.code)}
            onClick={() => zet(x)}
          >
            <span>{x.naam[o.taal]}</span>
            {x.alleen ? null : (
              <i>
                <Vink />
              </i>
            )}
          </button>
        ))}
      </div>
      <Knoppen>
        <button className="ja" disabled={!codes.length} onClick={() => o.doe({ type: "verder" })}>
          {VERDER[o.taal]}
        </button>
      </Knoppen>
    </>
  );
}

const Knoppen = ({ children }: { children: ReactNode }) => (
  <div className="kn vast">{children}</div>
);

function Aantal({ o, v }: { o: Omgeving; v: Vraag }) {
  const nu = o.g.antwoorden[v.code];
  const n = nu?.soort === "aantal" ? nu.aantallen : {};
  const zet = (code: string, aantal: number) =>
    o.doe({
      type: "antwoord",
      open: true,
      antwoord: { soort: "aantal", aantallen: { ...n, [code]: aantal } },
    });
  const min = o.taal === "nl" ? "Minder" : "Fewer",
    plus = o.taal === "nl" ? "Meer" : "More";
  return (
    <>
      <ul className="tel">
        {v.opties?.map((x) => {
          const aantal = n[x.code] ?? 0;
          return (
            <li key={x.code}>
              <span>{x.naam[o.taal]}</span>
              <button
                aria-label={`${min}: ${x.naam[o.taal]}`}
                disabled={!aantal}
                onClick={() => zet(x.code, aantal - 1)}
              >
                −
              </button>
              <output>{aantal}</output>
              <button
                aria-label={`${plus}: ${x.naam[o.taal]}`}
                disabled={aantal >= 30}
                onClick={() => zet(x.code, aantal + 1)}
              >
                +
              </button>
            </li>
          );
        })}
      </ul>
      <Knoppen>
        <button
          onClick={() => o.doe({ type: "antwoord", antwoord: { soort: "aantal", aantallen: {} } })}
        >
          {WEET_NIET[o.taal]}
        </button>
        <button
          className="ja"
          disabled={!Object.values(n).some((x) => x > 0)}
          onClick={() => o.doe({ type: "verder" })}
        >
          {VERDER[o.taal]}
        </button>
      </Knoppen>
    </>
  );
}

function TekstVraag({ o, v }: { o: Omgeving; v: Vraag }) {
  const nu = o.g.antwoorden[v.code];
  const [tekst, zetTekst] = useState(nu?.soort === "tekst" ? nu.tekst : "");
  const klaar = (x: string) => o.doe({ type: "antwoord", antwoord: { soort: "tekst", tekst: x } });
  return (
    <form
      className="keuze"
      onSubmit={(e) => {
        e.preventDefault();
        if (tekst.trim()) veilig(o, tekst, () => klaar(tekst.trim()));
      }}
    >
      <input
        className="los1"
        maxLength={120}
        value={tekst}
        onChange={(e) => zetTekst(e.target.value)}
        aria-label={v.titel[o.taal]}
        placeholder={v.invoer?.[o.taal]}
      />
      <div className="kn">
        <button type="button" onClick={() => klaar("")}>
          {WEET_NIET[o.taal]}
        </button>
        <button className="ja" disabled={!tekst.trim()}>
          {VERDER[o.taal]}
        </button>
      </div>
    </form>
  );
}

function FotoVraag({ o, v }: { o: Omgeving; v: Vraag }) {
  const nl = o.taal === "nl";
  const mijn = o.fotos.filter((f) => v.fotos?.includes(f.categorie));
  const klaar = (overgeslagen: boolean) =>
    o.doe({ type: "antwoord", antwoord: { soort: "foto", overgeslagen } });
  return (
    <>
      {mijn.length ? <FotoRij fotos={mijn} o={o} /> : <Voorbeeld soort={v.voorbeeld ?? "plek"} />}
      <div className="kn">
        {mijn.length ? (
          <>
            <button onClick={() => o.kiesFoto(v.fotos)}>
              {nl ? "Nog een foto" : "Add another"}
            </button>
            <button className="ja" onClick={() => klaar(false)}>
              {VERDER[o.taal]}
            </button>
          </>
        ) : (
          <>
            <button onClick={() => klaar(true)}>
              {nl ? "Zonder foto verder" : "Continue without"}
            </button>
            <button className="ja" onClick={() => o.kiesFoto(v.fotos)}>
              {v.voorbeeld === "tekening"
                ? nl
                  ? "Toevoegen"
                  : "Add file"
                : nl
                  ? "Foto maken"
                  : "Add photo"}
            </button>
          </>
        )}
      </div>
      {o.g.dienst === "storing" && !mijn.length ? (
        <button className="link" onClick={() => o.doe({ type: "naar", stap: "gevaar" })}>
          {nl ? "Ik ruik of hoor iets vreemds" : "I smell or hear something odd"}
        </button>
      ) : null}
    </>
  );
}

function FotoRij({ fotos, o }: { fotos: Foto[]; o: Omgeving }) {
  const nl = o.taal === "nl";
  return (
    <ul className="fotos">
      {fotos.map((f) => (
        <li key={f.id}>
          {f.pdf ? (
            <span>{f.naam}</span>
          ) : (
            <img src={f.url} alt={nl ? "Jouw foto" : "Your photo"} />
          )}
          <button
            aria-label={nl ? "Foto weghalen" : "Remove photo"}
            onClick={() => o.haalWeg(f.id)}
          >
            <Kruis />
          </button>
        </li>
      ))}
    </ul>
  );
}

/* ---------- Het huis ---------- */
function HuisVraag({ o, v }: { o: Omgeving; v: Vraag }) {
  const { g, taal, doe } = o;
  const h = v.huis!;
  const nl = taal === "nl";
  const huis = huisVan(g, v.code);
  const kapot = h.stand === "kapot";
  const plek = plekVan(g, g.kamer);
  const [andersOpen, zetAnders] = useState(false);
  useEffect(() => zetAnders(false), [g.kamer]);
  const toonAnders = andersOpen || Boolean(plek?.anders);
  const verder = () => veilig(o, plek?.anders ?? "", () => doe({ type: "verder" }));
  const leeg = !huis.alles && !huis.plekken.length;
  const antwoord = (alles: boolean) =>
    doe({ type: "antwoord", antwoord: { soort: "huis", alles, plekken: [] } });

  if (!g.kamer)
    return (
      <Kaart
        taal={taal}
        zegt={leeg ? o.ack : ""}
        kop={leeg ? v.titel[taal] : nl ? "Waar nog meer?" : "Where else?"}
      >
        <Huis
          taal={taal}
          antwoord={huis}
          kamer={null}
          stand={h.stand}
          kiesbaar={h.kamers}
          opKamer={(kamer) => doe({ type: "kamer", kamer })}
        />
        <div className="kn">
          {leeg ? (
            <button onClick={() => antwoord(false)}>{WEET_NIET[taal]}</button>
          ) : (
            <button className="ja" onClick={verder}>
              {VERDER[taal]}
            </button>
          )}
          {leeg && h.alles ? <button onClick={() => antwoord(true)}>{h.alles[taal]}</button> : null}
        </div>
      </Kaart>
    );
  return (
    <Kaart
      taal={taal}
      zegt={h.kamers.length === 1 ? o.ack : `${nl ? "Oké" : "Okay"}, ${plekNaam(g.kamer, taal)}.`}
      kop={
        h.kamers.length === 1 ? v.titel[taal] : nl ? "Wat werkt er niet?" : "What isn't working?"
      }
    >
      <Huis
        taal={taal}
        antwoord={huis}
        kamer={g.kamer}
        stand={h.stand}
        kiesbaar={h.kamers}
        opApparaat={(apparaat) => doe({ type: "apparaat", apparaat })}
      />
      <div className="chips">
        {kapot ? (
          <button aria-pressed={Boolean(plek?.alles)} onClick={() => doe({ type: "alles_hier" })}>
            {nl ? "Niks doet het" : "Nothing works"}
          </button>
        ) : null}
        {KAMERS[g.kamer].apparaten.map((a) => (
          <button
            key={a}
            aria-pressed={Boolean(plek?.apparaten.includes(a))}
            onClick={() => doe({ type: "apparaat", apparaat: a })}
          >
            {APPARATEN[a].naam[taal]}
          </button>
        ))}
        <button
          aria-pressed={toonAnders}
          onClick={() => {
            if (toonAnders) doe({ type: "anders", tekst: null });
            zetAnders(!toonAnders);
          }}
        >
          {nl ? "Iets anders" : "Something else"}
        </button>
      </div>
      {toonAnders ? (
        <input
          className="los1"
          autoFocus={andersOpen}
          maxLength={80}
          value={plek?.anders ?? ""}
          onChange={(e) => doe({ type: "anders", tekst: e.target.value })}
          aria-label={nl ? "Wat dan?" : "What is it?"}
          placeholder={nl ? "Wat dan?" : "What is it?"}
        />
      ) : null}
      <Knoppen>
        {leeg ? (
          <button onClick={() => antwoord(false)}>{WEET_NIET[taal]}</button>
        ) : (
          <button className="ja" onClick={verder}>
            {VERDER[taal]}
          </button>
        )}
      </Knoppen>
      {h.kamers.length > 1 && !leeg ? (
        <button className="link" onClick={() => doe({ type: "huis" })}>
          {nl ? "Ook in een ander deel van het huis" : "Also in another part of the house"}
        </button>
      ) : null}
    </Kaart>
  );
}
/** "de keuken", "het washok", "buiten". */
const plekNaam = (k: Kamer, taal: Taal): string => {
  const naam = KAMERS[k].naam[taal].toLowerCase();
  if (k === "buiten") return naam;
  return taal === "en" ? `the ${naam}` : `${k === "washok" ? "het" : "de"} ${naam}`;
};

function VertrekVraag({ o, v }: { o: Omgeving; v: Vraag }) {
  const { g, taal, doe } = o;
  const huis = huisVan(g, v.code);
  const leeg = !huis.alles && !huis.plekken.length;
  const weetNiet = (
    <button
      onClick={() =>
        doe({ type: "antwoord", antwoord: { soort: "huis", alles: false, plekken: [] } })
      }
      className={v.huis!.alles ? "link" : ""}
    >
      {WEET_NIET[taal]}
    </button>
  );
  return (
    <Kaart
      taal={taal}
      zegt={o.ack}
      kop={v.titel[taal]}
      uitleg={taal === "nl" ? "Je mag er meer aantikken." : "You can tap more than one."}
    >
      <Huis
        taal={taal}
        antwoord={huis}
        kamer={null}
        stand="wens"
        kiesbaar={v.huis!.kamers}
        opKamer={(kamer) => doe({ type: "kamer", kamer })}
      />
      <Knoppen>
        {v.huis!.alles ? (
          <button aria-pressed={huis.alles} onClick={() => doe({ type: "alles" })}>
            {huis.alles
              ? taal === "nl"
                ? "Toch niet alles"
                : "Not everything"
              : v.huis!.alles[taal]}
          </button>
        ) : (
          weetNiet
        )}
        <button className="ja" disabled={leeg} onClick={() => doe({ type: "verder" })}>
          {VERDER[taal]}
        </button>
      </Knoppen>
      {v.huis!.alles && leeg ? weetNiet : null}
    </Kaart>
  );
}

/* ---------- Check, uitkomst en wanneer ---------- */
/** Een elektricien kijkt eerst op afstand mee. */
export function Check({ o }: { o: Omgeving }) {
  const nl = o.taal === "nl";
  const { advies } = o.g;
  const voorbij = useContext(Voorbij);
  const c = o.g.dienst ? DIENSTEN[o.g.dienst].controle?.(o.g.antwoorden) : null;
  if (!c) return null;
  const foto = o.fotos.some((f) => !f.pdf);
  const overslaan = (zin: string) => (
    <button
      className="link"
      onClick={() => o.doe({ type: "met", zin, actie: { type: "naar", stap: "uitkomst" } })}
    >
      {zin}
    </button>
  );
  const [zegt, doeDit] = advies?.tekst.split("\n\n") ?? [];
  return (
    <>
      {advies && o.g.hervat ? null : (
        <Voorbij.Provider value={voorbij || advies !== null}>
          <Kaart
            taal={o.taal}
            kop={
              foto
                ? nl
                  ? "Dank je. Een elektricien bekijkt je foto."
                  : "Thanks. An electrician is looking at your photo."
                : nl
                  ? "Dank je. Een elektricien kijkt met je mee."
                  : "Thanks. An electrician is looking into it."
            }
            uitleg={
              nl
                ? "Misschien kunnen we je op afstand al helpen."
                : "We may be able to help you remotely."
            }
          >
            {advies ? null : (
              <>
                <p className="denkt" role="status">
                  <Puntjes />
                  {nl ? "Even geduld" : "One moment"}
                </p>
                {overslaan(nl ? "Liever niet wachten" : "I'd rather not wait")}
              </>
            )}
          </Kaart>
        </Voorbij.Provider>
      )}
      {advies ? (
        <Kaart taal={o.taal} wie="elektricien" kop={zegt ?? ""} uitleg={doeDit}>
          <div className="kn">
            {advies.knoppen.map((k, i) => (
              <button
                key={k}
                onClick={() =>
                  o.doe({
                    type: "met",
                    zin: k,
                    actie: {
                      type: "check",
                      vermoeden: c.vermoeden,
                      antwoord: i as 0 | 1,
                      klaar: advies.eersteLostOp && i === 0,
                    },
                  })
                }
              >
                {k}
              </button>
            ))}
          </div>
          {overslaan(nl ? "Dat kan of durf ik niet" : "I can't or don't dare to")}
        </Kaart>
      ) : null}
    </>
  );
}

export function Opgelost({ o }: { o: Omgeving }) {
  const nl = o.taal === "nl";
  const straat = o.g.check?.vermoeden === "straat";
  return (
    <Kaart
      taal={o.taal}
      kop={
        straat
          ? nl
            ? "Dan is het een storing in de straat."
            : "Then it's an outage in your street."
          : nl
            ? "Mooi, dan heb je ons niet nodig."
            : "Great, then you don't need us."
      }
      uitleg={
        straat
          ? nl
            ? "De netbeheerder lost dit op. Bel Liander: 0800 9009."
            : "The grid operator fixes this. Call Liander: 0800 9009."
          : nl
            ? "Komt het terug, dan helpen we je graag verder."
            : "If it comes back, we're happy to help."
      }
    >
      <div className="kn">
        <button className="ja" onClick={o.sluit}>
          {nl ? "Bedankt" : "Thanks"}
        </button>
      </div>
      <button
        className="link"
        onClick={() =>
          o.doe({
            type: "met",
            zin: nl ? "Toch een elektricien laten komen" : "Have an electrician come anyway",
            actie: { type: "naar", stap: "uitkomst" },
          })
        }
      >
        {nl ? "Toch een elektricien laten komen" : "Have an electrician come anyway"}
      </button>
    </Kaart>
  );
}

/** De getoonde prijs, met de gekozen extra's erin. */
export function prijsMetExtras(g: Gesprek, u: Uitkomst): Prijs | null {
  if (!u.prijs || !g.dienst) return u.prijs;
  const erbij = (DIENSTEN[g.dienst].extras?.opties ?? []).filter(
    (x) => x.prijs && g.extras.includes(x.code),
  );
  const regels = [
    ...u.prijs.regels,
    ...erbij.map((x) => ({ sleutel: `extra:${x.code}`, aantal: 1, centen: x.prijs! * 100 })),
  ];
  return { ...u.prijs, regels, totaalCenten: regels.reduce((s, r) => s + r.centen * r.aantal, 0) };
}
const VORM: Record<Prijs["vorm"], Tekst> = {
  eerste_uur: T("Eerste uur, met voorrijden", "First hour, call-out included"),
  vast: T("Vaste prijs", "Fixed price"),
  vanaf: T("Vanaf", "From"),
  per_uur: T("Per uur", "Per hour"),
  richtprijs: T("Richtprijs", "Guide price"),
};

export function UitkomstScherm({ o }: { o: Omgeving }) {
  const { g, taal } = o;
  if (!g.dienst) return null;
  const nl = taal === "nl";
  const def = DIENSTEN[g.dienst];
  const u = def.uitkomst(g.antwoorden, new Date());
  const p = prijsMetExtras(g, u);
  const euro = (n: number) => bedrag(n * 100, taal);
  const erin = [
    ...(p?.vorm === "eerste_uur"
      ? [
          nl
            ? `Op werkdagen tussen 8 en 18 uur ${euro(prices.emergencyFirstHour)}, anders ${euro(prices.offHoursFirstHour)}. Met btw.`
            : `Weekdays between 8 am and 6 pm ${euro(prices.emergencyFirstHour)}, otherwise ${euro(prices.offHoursFirstHour)}. VAT included.`,
        ]
      : []),
    ...u.letOp.map((x) => x[taal]),
  ];
  return (
    <Kaart
      taal={taal}
      kop={u.titel[taal]}
      toont={
        <>
          {p ? (
            <div className="prijs">
              <small>{VORM[p.vorm][taal]}</small>
              <span key={p.totaalCenten}>{bedrag(p.totaalCenten, taal)}</span>
            </div>
          ) : null}
          {u.schouwprijs ? (
            <p className="regel">
              <span>{nl ? "Schouw bij jou thuis" : "Visit to your home"}</span>
              <b>{bedrag(u.schouwprijs.totaalCenten, taal)}</b>
            </p>
          ) : null}
        </>
      }
    >
      {p ? null : <Lijst regels={erin} />}
      {p && erin.length ? (
        <details>
          <summary>{nl ? "Hoe zit dit bedrag in elkaar?" : "What's in this amount?"}</summary>
          <Lijst regels={erin} />
        </details>
      ) : null}
      {def.extras ? (
        <details>
          <summary>
            {def.extras.titel[taal]}
            {g.extras.length ? ` (${g.extras.length})` : ""}
          </summary>
          <div className="keuze vink">
            {def.extras.opties.map((x) => (
              <button
                key={x.code}
                aria-pressed={g.extras.includes(x.code)}
                onClick={() => o.doe({ type: "extra", code: x.code })}
              >
                <i>
                  <Vink />
                </i>
                <span>{x.naam[taal]}</span>
                {x.prijs ? <b>+ {euro(x.prijs)}</b> : null}
              </button>
            ))}
          </div>
        </details>
      ) : null}
      <div className="kn">
        <button className="ja" onClick={() => o.doe({ type: "verder" })}>
          {nl ? "Kies een moment" : "Pick a moment"}
        </button>
      </div>
      <button className="link" onClick={o.sluit}>
        {nl ? "Nu niet" : "Not now"}
      </button>
    </Kaart>
  );
}
const Lijst = ({ regels }: { regels: string[] }) => (
  <ul className="letop">
    {regels.map((x) => (
      <li key={x}>{x}</li>
    ))}
  </ul>
);

export const hoofdletter = (x: string) => x[0].toUpperCase() + x.slice(1);
/** Komen we eerst kijken? Dan gaat het moment over de schouw, en die duurt een uur. */
const isSchouw = (g: Gesprek) =>
  g.dienst !== null && DIENSTEN[g.dienst].uitkomst(g.antwoorden, new Date()).route === "schouw";
const BEVESTIGT = T("Kantoor bevestigt de tijd.", "The office confirms the time.");
const UUR = T("Voor de schouw trekken we een uur uit.", "We set aside an hour for the visit.");

/** De drie stappen naar een moment: wanneer, welke dag en hoe laat. */
export function Wanneer({ o }: { o: Omgeving }) {
  const { g, taal } = o;
  if (!g.dienst) return null;
  const dienst = g.dienst;
  const nl = taal === "nl";
  const v = g.voorkeur;
  const oud = v?.soort === "datum" ? v.datum : null;
  const schouw = isSchouw(g);
  const [vandaag, morgen] = [overDagen(0), overDagen(1)];
  const rij = (naam: string, gekozen: boolean, actie: Actie) => (
    <button aria-pressed={gekozen} onClick={() => o.doe({ type: "met", zin: naam, actie })}>
      {naam}
    </button>
  );
  const kan = (datum: string) => tijdblokken(dienst, datum).length > 0;
  return (
    <Kaart
      taal={taal}
      kop={
        schouw
          ? nl
            ? "Wanneer kunnen we komen kijken?"
            : "When can we come and take a look?"
          : nl
            ? "Wanneer komt het uit?"
            : "When suits you?"
      }
      uitleg={
        schouw
          ? `${UUR[taal]} ${BEVESTIGT[taal]}`
          : `${nl ? "Dit is je voorkeur." : "This is your preference."} ${BEVESTIGT[taal]}`
      }
    >
      <div className="keuze">
        {rij(leesVoorkeur({ soort: "zsm" }, taal), v?.soort === "zsm", {
          type: "voorkeur",
          voorkeur: { soort: "zsm" },
        })}
        {kan(vandaag)
          ? rij(nl ? "Vandaag" : "Today", oud === vandaag, { type: "dag", datum: vandaag })
          : null}
        {kan(morgen)
          ? rij(nl ? "Morgen" : "Tomorrow", oud === morgen, { type: "dag", datum: morgen })
          : null}
        {rij(nl ? "Een andere dag" : "Another day", oud !== null && oud > morgen, {
          type: "naar",
          stap: "dag",
        })}
        {dienst === "storing"
          ? null
          : rij(leesVoorkeur({ soort: "later" }, taal), v?.soort === "later", {
              type: "voorkeur",
              voorkeur: { soort: "later" },
            })}
      </div>
    </Kaart>
  );
}

export function Dag({ o }: { o: Omgeving }) {
  const { g, taal } = o;
  if (!g.dienst) return null;
  const nl = taal === "nl";
  return (
    <Kaart
      taal={taal}
      kop={nl ? "Welke dag komt het uit?" : "Which day suits you?"}
      uitleg={
        g.dienst === "storing"
          ? undefined
          : nl
            ? "We komen hiervoor op werkdagen."
            : "We come for this on weekdays."
      }
    >
      <Dagen
        taal={taal}
        dagen={andereDagen(g.dienst)}
        gekozen={g.datum}
        kies={(datum) => o.doe({ type: "dag", datum })}
      />
    </Kaart>
  );
}

/** Dagen op een rij om doorheen te vegen. De maand erboven schuift mee. */
function Dagen({
  taal,
  dagen,
  gekozen,
  kies,
}: {
  taal: Taal;
  dagen: string[];
  gekozen: string | null;
  kies: (datum: string) => void;
}) {
  const nl = taal === "nl";
  const rij = useRef<HTMLDivElement>(null);
  const [eerste, zetEerste] = useState(0);
  const [eind, zetEind] = useState(false);
  const vorm = (opties: Intl.DateTimeFormatOptions, datum: string) =>
    new Intl.DateTimeFormat(nl ? "nl-NL" : "en-GB", opties).format(vanIso(datum));
  const meet = () => {
    const el = rij.current;
    if (!el) return;
    const stap = el.scrollWidth / dagen.length;
    zetEerste(Math.min(dagen.length - 1, Math.max(0, Math.round(el.scrollLeft / stap))));
    zetEind(el.scrollLeft + el.clientWidth >= el.scrollWidth - 4);
  };
  useEffect(() => {
    const el = rij.current;
    const knop = el?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (el && knop) el.scrollLeft = knop.offsetLeft - (el.clientWidth - knop.offsetWidth) / 2;
  }, []);
  const schuif = (kant: 1 | -1) =>
    rij.current?.scrollBy({ left: kant * rij.current.clientWidth * 0.8, behavior: "smooth" });
  const pijl = (kant: 1 | -1, naam: string, uit: boolean) => (
    <button aria-label={naam} disabled={uit} onClick={() => schuif(kant)}>
      <svg
        aria-hidden="true"
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d={kant < 0 ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"} />
      </svg>
    </button>
  );
  return (
    <div className="dagen">
      <div className="maand">
        <b>{hoofdletter(vorm({ month: "long", year: "numeric" }, dagen[eerste]))}</b>
        {pijl(-1, nl ? "Eerdere dagen" : "Earlier days", eerste === 0)}
        {pijl(1, nl ? "Latere dagen" : "Later days", eind)}
      </div>
      <div className="strook" ref={rij} onScroll={meet}>
        {dagen.map((datum) => (
          <button
            key={datum}
            aria-label={leesDag(datum, taal)}
            aria-pressed={gekozen === datum}
            onClick={() => kies(datum)}
          >
            <small>{vorm({ weekday: "short" }, datum).slice(0, nl ? 2 : 3)}</small>
            <b>{vanIso(datum).getDate()}</b>
            <small>{vorm({ month: "short" }, datum).replace(".", "").slice(0, 3)}</small>
          </button>
        ))}
      </div>
    </div>
  );
}

export function Tijd({ o }: { o: Omgeving }) {
  const { g, taal } = o;
  if (!g.dienst || !g.datum) return null;
  const { datum, dienst, voorkeur } = g;
  const nl = taal === "nl";
  const dag = hoofdletter(leesDag(datum, taal));
  return (
    <Kaart
      taal={taal}
      // Koos de klant "Morgen", dan is de datum erbij prettig. Anders staat hij er al.
      zegt={g.zin === dag ? "" : `${dag}.`}
      kop={nl ? "Hoe laat komt het uit?" : "What time suits you?"}
      uitleg={[
        nl ? "Tussen die tijden komt er iemand langs." : "Someone comes by between those times.",
        ...(dienst === "storing"
          ? [
              nl
                ? "Het bedrag is voor het eerste uur, met voorrijden."
                : "The amount is for the first hour, call-out included.",
            ]
          : isSchouw(g)
            ? [UUR[taal]]
            : []),
        BEVESTIGT[taal],
      ].join(" ")}
    >
      <div className="keuze">
        {tijdblokken(dienst, datum).map((blok) => (
          <button
            key={blok}
            aria-pressed={voorkeur?.soort === "datum" && voorkeur.blok === blok}
            onClick={() => o.doe({ type: "voorkeur", voorkeur: { soort: "datum", datum, blok } })}
          >
            <span>{leesBlok(blok, taal)}</span>
            {dienst === "storing" ? (
              <b>{bedrag(prices[tariefOp(datum, blok)] * 100, taal)}</b>
            ) : null}
          </button>
        ))}
      </div>
    </Kaart>
  );
}

/* ---------- Adres ---------- */
export function Adres({
  o,
  contact,
  zet,
  zoek,
  verstuur,
}: {
  o: Omgeving;
  contact: Contact;
  zet: (c: Partial<Contact>) => void;
  zoek: (pc: string, nr: string) => Promise<{ straat: string; plaats: string } | null>;
  verstuur: () => Promise<boolean>;
}) {
  const nl = o.taal === "nl";
  const [open, zetOpen] = useState(Boolean(contact.straat && !plaatsInGebied(contact.postcode)));
  const [fout, zetFout] = useState("");
  const [bezig, zetBezig] = useState(false);
  const beurt = useRef(0);
  const goed = isPostcode(contact.postcode);
  const buiten = goed && !plaatsInGebied(contact.postcode);
  const adres = async (nieuw: Partial<Contact>) => {
    const c = { ...contact, ...nieuw };
    const ik = ++beurt.current;
    zet({ ...nieuw, straat: "", plaats: "" });
    zetOpen(false);
    if (!isPostcode(c.postcode) || !/^\d/.test(c.huisnummer.trim())) return;
    const r = await zoek(schoonPostcode(c.postcode), c.huisnummer).catch(() => null);
    if (ik !== beurt.current) return;
    if (r) zet(r);
    else zetOpen(true);
  };
  const stuur = async (e: React.FormEvent) => {
    e.preventDefault();
    const c = contact;
    const f = !goed
      ? T(
          "Vul een volledige postcode in, bijvoorbeeld 1053 MV.",
          "Enter a full postcode, for example 1053 MV.",
        )
      : !/^\d/.test(c.huisnummer.trim())
        ? T("Vul je huisnummer in.", "Enter your house number.")
        : !c.straat.trim() || !c.plaats.trim()
          ? T("Vul je straat en plaats in.", "Enter your street and city.")
          : !c.naam.trim()
            ? T("Vul je naam in.", "Enter your name.")
            : c.telefoon.replace(/\D/g, "").length < 10
              ? T(
                  "Vul een nummer van minstens 10 cijfers in.",
                  "Enter a number of at least 10 digits.",
                )
              : null;
    if (f) return zetFout(f[o.taal]);
    zetFout("");
    zetBezig(true);
    const gelukt = await verstuur().catch(() => false);
    if (!gelukt) {
      zetBezig(false);
      zetFout(
        nl
          ? `Versturen lukte niet. Alles staat er nog: probeer het opnieuw of bel ${business.phoneDisplay}.`
          : `Sending failed. Nothing is lost: try again or call ${business.phoneDisplay}.`,
      );
    }
  };
  const veld = (
    label: string,
    k: "straat" | "plaats" | "naam" | "telefoon",
    extra: React.InputHTMLAttributes<HTMLInputElement> = {},
  ) => (
    <label>
      <span>{label}</span>
      <input value={contact[k]} onChange={(e) => zet({ [k]: e.target.value })} {...extra} />
    </label>
  );
  return (
    <Kaart taal={o.taal} kop={nl ? "Waar mogen we heen?" : "Where should we go?"}>
      <form className="formulier" onSubmit={stuur} noValidate>
        <div className="veld">
          <label>
            <span>Postcode</span>
            <input
              value={contact.postcode}
              onChange={(e) => adres({ postcode: e.target.value })}
              placeholder="1053 MV"
              maxLength={7}
              autoComplete="postal-code"
              autoCapitalize="characters"
            />
          </label>
          <label>
            <span>{nl ? "Huisnummer" : "Number"}</span>
            <input
              value={contact.huisnummer}
              onChange={(e) => adres({ huisnummer: e.target.value })}
              placeholder="12"
              maxLength={12}
            />
          </label>
          {open ? (
            <>
              {veld(nl ? "Straat" : "Street", "straat", { autoComplete: "address-line1" })}
              {veld(nl ? "Plaats" : "City", "plaats", { autoComplete: "address-level2" })}
            </>
          ) : contact.straat ? (
            <div className="vond">
              <span>
                <b>
                  {contact.straat} {contact.huisnummer}
                </b>
                <small>{contact.plaats}</small>
              </span>
              <button type="button" onClick={() => zetOpen(true)}>
                {nl ? "Wijzig" : "Edit"}
              </button>
            </div>
          ) : null}
        </div>
        {buiten ? (
          <p className="tip">
            {nl
              ? "Dit ligt buiten ons vaste gebied. Vraag het gerust aan, kantoor kijkt of we kunnen komen."
              : "This is outside our regular area. Send your request and the office will check if we can come."}
          </p>
        ) : null}
        <div className="veld">
          {veld(nl ? "Naam" : "Name", "naam", { autoComplete: "name" })}
          {veld(nl ? "Telefoon" : "Phone", "telefoon", { type: "tel", autoComplete: "tel" })}
          <label className="wa">
            <span>{nl ? "Ook via WhatsApp" : "Also on WhatsApp"}</span>
            <input
              type="checkbox"
              role="switch"
              checked={contact.whatsapp}
              onChange={(e) => zet({ whatsapp: e.target.checked })}
            />
          </label>
        </div>
        {fout ? (
          <p className="fout" role="alert">
            {fout}
          </p>
        ) : null}
        <div className="kn">
          <button className="ja" disabled={bezig}>
            {bezig ? (nl ? "Versturen…" : "Sending…") : nl ? "Vraag aan" : "Send request"}
          </button>
        </div>
        <p className="stil" style={{ textAlign: "center" }}>
          {nl
            ? "Je gegevens gaan naar kantoor, niet naar de AI."
            : "Your details go to the office, not to the AI."}
        </p>
      </form>
    </Kaart>
  );
}

/* ---------- Klaar ---------- */
export function Bon({ regels }: { regels: [string, string][] }) {
  return (
    <div className="bon">
      {regels.map(([k, v]) => (
        <div key={k}>
          <span>{k}</span>
          <b>{v}</b>
        </div>
      ))}
    </div>
  );
}
export function Klaar({
  o,
  werkbon,
  contact,
}: {
  o: Omgeving;
  werkbon: Werkbon;
  contact: Contact;
}) {
  const [bon, zetBon] = useState(false);
  const nl = o.taal === "nl";
  const naam = (w: Werkbon) => {
    const c = DIENSTEN[w.dienst].controle?.(w.antwoorden);
    return (c?.titel ?? DIENSTEN[w.dienst].naam)[o.taal];
  };
  if (bon)
    return (
      <Kaart taal={o.taal} kop="Zo krijgt kantoor het">
        <Bon regels={werkbonRegels(werkbon, contact, o.fotos)} />
        <div className="kn">
          <button onClick={() => zetBon(false)}>{nl ? "Terug" : "Back"}</button>
        </div>
      </Kaart>
    );
  return (
    <>
      <Kaart
        taal={o.taal}
        kop={nl ? "Je aanvraag is binnen" : "We have your request"}
        uitleg={
          nl
            ? "Kantoor neemt contact op en bevestigt de tijd. Je zit nog nergens aan vast."
            : "The office will contact you to confirm the time. You're not committed yet."
        }
      >
        <Bon
          regels={[
            [nl ? "Wat" : "What", naam(werkbon)],
            [nl ? "Wanneer" : "When", leesVoorkeur(werkbon.voorkeur, o.taal)],
            ...(werkbon.getoond.route === "schouw"
              ? [
                  [nl ? "Schouw" : "Visit", nl ? "Duurt een uur" : "Takes an hour"] as [
                    string,
                    string,
                  ],
                ]
              : []),
            ...(werkbon.getoond.prijs?.vorm === "eerste_uur"
              ? [
                  [
                    nl ? "Eerste uur" : "First hour",
                    bedrag(werkbon.getoond.prijs.totaalCenten, o.taal),
                  ] as [string, string],
                ]
              : []),
            [nl ? "Waar" : "Where", `${contact.straat} ${contact.huisnummer}, ${contact.plaats}`],
          ]}
        />
        <div className="kn">
          <button onClick={() => zetBon(true)}>
            {nl ? "Zie de werkbon" : "See the job sheet"}
          </button>
          <button className="ja" onClick={o.sluit}>
            {nl ? "Sluiten" : "Close"}
          </button>
        </div>
        <button className="link" onClick={o.nieuw}>
          {nl ? "Nieuw gesprek" : "New chat"}
        </button>
      </Kaart>
    </>
  );
}

/* ---------- Gevaar ---------- */
export function Gevaar({ o }: { o: Omgeving }) {
  const nl = o.taal === "nl";
  return (
    <>
      <p className="bij" role="alert">
        {nl ? "Blijf eraf en hou afstand" : "Don't touch it. Keep away."}
      </p>
      <section className="kaart">
        <p style={{ fontWeight: 600 }}>
          {nl
            ? "Vlammen, rook of iemand in gevaar? Ga naar buiten en bel 112. Raak de meterkast, de hoofdschakelaar en het stopcontact niet aan."
            : "Flames, smoke or someone in danger? Go outside and call 112. Don't touch the fuse box, main switch or outlet."}
        </p>
        <div className="kn">
          <a className="ja" href="tel:112" onClick={o.bel}>
            {nl ? "Bel 112" : "Call 112"}
          </a>
        </div>
        <div className="kn">
          <a href={telHref} onClick={o.bel}>
            {nl ? "Geen brand? Bel VoltFix" : "No fire? Call VoltFix"}
          </a>
        </div>
        <p className="stil" style={{ textAlign: "center" }}>
          {business.phoneDisplay}
        </p>
      </section>
    </>
  );
}

/* ---------- Vragen stellen ---------- */
export function VerderMet({ o, voorstel }: { o: Omgeving; voorstel: Dienst | null }) {
  const nl = o.taal === "nl";
  const voorbij = useContext(Voorbij);
  if (voorbij || o.verstuurd) return null;
  const verder = nl ? "Verder met mijn klus" : "Back to my job";
  if (o.g.dienst)
    return (
      <button
        className="link"
        onClick={() => o.doe({ type: "met", zin: verder, actie: { type: "hervat" } })}
      >
        {verder}
      </button>
    );
  if (!voorstel) return null;
  const zin =
    voorstel === "storing"
      ? nl
        ? "Ik heb nu een storing"
        : "I have a problem right now"
      : nl
        ? "Ik wil dit laten doen"
        : "I'd like this done";
  return (
    <button
      className="link"
      onClick={() => o.doe({ type: "met", zin, actie: { type: "dienst", dienst: voorstel } })}
    >
      {zin}
    </button>
  );
}

export function AntwoordScherm({ o }: { o: Omgeving }) {
  const voorbij = useContext(Voorbij);
  const { blok, voorstel, antwoordTekst } = o.g;
  if (blok?.soort === "prijskaart")
    return (
      <section className={`beurt${voorbij ? " voorbij" : ""}`}>
        {voorbij ? (
          <div className="terug">
            <PrijskaartBlok blok={blok} uitleg={antwoordTekst} taal={o.taal} />
          </div>
        ) : (
          <Vorm>
            <PrijskaartBlok blok={blok} uitleg={antwoordTekst} taal={o.taal}>
              <FotoKnop opKlik={o.kastFoto}>
                {o.taal === "nl" ? "Foto sturen" : "Send a photo"}
              </FotoKnop>
            </PrijskaartBlok>
            {o.g.dienst ? <VerderMet o={o} voorstel={null} /> : null}
          </Vorm>
        )}
      </section>
    );
  const inhoud = (
    <>
      {blok ? <BlokView blok={blok} taal={o.taal} /> : null}
      <p className={blok ? "uitleg" : "zegt"}>{antwoordTekst}</p>
    </>
  );
  return (
    <section className={`beurt${voorbij ? " voorbij" : ""}`}>
      {voorbij ? (
        <div className="terug">{inhoud}</div>
      ) : (
        <Vorm>
          {inhoud}
          <VerderMet o={o} voorstel={voorstel} />
        </Vorm>
      )}
    </section>
  );
}

export function Nagevraagd({ o, vraag }: { o: Omgeving; vraag: KantoorVraag | undefined }) {
  const nl = o.taal === "nl";
  const voorbij = useContext(Voorbij);
  const verder = o.g.dienst ? <VerderMet o={o} voorstel={null} /> : null;
  // Zonder eigen zin is dit het antwoord dat later binnenkwam.
  const later = !o.g.zin;
  return (
    <>
      {later ? null : (
        <Voorbij.Provider value={voorbij || Boolean(vraag?.antwoord)}>
          <Kaart
            taal={o.taal}
            kop={nl ? "Dat vraag ik na op kantoor." : "I'll ask the office."}
            uitleg={
              nl
                ? "Ik weet dit niet zeker. Het antwoord komt hier in de chat."
                : "I'm not sure about this. The reply will appear here in the chat."
            }
          >
            {verder}
          </Kaart>
        </Voorbij.Provider>
      )}
      {vraag?.antwoord ? (
        <Kaart
          taal={o.taal}
          wie="kantoor"
          kop={vraag.antwoord}
          uitleg={later ? `${nl ? "Je vroeg" : "You asked"}: ${vraag.tekst}` : undefined}
        >
          {verder}
        </Kaart>
      ) : null}
    </>
  );
}

export function KantoorVraagScherm({
  o,
  vraag,
}: {
  o: Omgeving;
  vraag: (tekst: string, kenmerk: string) => Promise<void>;
}) {
  const nl = o.taal === "nl";
  const [tekst, zetTekst] = useState("");
  const [kenmerk, zetKenmerk] = useState("");
  const [fout, zetFout] = useState(false);
  const [bezig, zetBezig] = useState(false);
  return (
    <Kaart
      taal={o.taal}
      kop={nl ? "Wat wil je weten?" : "What would you like to know?"}
      uitleg={
        nl
          ? "Over een afspraak, offerte, factuur of iets anders."
          : "About an appointment, quote, invoice or anything else."
      }
    >
      <form
        className="formulier"
        onSubmit={(e) => {
          e.preventDefault();
          if (!tekst.trim()) return;
          veilig(o, tekst, () => {
            zetBezig(true);
            vraag(tekst.trim(), kenmerk.trim()).catch(() => {
              zetBezig(false);
              zetFout(true);
            });
          });
        }}
      >
        <label className="hulp">
          <span>{nl ? "Je vraag" : "Your question"}</span>
          <textarea
            className="los1"
            maxLength={600}
            value={tekst}
            onChange={(e) => zetTekst(e.target.value)}
          />
        </label>
        <label className="hulp">
          <span>
            {nl
              ? "Naam en postcode, als je al klant bent"
              : "Name and postcode, if you're a customer"}
          </span>
          <input
            className="los1"
            maxLength={80}
            value={kenmerk}
            onChange={(e) => zetKenmerk(e.target.value)}
          />
        </label>
        {fout ? (
          <p className="fout" role="alert">
            {nl
              ? "Versturen lukte niet. Probeer het opnieuw."
              : "Sending failed. Please try again."}
          </p>
        ) : null}
        <div className="kn">
          <button className="ja" disabled={!tekst.trim() || bezig}>
            {nl ? "Stuur mijn vraag" : "Send my question"}
          </button>
        </div>
      </form>
    </Kaart>
  );
}
