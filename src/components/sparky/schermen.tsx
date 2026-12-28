import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { leesMerk, MERKEN, merkVan } from "@/lib/sparky/merk";
import { kastAan, kastInvoer, kastRegels, meerGroepen } from "@/lib/sparky/kast-route";
import { prices } from "@/lib/pricing";
import { REACTIE, SPOED } from "@/lib/sparky/beloften";
import {
  bevestigVia,
  isPostcode,
  keurContact,
  keurVeld,
  maakAdresZoeker,
  plaatsInGebied,
  VELDEN,
  type Veld,
} from "@/lib/sparky/adres";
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
  type SparkyDienst,
  type Taal,
  type Tekst,
  type Uitkomst,
  type Vraag,
  type Werkbon,
} from "@/lib/sparky/contract";
import { DIENSTEN, isSchouw } from "@/lib/sparky/diensten";
import { heelHuisUit } from "@/lib/sparky/diensten/storing";
import { GEVAAR_ID, vindGevaar } from "@/lib/sparky/gevaar";
import {
  beurtVan,
  huisVan,
  metKastKeuze,
  plekVan,
  type Actie,
  type Fase,
  type Gesprek,
} from "@/lib/sparky/gesprek";
import { APPARATEN, KAMERS } from "@/lib/sparky/huis";
import {
  andereDagen,
  eersteDagen,
  leesBlok,
  leesDag,
  leesUren,
  maanden,
  opMoment,
  overDagen,
  planVooruit,
  tariefOp,
  tijdblokken,
  vanIso,
  WERKDAGEN_VOORUIT,
} from "@/lib/sparky/moment";
import type { Plan } from "@/lib/sparky/kast";
import { prijsMetExtras } from "@/lib/sparky/prijs";
import { bedrag } from "@/lib/sparky/tarief";
import { TARIEVEN } from "@/lib/sparky/tarieven";
import { zoSnel } from "@/lib/sparky/bijsturen";
import { leesAntwoord, leesVoorkeur, naamVan, werkbonRegels } from "@/lib/sparky/werkbon";
import { BlokView, PrijskaartBlok, Puntjes, Wie, type Spreker } from "./bouw";
import { FotoKnop, type Tekening } from "./prijskaart";
import { Huis } from "./huis";
import { Beeld, type Klant } from "./klant";
import { Fasen, Voorbeeld } from "./voorbeeld";
import { Vorm } from "./vorm";

export type Omgeving = {
  klant: Klant;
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
  /** De eigenschappen van een link naar WhatsApp. */
  app: (plek: string, bericht?: string) => React.AnchorHTMLAttributes<HTMLAnchorElement>;
  /** Verder met een mens, met alles wat al is ingevuld. */
  geefDoor: (naar: "whatsapp" | "mail", plek: string, vraag?: string) => void;
  fotos: Foto[];
  kiesFoto: (categorieen?: readonly FotoCategorie[]) => void;
  /** Een foto als begin van een nieuwe groepenkast. */
  kastFoto: (fase?: Fase) => void;
  haalWeg: (id: string) => void;
  /** Deze foto kwam bij het versturen niet aan. */
  fotoMis: string | null;
  /** De half ingedeelde groepenkast, zodat verversen niets kost. */
  plan: React.RefObject<Plan | undefined>;
  bewaarPlan: () => void;
  /** Terug naar het antwoord hierop, of niets als dat niet kan. */
  wijzig: (wat: Parameters<typeof beurtVan>[1]) => (() => void) | undefined;
  /** Een vaste tekst die kantoor heeft goedgekeurd, of niets. */
  vast: (id: string) => string | null;
  /** Kan er nu een elektricien op afstand meekijken? */
  kanMeekijken: boolean;
};

/** Waar: deze beurt is al geweest. Dan blijft alleen staan wat er gezegd is. */
export const Voorbij = createContext(false);

/**
 * Eén bericht van Sparky, kantoor of de elektricien. Nu staat het in het witte vlak met de keuzes
 * erbij; is de beurt voorbij, dan blijft het als ballon in de chat staan, met wat er in `toont` stond.
 */
export const Kaart = ({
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

/** Bij een storing wil niet iedereen eerst vragen beantwoorden. */
const BelMeteen = ({ o }: { o: Omgeving }) => (
  <a className="belmeteen" href={o.klant.telefoon.link} onClick={o.bel}>
    <b>{o.taal === "nl" ? "Haast? Bel meteen" : "Urgent? Call right away"}</b>
    <small>{SPOED[o.taal]}</small>
  </a>
);

/* ---------- Begin en diensten ---------- */
export function Begin({ o }: { o: Omgeving }) {
  const t = (x: Tekst) => x[o.taal];
  const kies = (zin: Tekst, actie: Actie, klasse = "") => (
    <button className={klasse} onClick={() => o.doe({ type: "met", zin: t(zin), actie })}>
      {t(zin)}
    </button>
  );
  const { start, vraag } = o.klant.teksten;
  if (useContext(Voorbij)) return <Kaart taal={o.taal} kop={t(vraag)} uitleg={t(start)} />;
  return (
    <section className="beurt begin">
      <Beeld sterkte={0.06} />
      <h2 className="bij">{t(vraag)}</h2>
      <p className="intro">{t(start)}</p>
      <div className="pillen">
        {kies(T("Ik heb een storing", "I have a power problem"), {
          type: "dienst",
          dienst: "storing",
        })}
        {kies(T("Ik wil iets laten doen", "I want something done"), {
          type: "naar",
          stap: "diensten",
        })}
        {kies(TARIEVEN.zin, {
          type: "naar",
          stap: "antwoord",
          tekst: t(TARIEVEN.tekst),
          blok: TARIEVEN.blok,
          pagina: TARIEVEN.pagina,
        })}
        {kies(T("Vraag over mijn afspraak", "Question about my appointment"), {
          type: "naar",
          stap: "kantoorvraag",
          tekst: "",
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
              actie: { type: "naar", stap: "kantoorvraag", tekst: "" },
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
const FOTO_VOORAF: Pick<Vraag, "titel" | "uitleg"> = {
  titel: T("Heb je een foto van je meterkast?", "Do you have a photo of your fuse box?"),
  uitleg: T(
    "Met de deur open. Dan weet de elektricien vooraf wat er hangt. Zonder foto kan ook.",
    "With the door open, so the electrician knows what to expect. You can also skip this.",
  ),
};
export function VraagScherm({ o, v }: { o: Omgeving; v: Vraag }) {
  if (v.soort === "huis" && v.huis)
    return v.huis.apparaten ? <HuisVraag o={o} v={v} /> : <VertrekVraag o={o} v={v} />;
  // Kan er niemand meekijken, dan belooft Sparky dat ook niet. De foto helpt de elektricien wel.
  const { titel, uitleg } =
    v.soort === "foto" && o.g.dienst === "storing" && !o.kanMeekijken ? FOTO_VOORAF : v;
  return (
    <Kaart taal={o.taal} zegt={o.ack} kop={titel[o.taal]} uitleg={uitleg?.[o.taal]}>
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
export const veilig = (o: Omgeving, tekst: string, verder: () => void) => {
  const gevaar = vindGevaar(tekst);
  if (gevaar) o.doe({ type: "naar", stap: "gevaar", gevaar });
  else verder();
};
function Keuze({ o, v }: { o: Omgeving; v: Vraag }) {
  const nu = v.code in o.g.antwoorden ? o.g.antwoorden[v.code] : undefined;
  const gekozen = nu?.soort === "keuze" ? nu : null;
  const [open, zetOpen] = useState<Optie | null>(
    () => v.opties?.find((x) => x.code === gekozen?.code && x.invul) ?? null,
  );
  const [tekst, zetTekst] = useState(gekozen?.tekst ?? "");
  const kies = (x: Optie) => {
    if (x.gevaar) return o.doe({ type: "naar", stap: "gevaar", gevaar: x.gevaar });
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
  // Zit iemand helemaal zonder stroom, dan staat bellen bovenaan.
  const allesUit = o.g.dienst === "storing" && huisVan(o.g, "waar").alles;
  return (
    <>
      {allesUit && !mijn.length ? <BelMeteen o={o} /> : null}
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
      {o.g.kast && (
        <>
          <button className="link" onClick={() => o.kiesFoto(["kitchen_plan"])}>
            {nl ? "Tekening toevoegen (afbeelding)" : "Add a drawing (image)"}
          </button>
          <FotoRij fotos={o.fotos.filter((f) => f.categorie === "kitchen_plan")} o={o} />
        </>
      )}
      {o.g.dienst === "storing" && !allesUit && !mijn.length ? <BelMeteen o={o} /> : null}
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
        <li key={f.id} className={f.id === o.fotoMis ? "mis" : undefined}>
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
  const laatKomen = (zin: string) =>
    o.doe({ type: "met", zin, actie: { type: "naar", stap: "uitkomst" } });
  const overslaan = (zin: string) => (
    <button className="link" onClick={() => laatKomen(zin)}>
      {zin}
    </button>
  );
  const [zegt, doeDit] = advies?.tekst.split("\n\n") ?? [];
  /** Bellen of iemand laten komen kan altijd meteen, ook als er al iemand meekijkt. */
  const meteen = (
    <div className="kn">
      <a className="ja" href={o.klant.telefoon.link} onClick={o.bel}>
        {nl ? "Bel nu" : "Call now"}
      </a>
      <button onClick={() => laatKomen(nl ? "Laat iemand komen" : "Send someone")}>
        {nl ? "Laat iemand komen" : "Send someone"}
      </button>
    </div>
  );
  if (!advies && (!o.kanMeekijken || (!foto && !o.g.meekijken)))
    return (
      <Kaart
        taal={o.taal}
        kop={nl ? "Hoe wil je verder?" : "How do you want to continue?"}
        uitleg={
          nl
            ? "Bellen gaat het snelst. Laat je iemand komen, dan zie je eerst de prijs."
            : "Calling is quickest. If you want someone to come, you see the price first."
        }
      >
        {meteen}
        {o.kanMeekijken ? (
          <button
            className="link"
            onClick={() =>
              o.doe({
                type: "met",
                zin: nl ? "Kijk eerst op afstand mee" : "Help me remotely first",
                actie: { type: "meekijken" },
              })
            }
          >
            {nl ? "Kijk eerst op afstand mee" : "Help me remotely first"}
          </button>
        ) : null}
      </Kaart>
    );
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
                {meteen}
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
            ? "Netbeheerder Liander lost dit op. Wij kunnen hier niets aan doen, dus een monteur is niet nodig."
            : "Grid operator Liander fixes this. There's nothing we can do, so you don't need an electrician."
          : nl
            ? "Komt het terug, dan helpen we je graag verder."
            : "If it comes back, we're happy to help."
      }
    >
      {straat ? (
        <div className="kn">
          <a href="https://www.liander.nl/storingen" target="_blank" rel="noopener">
            {nl ? "Bekijk de storing" : "Check the outage"}
          </a>
          <a href="tel:08009009" onClick={o.bel}>
            {nl ? "Bel 0800 9009" : "Call 0800 9009"}
          </a>
        </div>
      ) : null}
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
const VORM: Record<Prijs["vorm"], Tekst> = {
  eerste_uur: T("Eerste uur, met voorrijden", "First hour, call-out included"),
  vast: T("Vaste prijs", "Fixed price"),
  vanaf: T("Vanaf", "From"),
  per_uur: T("Per uur", "Per hour"),
  richtprijs: T("Richtprijs", "Guide price"),
};

/** Een laadpaal of warmtepomp vraagt vaak om een grotere kast. */
const zwareKast = (g: Gesprek) =>
  [...(g.kast?.now ?? []), ...(g.kast?.later ?? [])].some((d) => ["ev", "pump"].includes(d.type)) ||
  (g.kast?.groepen ?? 0) > 8 ||
  meerGroepen(g.kast);
const EerstOverleggen = ({ o }: { o: Omgeving }) => (
  <button type="button" className="link" onClick={() => o.geefDoor("whatsapp", "uitkomst")}>
    {o.taal === "nl" ? "Eerst overleggen? App ons" : "Questions first? WhatsApp us"}
  </button>
);

/** Koos de klant al een kast, dan staat alleen die prijs er. Bij zwaar gebruik ook 3 fasen. */
function kastPrijzen(g: Gesprek): [Tekst, number][] {
  const f = g.antwoorden["fasen"];
  const plan = g.kast?.route === "zelf" ? g.kast.plan : undefined;
  const fase = plan ? (plan.phase === 1 ? "een" : "drie") : f?.soort === "keuze" ? f.code : null;
  const zwaar = zwareKast(g);
  const alle: [Tekst, number, boolean][] = [
    [T("1 fase", "1 phase"), prices.groepenkast1Phase, fase !== "drie"],
    [T("3 fasen", "3 phases"), prices.groepenkast3Phase, fase !== "een" || zwaar],
    [T("Extra groep, per stuk", "Extra circuit, each"), prices.groepenkastExtraGroup, zwaar],
  ];
  return alle.flatMap(([naam, euro, toon]) => (toon ? [[naam, euro]] : []));
}
/** ABB of AEG zit in de prijs. Eaton en Hager kunnen ook, voor een vaste meerprijs. */
function MerkKeuze({ o, vast = false }: { o: Omgeving; vast?: boolean }) {
  const { g, taal } = o;
  const nl = taal === "nl";
  if (!g.kast) return null;
  const nu = merkVan(g.merk);
  return (
    <details>
      <summary>{nl ? `Merk: ${nu.naam}` : `Brand: ${nu.naam}`}</summary>
      <div className="keuze" role="group" aria-label={nl ? "Merk kiezen" : "Choose a brand"}>
        {MERKEN.map((m) => (
          <button
            key={m.code}
            type="button"
            disabled={vast}
            aria-pressed={m.code === nu.code}
            onClick={() => o.doe({ type: "merk", merk: m.code })}
          >
            <span>{m.naam}</span>
            <b>{m.meer ? `+ ${bedrag(m.meer * 100, taal)}` : nl ? "in de prijs" : "included"}</b>
          </button>
        ))}
      </div>
    </details>
  );
}

/** Wat het kost, zoals het net op het scherm stond. Voor het overzicht vlak voor versturen. */
function prijsRegels(g: Gesprek, taal: Taal): [string, string][] {
  if (!g.dienst) return [];
  const nl = taal === "nl";
  const kaal = DIENSTEN[g.dienst].uitkomst(g.antwoorden, new Date());
  const u = g.voorkeur ? opMoment(kaal, g.voorkeur) : kaal;
  const p = g.kast ? null : prijsMetExtras(g, u);
  const euro = (centen: number) => bedrag(centen, taal);
  const van = nl ? "vanaf" : "from";
  const tekst = g.kast
    ? kastPrijzen(g)
        .map(([naam, n]) => `${naam[taal]}, ${van} ${euro(n * 100)}`)
        .concat(merkVan(g.merk).meer ? [leesMerk(g.merk, taal)] : [])
        .join("\n")
    : p
      ? {
          eerste_uur: `${euro(p.totaalCenten)} ${nl ? "voor het eerste uur" : "for the first hour"}`,
          vast: euro(p.totaalCenten),
          vanaf: `${van} ${euro(p.totaalCenten)}`,
          per_uur: `${euro(p.totaalCenten)} ${nl ? "per uur" : "per hour"}`,
          richtprijs: `${nl ? "ongeveer" : "about"} ${euro(p.totaalCenten)}`,
        }[p.vorm]
      : nl
        ? "Offerte vooraf"
        : "Quote first";
  return [
    [nl ? "Prijs" : "Price", tekst],
    ...(u.schouwprijs
      ? [
          [
            nl ? "Schouw" : "Visit",
            `${euro(u.schouwprijs.totaalCenten)}, ${nl ? "duurt een uur" : "takes an hour"}`,
          ] as [string, string],
        ]
      : []),
  ];
}
const klusNaam = (g: Gesprek, taal: Taal): string =>
  g.dienst === "storing"
    ? T("Storing", "Power problem")[taal]
    : g.dienst
      ? DIENSTEN[g.dienst].naam[taal]
      : "";

export function UitkomstScherm({ o }: { o: Omgeving }) {
  const { g, taal } = o;
  if (!g.dienst) return null;
  const nl = taal === "nl";
  const def = DIENSTEN[g.dienst];
  const u = def.uitkomst(g.antwoorden, new Date());
  if (g.kast)
    return (
      <Kaart
        taal={taal}
        kop={
          u.schouwprijs
            ? nl
              ? "We komen eerst bij je kijken"
              : "We'll come and take a look first"
            : nl
              ? "Je krijgt een vaste prijs na je foto"
              : "You get a fixed price after your photo"
        }
        uitleg={
          u.schouwprijs
            ? nl
              ? "Ga je akkoord met de offerte, dan trekken we de schouw er helemaal af."
              : "Accept the quote and we deduct the full cost of the visit."
            : nl
              ? "Een elektricien bekijkt je aanvraag. Dat kost niets en je zit nergens aan vast."
              : "An electrician checks your request. It's free and you're not committed."
        }
        toont={
          <div className="kastprijzen">
            {kastPrijzen(g).map(([naam, euro]) => (
              <p className="regel" key={naam.nl}>
                <span>{naam[taal]}</span>
                <b>{`${nl ? "vanaf" : "from"} ${bedrag(euro * 100, taal)}`}</b>
              </p>
            ))}
            {merkVan(g.merk).meer ? (
              <p className="regel">
                <span>{nl ? `Merk ${merkVan(g.merk).naam}` : `${merkVan(g.merk).naam} brand`}</span>
                <b>+ {bedrag(merkVan(g.merk).meer * 100, taal)}</b>
              </p>
            ) : null}
            {u.schouwprijs ? (
              <p className="regel">
                <span>{nl ? "Schouw bij jou thuis" : "Visit to your home"}</span>
                <b>{bedrag(u.schouwprijs.totaalCenten, taal)}</b>
              </p>
            ) : null}
            <small>
              {nl
                ? "Met materiaal, montage en btw. Nieuwe leidingen naar apparaten rekenen we apart."
                : "Materials, fitting and VAT included. New cables to appliances are priced separately."}
            </small>
          </div>
        }
      >
        <MerkKeuze o={o} />
        <div className="kn">
          <button className="ja" onClick={() => o.doe({ type: "verder" })}>
            {nl ? "Kies een moment" : "Pick a moment"}
          </button>
        </div>
        <EerstOverleggen o={o} />
      </Kaart>
    );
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
      <ExtraKeuze o={o} />
      <div className="kn">
        <button className="ja" onClick={() => o.doe({ type: "verder" })}>
          {nl ? "Kies een moment" : "Pick a moment"}
        </button>
      </div>
      {g.dienst === "storing" ? <BelMeteen o={o} /> : <EerstOverleggen o={o} />}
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
const VOORUIT = T(
  `Dit werk plannen we minstens ${WERKDAGEN_VOORUIT} werkdagen vooruit.`,
  `We plan this work at least ${WERKDAGEN_VOORUIT} working days ahead.`,
);
const BEVESTIGT = T("Kantoor bevestigt de tijd.", "The office confirms the time.");
const UUR = T("Voor de schouw trekken we een uur uit.", "We set aside an hour for the visit.");

/** De eerste dagen met hun tijden, op één scherm. Een andere dag kan ook. */
export function Wanneer({ o }: { o: Omgeving }) {
  const { g, taal } = o;
  const nl = taal === "nl";
  const schouw = isSchouw(g);
  const dagen = g.dienst ? eersteDagen(g.dienst, new Date(), schouw) : [];
  const v = g.voorkeur?.soort === "datum" ? g.voorkeur : null;
  const [dag, zetDag] = useState(() => {
    const oud = v?.datum ?? g.datum;
    return oud && dagen.includes(oud) ? oud : dagen[0];
  });
  if (!g.dienst || !dag) return null;
  const dienst = g.dienst;
  const snel = zoSnel(g);
  const vorm = (opties: Intl.DateTimeFormatOptions, datum: string) =>
    new Intl.DateTimeFormat(nl ? "nl-NL" : "en-GB", opties).format(vanIso(datum)).replace(".", "");
  const dagNaam = (datum: string) =>
    datum === overDagen(0)
      ? T("Vandaag", "Today")[taal]
      : datum === overDagen(1)
        ? T("Morgen", "Tomorrow")[taal]
        : hoofdletter(vorm({ weekday: nl ? "long" : "short" }, datum));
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
      uitleg={[
        nl ? "Tussen die tijden komt er iemand langs." : "Someone comes by between those times.",
        ...(schouw ? [UUR[taal]] : []),
        ...(dienst === "storing"
          ? [
              nl
                ? "Het bedrag is voor het eerste uur, met voorrijden."
                : "The amount is for the first hour, call-out included.",
            ]
          : []),
        BEVESTIGT[taal],
      ].join(" ")}
    >
      {snel.type === "voorkeur" ? (
        <div className="keuze">
          <button aria-pressed={g.voorkeur?.soort === "zsm"} onClick={() => o.doe(snel)}>
            {leesVoorkeur({ soort: "zsm" }, taal)}
          </button>
        </div>
      ) : null}
      <div className="dagkeuze" role="group" aria-label={nl ? "Dag" : "Day"}>
        {dagen.map((datum) => (
          <button
            key={datum}
            aria-label={leesDag(datum, taal)}
            aria-pressed={dag === datum}
            onClick={() => zetDag(datum)}
          >
            <span>{dagNaam(datum)}</span>
            <b>{vorm({ day: "numeric", month: "short" }, datum)}</b>
          </button>
        ))}
      </div>
      <div className="uren" role="group" aria-label={hoofdletter(leesDag(dag, taal))}>
        {tijdblokken(dienst, dag, new Date(), schouw).map((blok) => (
          <button
            key={blok}
            className={blok === "overdag" ? "breed" : ""}
            aria-label={`${leesDag(dag, taal)}, ${leesBlok(blok, taal)}`}
            aria-pressed={v?.datum === dag && v.blok === blok}
            onClick={() =>
              o.doe({ type: "voorkeur", voorkeur: { soort: "datum", datum: dag, blok } })
            }
          >
            {leesUren(blok, taal)}
            {dienst === "storing" ? (
              <small>{bedrag(prices[tariefOp(dag, blok)] * 100, taal)}</small>
            ) : null}
          </button>
        ))}
      </div>
      <button
        className="link"
        onClick={() =>
          o.doe({
            type: "met",
            zin: nl ? "Een andere dag" : "Another day",
            actie: { type: "naar", stap: "dag" },
          })
        }
      >
        {nl ? "Een andere dag kiezen" : "Pick another day"}
      </button>
      {snel.type === "voorkeur" ? null : <Eerder o={o} />}
    </Kaart>
  );
}

/** Gepland werk kan nooit vandaag of morgen. Wie het eerder wil, belt. */
function Eerder({ o }: { o: Omgeving }) {
  const nl = o.taal === "nl";
  const extra = bedrag(prices.urgentSurcharge * 100, o.taal);
  const vast =
    o.g.dienst === "perilex" &&
    DIENSTEN.perilex.uitkomst(o.g.antwoorden, new Date()).route === "vaste_prijs";
  return (
    <a className="belmeteen" href={o.klant.telefoon.link} onClick={o.bel}>
      <b>{nl ? "Binnen 24 uur nodig? Bel ons" : "Need it within 24 hours? Call us"}</b>
      <small>
        {o.g.dienst === "perilex"
          ? nl
            ? vast
              ? `Je betaalt dezelfde vaste prijs: ${bedrag(prices.perilexConnection * 100, "nl")}.`
              : "Je betaalt geen spoedkosten. Je hoort de prijs vooraf."
            : vast
              ? `You pay the same fixed price: ${bedrag(prices.perilexConnection * 100, "en")}.`
              : "No urgent surcharge. You hear the price first."
          : nl
            ? `Spoed kost ${extra} extra, bovenop de prijs.`
            : `Urgent work costs ${extra} extra, on top of the price.`}
      </small>
    </a>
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
          : planVooruit(g.dienst, isSchouw(g))
            ? VOORUIT[taal]
            : nl
              ? "We komen hiervoor op werkdagen."
              : "We come for this on weekdays."
      }
    >
      <Dagen
        taal={taal}
        dagen={andereDagen(g.dienst, new Date(), isSchouw(g))}
        weekend={g.dienst === "storing"}
        gekozen={g.datum}
        kies={(datum) => o.doe({ type: "dag", datum })}
      />
    </Kaart>
  );
}

/** Per maand een blad met alle dagen. Vegen of de pijl gaat naar de volgende maand. */
function Dagen({
  taal,
  dagen,
  weekend,
  gekozen,
  kies,
}: {
  taal: Taal;
  dagen: string[];
  weekend: boolean;
  gekozen: string | null;
  kies: (datum: string) => void;
}) {
  const nl = taal === "nl";
  const strook = useRef<HTMLDivElement>(null);
  const bladen = maanden(dagen, weekend);
  const [nu, zetNu] = useState(() =>
    Math.max(
      0,
      bladen.findIndex((m) => gekozen !== null && gekozen >= m.van && gekozen <= m.tot),
    ),
  );
  const vorm = (opties: Intl.DateTimeFormatOptions, datum: string) =>
    new Intl.DateTimeFormat(nl ? "nl-NL" : "en-GB", opties).format(vanIso(datum));
  /** Het vlak is zo hoog als de maand die je ziet. */
  const [hoog, zetHoog] = useState<number>();
  useLayoutEffect(() => {
    const el = strook.current;
    if (!el) return;
    const meet = () => zetHoog((el.children[nu] as HTMLElement | undefined)?.offsetHeight);
    meet();
    const kijk = new ResizeObserver(meet);
    kijk.observe(el);
    return () => kijk.disconnect();
  }, [nu]);
  const eerste = useRef(nu);
  useLayoutEffect(() => {
    const el = strook.current;
    if (el) el.scrollLeft = eerste.current * el.clientWidth;
  }, []);
  const schuif = (kant: 1 | -1) =>
    strook.current?.scrollTo({
      left: (nu + kant) * strook.current.clientWidth,
      behavior: "smooth",
    });
  const { van, tot } = bladen[nu];
  const kop =
    van.slice(0, 7) === tot.slice(0, 7)
      ? vorm({ month: "long", year: "numeric" }, van)
      : `${vorm({ month: "long" }, van)} ${nl ? "en" : "and"} ${vorm({ month: "long" }, tot)}`;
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
        <b aria-live="polite">{hoofdletter(kop)}</b>
        {pijl(-1, nl ? "Vorige maand" : "Previous month", nu === 0)}
        {pijl(1, nl ? "Volgende maand" : "Next month", nu === bladen.length - 1)}
      </div>
      <div
        className="strook"
        ref={strook}
        style={{ height: hoog }}
        onScroll={(e) => {
          const el = e.currentTarget;
          if (!el.clientWidth) return;
          const i = Math.round(el.scrollLeft / el.clientWidth);
          zetNu(Math.min(bladen.length - 1, Math.max(0, i)));
        }}
      >
        {bladen.map((m, i) => (
          <div key={m.van} className={`blad${weekend ? " zeven" : ""}`} inert={i !== nu}>
            {m.weken.flat().map(({ datum, kan }) => {
              const inhoud = (
                <>
                  <small>{vorm({ weekday: "short" }, datum).slice(0, nl ? 2 : 3)}</small>
                  <b>{vanIso(datum).getDate()}</b>
                  <small>{vorm({ month: "short" }, datum).replace(".", "").slice(0, 3)}</small>
                </>
              );
              return kan ? (
                <button
                  key={datum}
                  aria-label={leesDag(datum, taal)}
                  aria-pressed={gekozen === datum}
                  onClick={() => kies(datum)}
                >
                  {inhoud}
                </button>
              ) : (
                <span key={datum} aria-hidden="true">
                  {inhoud}
                </span>
              );
            })}
          </div>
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
        {tijdblokken(dienst, datum, new Date(), isSchouw(g)).map((blok) => (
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
/** Hoe het versturen afliep. Alleen bij "ok" staan de gegevens bij kantoor, met of zonder nummer. */
export type Verzonden = "ok" | "mislukt" | "onbekend";

const klein = (x: string) => (x.startsWith("WhatsApp") ? x : x.toLowerCase());
const NaarKantoor = ({ o }: { o: Omgeving }) => (
  <p className="stil" style={{ textAlign: "center" }}>
    {o.taal === "nl" ? "Je gegevens gaan naar kantoor. " : "Your details go to the office. "}
    <a href={o.klant.privacy[o.taal]} target="_blank" rel="noopener">
      Privacy
    </a>
  </p>
);

/** Alles wat er straks verstuurd wordt, met per regel een weg terug om het te wijzigen. */
function overzicht(o: Omgeving, contact: Contact, naarVeld: (v: Veld) => void): Regel[] {
  const { g, taal } = o;
  const nl = taal === "nl";
  const vragen = g.dienst ? DIENSTEN[g.dienst].vragen : [];
  return [
    [nl ? "Klus" : "Job", klusNaam(g, taal), o.wijzig("dienst")],
    ...(g.eigenWoorden && !g.kast
      ? [[nl ? "In jouw woorden" : "In your words", g.eigenWoorden] as Regel]
      : []),
    ...prijsRegels(g, taal),
    [nl ? "Wanneer" : "When", leesVoorkeur(g.voorkeur!, taal), o.wijzig("wanneer")],
    ...(g.kast
      ? kastRegels(kastInvoer(g.kast, g.eigenWoorden), taal, true).map(
          ([k, v], i): Regel => [k, v, i ? undefined : o.wijzig("kast")],
        )
      : []),
    ...vragen.flatMap((v): Regel[] => {
      const a = g.antwoorden[v.code];
      if (!a || !g.klaar.includes(v.code)) return [];
      const wijzig = o.wijzig({ vraag: v.code });
      if (a.soort === "foto" && !a.overgeslagen) {
        const n = o.fotos.filter((f) => v.fotos?.includes(f.categorie)).length;
        const tekst = nl
          ? n === 1
            ? "1 foto"
            : `${n} foto's`
          : n === 1
            ? "1 photo"
            : `${n} photos`;
        return [[naamVan(v)[taal], tekst, wijzig]];
      }
      return [[naamVan(v)[taal], leesAntwoord(v, a, taal), wijzig]];
    }),
    [
      nl ? "Adres" : "Address",
      `${contact.straat} ${contact.huisnummer}, ${contact.postcode.toUpperCase()} ${contact.plaats}`,
      () => naarVeld("postcode"),
    ],
    [
      nl ? "Contact" : "Contact",
      [contact.naam, contact.telefoon, contact.email].filter((x) => x.trim()).join("\n"),
      () => naarVeld("naam"),
    ],
    [nl ? "Bevestiging via" : "We confirm by", bevestigVia(contact)[taal], () => naarVeld("email")],
  ];
}
/** De vraag waar deze foto bij hoort. Daar kan de klant hem wijzigen. */
const vraagBij = (g: Gesprek, f: Foto): Vraag | undefined =>
  g.dienst
    ? DIENSTEN[g.dienst].vragen.find((v) => {
        const a = g.antwoorden[v.code];
        return (
          a?.soort === "foto" &&
          !a.overgeslagen &&
          g.klaar.includes(v.code) &&
          v.fotos?.includes(f.categorie)
        );
      })
    : undefined;

/** De extra's, ook nog aan te passen bij het overzicht. De prijs hierboven gaat meteen mee. */
function ExtraKeuze({ o, vast = false }: { o: Omgeving; vast?: boolean }) {
  const { g, taal } = o;
  const extras = g.dienst && !g.kast ? DIENSTEN[g.dienst].extras : undefined;
  if (!extras) return null;
  return (
    <details>
      <summary>
        {extras.titel[taal]}
        {g.extras.length ? ` (${g.extras.length})` : ""}
      </summary>
      <div className="keuze vink">
        {extras.opties.map((x) => (
          <button
            key={x.code}
            type="button"
            disabled={vast}
            aria-pressed={g.extras.includes(x.code)}
            onClick={() => o.doe({ type: "extra", code: x.code })}
          >
            <i>
              <Vink />
            </i>
            <span>{x.naam[taal]}</span>
            {x.prijs ? <b>+ {bedrag(x.prijs * 100, taal)}</b> : null}
          </button>
        ))}
      </div>
    </details>
  );
}

/** Foto's die niet bij een vraag horen, en een foto die niet aankwam. */
function FotosBijOverzicht({
  o,
  mist,
  zonderFoto,
}: {
  o: Omgeving;
  mist: number;
  zonderFoto: () => void;
}) {
  const nl = o.taal === "nl";
  const los = o.fotos.filter((f) => !vraagBij(o.g, f));
  const mis = o.fotos.find((f) => f.id === o.fotoMis);
  const vraagMis = mis && vraagBij(o.g, mis);
  const wijzig = vraagMis && o.wijzig({ vraag: vraagMis.code });
  return (
    <>
      {mist > 0 ? (
        <div className="tip">
          <p role="alert">
            {nl
              ? "Een foto is niet bewaard. Voeg hem opnieuw toe of ga zonder die foto verder."
              : "A photo wasn't kept. Add it again or continue without it."}
          </p>
          <button type="button" className="link" onClick={zonderFoto}>
            {nl ? "Zonder die foto verder" : "Continue without it"}
          </button>
        </div>
      ) : null}
      {mis ? (
        <div className="tip">
          <p>
            {nl
              ? `Deze foto kwam niet aan: ${mis.naam}`
              : `This photo didn't come through: ${mis.naam}`}
          </p>
          <button type="button" className="link" onClick={wijzig ?? (() => o.haalWeg(mis.id))}>
            {wijzig
              ? nl
                ? "Foto wijzigen"
                : "Change photo"
              : nl
                ? "Foto weghalen"
                : "Remove photo"}
          </button>
        </div>
      ) : null}
      {los.length ? <FotoRij fotos={los} o={o} /> : null}
      <button type="button" className="link" onClick={() => o.kiesFoto()}>
        {nl ? "Foto toevoegen" : "Add a photo"}
      </button>
    </>
  );
}

export function Adres({
  o,
  contact,
  zet,
  zoek,
  verstuur,
  controle,
  zetControle,
  onbekend,
  bezig,
  waarom,
  fotoStand,
  mist,
  zonderFoto,
}: {
  o: Omgeving;
  contact: Contact;
  zet: (c: Partial<Contact>) => void;
  zoek: SparkyDienst["zoekAdres"];
  verstuur: () => Promise<Verzonden>;
  /** De klant staat bij het overzicht. */
  controle: boolean;
  zetControle: (aan: boolean) => void;
  /** Er kwam geen antwoord op de vorige poging: misschien is de aanvraag er al. */
  onbekend: boolean;
  /** De aanvraag is onderweg. Dan valt er niets te wijzigen. */
  bezig: boolean;
  /** Waarom versturen niet lukte, of leeg als dat niet bekend is. */
  waarom: string;
  /** Hoeveel foto's er al weg zijn. */
  fotoStand: [klaar: number, totaal: number] | null;
  /** Zoveel foto's raakten kwijt. */
  mist: number;
  zonderFoto: () => void;
}) {
  const nl = o.taal === "nl";
  const [open, zetOpen] = useState(Boolean(contact.straat && !plaatsInGebied(contact.postcode)));
  /** Bij welke velden er een melding staat. */
  const [mis, zetMis] = useState<Partial<Record<Veld, Tekst>>>({});
  const [fout, zetFout] = useState("");
  const formulier = useRef<HTMLFormElement>(null);
  const [zoeker] = useState(() => maakAdresZoeker(zoek));
  useEffect(() => zoeker.stop, [zoeker]);
  /** Het adres wordt nog opgezocht. */
  const zoekt = useRef<Promise<void> | null>(null);
  const goed = isPostcode(contact.postcode);
  const buiten = goed && !plaatsInGebied(contact.postcode);
  const meld = (veld: Veld, f: Tekst | null) =>
    zetMis(({ [veld]: _weg, ...rest }) => (f ? { ...rest, [veld]: f } : rest));
  /** Een melding verdwijnt zodra het klopt, maar komt niet terwijl je nog typt. */
  const zetVeld = (veld: Veld, waarde: string) => {
    const c = { ...contact, [veld]: waarde };
    if (mis[veld] && !keurVeld(veld, c)) meld(veld, null);
    if (veld !== "postcode" && veld !== "huisnummer") return zet({ [veld]: waarde });
    zet({ [veld]: waarde, straat: "", plaats: "" });
    zetOpen(false);
    zoekt.current = null;
    if (keurVeld("postcode", c) || keurVeld("huisnummer", c)) return zoeker.stop();
    // Eerder gevonden, dan is het antwoord er meteen.
    let klaar = false;
    const wacht = new Promise<void>((gevonden) =>
      zoeker.zoek(c.postcode, c.huisnummer, (r) => {
        klaar = true;
        zoekt.current = null;
        if (r) zet(r);
        // Soms is alleen de plaats bekend. Dan vult de klant de straat zelf in.
        if (!r?.straat) zetOpen(true);
        gevonden();
      }),
    );
    if (!klaar) zoekt.current = wacht;
  };
  const verlaat = (veld: Veld) => {
    // Even wachten: tikte de klant op de knop, dan mag die niet onder de vinger wegschuiven.
    if (contact[veld].trim()) setTimeout(() => meld(veld, keurVeld(veld, contact)), 200);
  };
  const stuur = async (e: React.FormEvent) => {
    e.preventDefault();
    if (zoekt.current) {
      // Even wachten tot de straat er is, dan alsnog versturen.
      await zoekt.current;
      return void setTimeout(() => formulier.current?.requestSubmit());
    }
    const nieuw = keurContact(contact);
    const eerste = VELDEN.find((v) => nieuw[v]);
    zetMis(nieuw);
    zetFout("");
    if (eerste) {
      if (eerste === "straat" || eerste === "plaats") zetOpen(true);
      return void setTimeout(() => {
        const el = formulier.current?.elements.namedItem(eerste);
        if (!(el instanceof HTMLInputElement)) return;
        el.focus();
        el.scrollIntoView({ block: "center" });
      });
    }
    zetControle(true);
  };
  /** Vanuit het overzicht terug naar één veld. */
  const naarVeld = (naam: Veld) => {
    zetControle(false);
    setTimeout(() => {
      const el = formulier.current?.elements.namedItem(naam);
      if (el instanceof HTMLInputElement) el.focus();
    });
  };
  const verzend = async () => {
    if (bezig) return;
    zetFout("");
    const uitslag = await verstuur();
    if (uitslag === "mislukt") {
      zetFout(
        nl
          ? `Versturen lukte niet. Alles staat er nog. Probeer het opnieuw of bel ${o.klant.telefoon.toon}.`
          : `Sending failed. Nothing is lost: try again or call ${o.klant.telefoon.toon}.`,
      );
    }
  };
  const veld = (
    label: string,
    k: Veld,
    extra: React.InputHTMLAttributes<HTMLInputElement> = {},
  ) => {
    const f = mis[k];
    return (
      <>
        <label className={f ? "mis" : ""}>
          <span>{label}</span>
          <input
            name={k}
            value={contact[k]}
            onChange={(e) => zetVeld(k, e.target.value)}
            onBlur={() => verlaat(k)}
            aria-invalid={f ? true : undefined}
            aria-describedby={f ? `fout-${k}` : undefined}
            {...extra}
          />
        </label>
        {f ? (
          <p className="veldfout" id={`fout-${k}`}>
            {f[o.taal]}
          </p>
        ) : null}
      </>
    );
  };
  const onderweg =
    fotoStand && fotoStand[0] < fotoStand[1]
      ? nl
        ? `Foto ${fotoStand[0] + 1} van ${fotoStand[1]} versturen…`
        : `Sending photo ${fotoStand[0] + 1} of ${fotoStand[1]}…`
      : nl
        ? "Versturen…"
        : "Sending…";
  if (onbekend)
    return (
      <Kaart
        taal={o.taal}
        kop={
          nl
            ? "Het is nog onduidelijk of je aanvraag is ontvangen."
            : "It's not clear yet if we received your request."
        }
        uitleg={
          nl
            ? "Tik op Controleer opnieuw. We kijken dan naar dezelfde aanvraag, dus er komt er nooit een tweede bij."
            : "Tap Check again. We look at the same request, so there will never be a second one."
        }
      >
        {bezig ? (
          <p className="denkt" role="status">
            <Puntjes />
            {nl ? "We controleren het" : "Checking"}
          </p>
        ) : null}
        <div className="kn">
          <button className="ja" aria-disabled={bezig} onClick={() => void verzend()}>
            {nl ? "Controleer opnieuw" : "Check again"}
          </button>
        </div>
        <div className="kn">
          <a href={o.klant.telefoon.link} onClick={o.bel}>
            {nl ? "Bel ons" : "Call us"}
          </a>
          <a {...o.app("onduidelijk")}>{nl ? "App ons" : "WhatsApp us"}</a>
        </div>
      </Kaart>
    );
  if (controle && o.g.voorkeur && !Object.keys(keurContact(contact)).length)
    return (
      <Kaart
        taal={o.taal}
        kop={nl ? "Controleer je aanvraag" : "Check your request"}
        uitleg={
          nl
            ? "Dit is een aanvraag. Je zit nog nergens aan vast."
            : "This is a request. You're not committed yet."
        }
      >
        <Bon regels={overzicht(o, contact, naarVeld)} taal={o.taal} vast={bezig} />
        <ExtraKeuze o={o} vast={bezig} />
        <MerkKeuze o={o} vast={bezig} />
        {/* Onzichtbaar tijdens het versturen, zodat de knop niet verspringt. */}
        <div className="fotodeel" style={bezig ? { visibility: "hidden" } : undefined}>
          <FotosBijOverzicht o={o} mist={mist} zonderFoto={zonderFoto} />
        </div>
        <p className="alleen-voorlezen" role="status">
          {bezig ? onderweg : ""}
        </p>
        {fout && !bezig ? (
          <p className="fout" role="alert">
            {waarom || fout}
          </p>
        ) : null}
        <div className="kn">
          <button className="ja" data-doel aria-disabled={bezig} onClick={() => void verzend()}>
            {bezig ? onderweg : nl ? "Aanvraag versturen" : "Send request"}
          </button>
        </div>
        <NaarKantoor o={o} />
      </Kaart>
    );
  return (
    <Kaart taal={o.taal} kop={nl ? "Waar mogen we heen?" : "Where should we go?"}>
      <form className="formulier" ref={formulier} onSubmit={stuur} noValidate>
        <div className="veld">
          {veld("Postcode", "postcode", {
            placeholder: "1053 MV",
            maxLength: 7,
            autoComplete: "postal-code",
            autoCapitalize: "characters",
          })}
          {veld(nl ? "Huisnummer" : "Number", "huisnummer", { placeholder: "12", maxLength: 12 })}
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
          {veld(nl ? "E-mail" : "Email", "email", {
            type: "email",
            autoComplete: "email",
            autoCapitalize: "none",
            placeholder: nl ? "Mag leeg blijven" : "Optional",
          })}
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
        <p className="stil" role="status">
          {nl
            ? `Je bevestiging komt via ${klein(bevestigVia(contact).nl)}.`
            : `We confirm by ${klein(bevestigVia(contact).en)}.`}
        </p>
        <div className="kn">
          <button className="ja">{nl ? "Controleer je aanvraag" : "Check your request"}</button>
        </div>
        <NaarKantoor o={o} />
      </form>
    </Kaart>
  );
}

/* ---------- Klaar ---------- */
/** Wat het is, wat er staat, en eventueel hoe je het wijzigt. */
export type Regel = [string, string, (() => void)?];
export function Bon({
  regels,
  taal = "nl",
  vast = false,
}: {
  regels: Regel[];
  taal?: Taal;
  /** Nu niet te wijzigen. De knoppen zijn dan weg, maar hun plek blijft, zodat er niets verspringt. */
  vast?: boolean;
}) {
  const wijzig = T("Wijzigen", "Edit")[taal];
  return (
    <div className={`bon${regels.some((r) => r[2]) ? " wijzigbaar" : ""}`}>
      {regels.map(([k, v, doe]) => (
        <div key={k}>
          <span>{k}</span>
          <b>{v}</b>
          {doe ? (
            <button
              type="button"
              disabled={vast}
              style={vast ? { visibility: "hidden" } : undefined}
              onClick={doe}
              aria-label={`${wijzig}: ${k}`}
            >
              {wijzig}
            </button>
          ) : null}
        </div>
      ))}
    </div>
  );
}
const klusVan = (w: Werkbon, taal: Taal) =>
  (DIENSTEN[w.dienst].controle?.(w.antwoorden)?.titel ?? DIENSTEN[w.dienst].naam)[taal];
/** Wat er verstuurd is, in het kort. */
function verstuurdRegels(w: Werkbon, contact: Contact, taal: Taal): Regel[] {
  const nl = taal === "nl";
  return [
    [nl ? "Wat" : "What", klusVan(w, taal)],
    [nl ? "Jouw voorkeur" : "Your preference", leesVoorkeur(w.voorkeur, taal)],
    ...(w.getoond.route === "schouw"
      ? [[nl ? "Schouw" : "Visit", nl ? "Duurt een uur" : "Takes an hour"] as Regel]
      : []),
    ...(w.getoond.prijs?.vorm === "eerste_uur"
      ? [[nl ? "Eerste uur" : "First hour", bedrag(w.getoond.prijs.totaalCenten, taal)] as Regel]
      : []),
    [nl ? "Waar" : "Where", `${contact.straat} ${contact.huisnummer}, ${contact.plaats}`],
  ];
}
/** Kantoor heeft de gegevens, maar er is nog geen nummer. Dit is dus nog geen "Aanvraag ontvangen". */
export function Bewaard({
  o,
  werkbon,
  contact,
}: {
  o: Omgeving;
  werkbon: Werkbon;
  contact: Contact;
}) {
  const nl = o.taal === "nl";
  return (
    <Kaart
      taal={o.taal}
      kop={nl ? "Je gegevens zijn bewaard" : "Your details are saved"}
      uitleg={
        nl
          ? "Kantoor kijkt ze eerst na. Er is nog geen aanvraagnummer en nog geen afspraak. Je hoeft niets opnieuw te versturen. Heb je haast? Bel ons dan."
          : "The office will check them first. There is no request number and no appointment yet. You don't need to send anything again. In a hurry? Call us."
      }
    >
      <Bon
        regels={[
          ...verstuurdRegels(werkbon, contact, o.taal),
          [
            "Contact",
            [contact.naam, contact.telefoon, contact.email].filter((x) => x.trim()).join("\n"),
          ],
        ]}
        taal={o.taal}
      />
      <div className="kn">
        <a href={o.klant.telefoon.link} onClick={o.bel}>
          {nl ? "Bel ons" : "Call us"}
        </a>
        <button className="ja" onClick={o.sluit}>
          {nl ? "Sluiten" : "Close"}
        </button>
      </div>
      <button className="link" onClick={o.nieuw}>
        {nl ? "Nieuw gesprek" : "New chat"}
      </button>
    </Kaart>
  );
}
/** Alleen met een aanvraagnummer. Zonder nummer is het `Bewaard`. */
export function Klaar({
  o,
  werkbon,
  contact,
  kenmerk,
}: {
  o: Omgeving;
  werkbon: Werkbon;
  contact: Contact;
  kenmerk: string;
}) {
  const [bon, zetBon] = useState(false);
  const nl = o.taal === "nl";
  if (bon)
    return (
      <Kaart taal={o.taal} kop={nl ? "Zo krijgt kantoor het" : "This is what the office gets"}>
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
        kop={nl ? "Aanvraag ontvangen" : "Request received"}
        uitleg={
          nl
            ? `Je afspraak staat nog niet vast. ${REACTIE.nl} Dan spreken we de tijd af. De bevestiging komt via ${klein(bevestigVia(contact).nl)}.`
            : `Your appointment isn't confirmed yet. ${REACTIE.en} Then we agree on a time and confirm by ${klein(bevestigVia(contact).en)}.`
        }
      >
        <Bon
          regels={[
            [nl ? "Kenmerk" : "Reference", kenmerk],
            ...verstuurdRegels(werkbon, contact, o.taal),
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
  const soort = o.g.gevaar;
  const id = soort && GEVAAR_ID[soort];
  const vast = id ? o.vast(id) : null;
  if (vast) {
    const brand = id === "gevaar-gas" || id === "gevaar-rook";
    const bel112 = (
      <a key="112" className={brand ? "ja" : ""} href="tel:112" onClick={o.bel}>
        {nl ? "Bel 112" : "Call 112"}
      </a>
    );
    const belOns = (
      <a key="ons" className={brand ? "" : "ja"} href={o.klant.telefoon.link} onClick={o.bel}>
        {nl ? `Bel ${o.klant.bedrijf}` : `Call ${o.klant.bedrijf}`}
      </a>
    );
    const belNet = (
      <a key="net" href="tel:08009009" onClick={o.bel}>
        {nl ? "Bel 0800 9009" : "Call 0800 9009"}
      </a>
    );
    const knoppen =
      id === "gevaar-gas"
        ? [bel112, belNet]
        : id === "gevaar-rook"
          ? [bel112, belNet, belOns]
          : [belOns, bel112];
    return (
      <>
        <p className="bij" role="alert" tabIndex={-1} data-gevaar>
          {nl ? "Dit kan gevaarlijk zijn" : "This may be dangerous"}
        </p>
        <section className="kaart">
          <p style={{ fontWeight: 600 }}>{vast}</p>
          {knoppen.map((k) => (
            <div className="kn" key={k.key}>
              {k}
            </div>
          ))}
        </section>
      </>
    );
  }
  return (
    <>
      <p className="bij" role="alert" tabIndex={-1} data-gevaar>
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
          <a href={o.klant.telefoon.link} onClick={o.bel}>
            {nl ? `Geen brand? Bel ${o.klant.bedrijf}` : `No fire? Call ${o.klant.bedrijf}`}
          </a>
        </div>
        <p className="stil" style={{ textAlign: "center" }}>
          {o.klant.telefoon.toon}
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

/** Is er nog geen klus, dan loopt een gesprek nooit dood: deze twee wegen kan iedereen op. */
function Wegwijs({ o }: { o: Omgeving }) {
  const nl = o.taal === "nl";
  const voorbij = useContext(Voorbij);
  if (voorbij || o.verstuurd || o.g.dienst) return null;
  const weg = (zin: string, actie: Actie) => (
    <button onClick={() => o.doe({ type: "met", zin, actie })}>{zin}</button>
  );
  return (
    <div className="keuze">
      {weg(nl ? "Ik heb een storing" : "I have a power problem", {
        type: "dienst",
        dienst: "storing",
      })}
      {weg(nl ? "Ik wil iets laten doen" : "I want something done", {
        type: "naar",
        stap: "diensten",
      })}
    </div>
  );
}

export function AntwoordScherm({ o }: { o: Omgeving }) {
  const voorbij = useContext(Voorbij);
  const { blok, voorstel, antwoordTekst, pagina } = o.g;
  const link = pagina ? o.klant.pagina(pagina, o.taal) : null;
  const nakijken = link ? (
    <a className="link" href={link} target="_blank" rel="noopener">
      {o.taal === "nl" ? "Bekijk dit op onze site" : "See this on our site"}
    </a>
  ) : null;
  /** De kast die is aangetikt op de prijskaart. */
  const [kast, zetKast] = useState<Tekening | null>(null);
  const fase: Fase | undefined = kast ? (kast === "een_fase" ? "een" : "drie") : undefined;
  const naam =
    kast === "een_fase" ? T("1 fase", "1 phase")[o.taal] : T("3 fasen", "3 phases")[o.taal];
  const kan = kastAan && o.g.dienst !== "storing";
  if (blok?.soort === "prijskaart")
    return (
      <section className={`beurt${voorbij ? " voorbij" : ""}`}>
        {voorbij ? (
          <div className="terug">
            <PrijskaartBlok blok={blok} uitleg={antwoordTekst} taal={o.taal} />
          </div>
        ) : (
          <Vorm>
            <PrijskaartBlok
              blok={blok}
              uitleg={antwoordTekst}
              taal={o.taal}
              gekozen={kast}
              kies={(k) => zetKast(k === kast ? null : k)}
            >
              {kast && kan ? (
                <button
                  type="button"
                  className="fotoknop"
                  onClick={() =>
                    o.doe({
                      type: "met",
                      zin: o.taal === "nl" ? `Een kast met ${naam}` : `A box with ${naam}`,
                      actie: metKastKeuze(o.g, fase!),
                    })
                  }
                >
                  {o.taal === "nl" ? `Kies ${naam}` : `Choose ${naam}`}
                </button>
              ) : (
                <FotoKnop opKlik={() => o.kastFoto(fase)}>
                  {o.taal === "nl" ? "Foto sturen" : "Send a photo"}
                </FotoKnop>
              )}
            </PrijskaartBlok>
            {!kan ? null : kast ? (
              <button className="link" onClick={() => o.kastFoto(fase)}>
                {o.taal === "nl" ? "Liever een foto sturen" : "Send a photo instead"}
              </button>
            ) : (
              <button
                className="link"
                onClick={() => o.doe({ type: "dienst", dienst: "groepenkast" })}
              >
                {o.taal === "nl" ? "Groepenkast aanvragen" : "Request a fuse box"}
              </button>
            )}
            {nakijken}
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
          {nakijken}
          <VerderMet o={o} voorstel={voorstel} />
          {voorstel ? null : <Wegwijs o={o} />}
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
  const vast = o.vast("weet-ik-niet");
  return (
    <>
      {later ? null : (
        <Voorbij.Provider value={voorbij || Boolean(vraag?.antwoord)}>
          <Kaart
            taal={o.taal}
            kop={vast ?? (nl ? "Dat vraag ik na op kantoor." : "I'll ask the office.")}
            uitleg={
              vast
                ? undefined
                : nl
                  ? "Ik weet dit niet zeker. Het antwoord komt hier in de chat."
                  : "I'm not sure about this. The reply will appear here in the chat."
            }
          >
            <Wegwijs o={o} />
            <div className="kn">
              <a href={o.klant.telefoon.link} onClick={o.bel}>
                {nl ? "Haast? Bel ons" : "Urgent? Call us"}
              </a>
            </div>
            <a className="link" {...o.app("nagevraagd", vraag?.tekst)}>
              {nl
                ? "Liever antwoord via WhatsApp? App je vraag"
                : "Prefer WhatsApp? Send your question"}
            </a>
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

/** Sparky kan deze vraag niet zelf beantwoorden. Een mens neemt het over, met wat er al is ingevuld. */
function NaarMens({ o }: { o: Omgeving }) {
  const nl = o.taal === "nl";
  const vraag = o.g.antwoordTekst;
  return (
    <Kaart
      taal={o.taal}
      kop={
        vraag
          ? nl
            ? "Dat weet ik niet zeker."
            : "I'm not sure about that."
          : nl
            ? "Dat regelt kantoor voor je."
            : "The office can help you with that."
      }
      uitleg={
        nl
          ? "Een collega helpt je verder. We zetten klaar wat je al hebt ingevuld. Je leest het eerst zelf en verstuurt het dan."
          : "A colleague will help you. We'll prepare what you've already filled in. You read it first, then send it yourself."
      }
    >
      <div className="kn">
        <button className="ja" onClick={() => o.geefDoor("whatsapp", "vraag", vraag)}>
          {nl ? "Verder via WhatsApp" : "Continue on WhatsApp"}
        </button>
        <button onClick={() => o.geefDoor("mail", "vraag", vraag)}>
          {nl ? "Verder via mail" : "Continue by email"}
        </button>
      </div>
      <p className="stil">
        {o.fotos.length
          ? nl
            ? "Je foto's gaan niet vanzelf mee. Voeg ze toe in WhatsApp of je mail. "
            : "Your photos aren't included. Add them in WhatsApp or your email. "
          : ""}
        {nl ? "Opent je mail niet? Ons adres is " : "Email not opening? Our address is "}
        {o.klant.mail}.
      </p>
      <a className="link" href={o.klant.telefoon.link} onClick={o.bel}>
        {nl ? "Liever bellen" : "Rather call"}
      </a>
      {o.g.dienst ? <VerderMet o={o} voorstel={null} /> : <Wegwijs o={o} />}
    </Kaart>
  );
}
export function KantoorVraagScherm({
  o,
  vraag,
}: {
  o: Omgeving;
  /** Niets als kantoor nog niet in de chat kan antwoorden. */
  vraag?: (tekst: string, kenmerk: string) => Promise<void>;
}) {
  return vraag ? <KantoorFormulier o={o} vraag={vraag} /> : <NaarMens o={o} />;
}
function KantoorFormulier({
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
              ? "Naam en telefoon, dan kunnen we je terugbellen"
              : "Name and phone, so we can call you back"}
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
