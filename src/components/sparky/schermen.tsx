import { useEffect, useRef, useState, type ReactNode } from "react";
import { business, telHref } from "@/lib/business";
import { prices } from "@/lib/pricing";
import { isPostcode, plaatsInGebied, schoonPostcode } from "@/lib/sparky/adres";
import {
  T,
  type Contact,
  type Dienst,
  type Foto,
  type FotoCategorie,
  type KantoorVraag,
  type Optie,
  type Prijs,
  type Taal,
  type Tekst,
  type Uitkomst,
  type Voorkeur,
  type Vraag,
  type Werkbon,
} from "@/lib/sparky/contract";
import { DIENSTEN } from "@/lib/sparky/diensten";
import { heelHuisUit } from "@/lib/sparky/diensten/storing";
import { vindGevaar } from "@/lib/sparky/gevaar";
import { huisVan, plekVan, type Actie, type Gesprek } from "@/lib/sparky/gesprek";
import { APPARATEN, KAMERS } from "@/lib/sparky/huis";
import { bedrag, werkdagen } from "@/lib/sparky/tarief";
import { leesVoorkeur, werkbonRegels } from "@/lib/sparky/werkbon";
import { Huis } from "./huis";
import { Fasen, Voorbeeld } from "./voorbeeld";

export type Omgeving = {
  g: Gesprek;
  taal: Taal;
  doe: (a: Actie) => void;
  sluit: () => void;
  bel: (e: React.MouseEvent) => void;
  fotos: Foto[];
  kiesFoto: (categorieen?: readonly FotoCategorie[]) => void;
  haalWeg: (id: string) => void;
};

const Kaart = ({
  kop,
  uitleg,
  children,
}: {
  kop: string;
  uitleg?: string;
  children?: ReactNode;
}) => (
  <section className="kaart">
    <h2>{kop}</h2>
    {uitleg ? <p className="stil">{uitleg}</p> : null}
    {children}
  </section>
);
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
export function Begin({ o, start }: { o: Omgeving; start: (a: Actie) => void }) {
  const t = (x: Tekst) => x[o.taal];
  return (
    <>
      <p className="bij">{t(T("Wat is er aan de hand?", "What's going on?"))}</p>
      <div className="pillen">
        <button onClick={() => start({ type: "dienst", dienst: "storing" })}>
          {t(T("Er doet iets het niet", "Something isn't working"))}
        </button>
        <button
          onClick={() => start({ type: "dienst", dienst: "storing", ingevuld: heelHuisUit() })}
        >
          {t(T("Alles is donker", "Everything is dark"))}
        </button>
        <button onClick={() => start({ type: "naar", stap: "diensten" })}>
          {t(T("Iets laten doen", "Get a job done"))}
        </button>
        <button onClick={() => start({ type: "naar", stap: "kantoorvraag" })}>
          {t(T("Vraag over mijn klus", "Question about my job"))}
        </button>
        <button className="heet" onClick={() => start({ type: "naar", stap: "gevaar" })}>
          {t(T("Ik ruik brandlucht", "I smell burning"))}
        </button>
      </div>
    </>
  );
}

export function Diensten({ o }: { o: Omgeving }) {
  return (
    <Kaart kop={o.taal === "nl" ? "Wat wil je laten doen?" : "What would you like done?"}>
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
        <button className="zacht" onClick={() => o.doe({ type: "naar", stap: "kantoorvraag" })}>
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
    <Kaart kop={v.titel[o.taal]} uitleg={v.uitleg?.[o.taal]}>
      {v.code === "meterkast" ? (
        <Huis
          taal={o.taal}
          antwoord={{ soort: "huis", alles: false, plekken: [] }}
          kamer="meterkast"
          stand="kapot"
          kiesbaar={[]}
        />
      ) : null}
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
  const weetNiet = () =>
    doe({ type: "antwoord", antwoord: { soort: "huis", alles: false, plekken: [] } });
  const kop = !g.kamer || h.kamers.length === 1 ? v.titel[taal] : KAMERS[g.kamer].naam[taal];
  const uitleg = !g.kamer
    ? nl
      ? "Tik het vertrek aan."
      : "Tap the room."
    : kapot
      ? nl
        ? "Tik aan wat het niet doet."
        : "Tap what isn't working."
      : nl
        ? "Tik aan wat er komt."
        : "Tap everything you'll have.";
  return (
    <Kaart kop={kop} uitleg={uitleg}>
      <Huis
        taal={taal}
        antwoord={huis}
        kamer={g.kamer}
        stand={h.stand}
        kiesbaar={h.kamers}
        opKamer={(kamer) => doe({ type: "kamer", kamer })}
        opApparaat={(apparaat) => doe({ type: "apparaat", apparaat })}
      />
      {g.kamer ? (
        <>
          <div className={`chips${kapot ? "" : " wens"}`}>
            {kapot ? (
              <button
                className="niks"
                aria-pressed={Boolean(plek?.alles)}
                onClick={() => doe({ type: "alles_hier" })}
              >
                {nl ? "Niks doet het hier" : "Nothing works here"}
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
            {h.kamers.length > 1 ? (
              <button onClick={() => doe({ type: "huis" })}>
                {nl ? "Ander vertrek" : "Other room"}
              </button>
            ) : (
              <button onClick={weetNiet}>{WEET_NIET[taal]}</button>
            )}
            <button className="ja" disabled={leeg} onClick={verder}>
              {VERDER[taal]}
            </button>
          </Knoppen>
        </>
      ) : (
        <>
          <Knoppen>
            <button aria-pressed={huis.alles} onClick={() => doe({ type: "alles" })}>
              {huis.alles ? (nl ? "Toch niet alles" : "Not everything") : h.alles?.[taal]}
            </button>
            <button className="ja" disabled={leeg} onClick={() => doe({ type: "verder" })}>
              {VERDER[taal]}
            </button>
          </Knoppen>
          {leeg ? (
            <button className="link" onClick={weetNiet}>
              {WEET_NIET[taal]}
            </button>
          ) : null}
        </>
      )}
    </Kaart>
  );
}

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
export function Check({ o }: { o: Omgeving }) {
  const c = o.g.dienst ? DIENSTEN[o.g.dienst].controle?.(o.g.antwoorden) : null;
  if (!c) return null;
  const t = (x: Tekst) => x[o.taal];
  return (
    <>
      <Kaart kop={t(c.titel)}>
        <p>{t(c.uitleg)}</p>
        <p className="tip">{t(c.check)}</p>
        <div className="kn">
          {c.antwoorden.map((a, i) => (
            <button
              key={a.nl}
              onClick={() =>
                o.doe({
                  type: "check",
                  vermoeden: c.vermoeden,
                  antwoord: i as 0 | 1,
                  klaar: c.eersteLostOp && i === 0,
                })
              }
            >
              {t(a)}
            </button>
          ))}
        </div>
        <button className="link" onClick={() => o.doe({ type: "naar", stap: "uitkomst" })}>
          {o.taal === "nl" ? "Dat kan of durf ik niet" : "I can't or don't dare to"}
        </button>
      </Kaart>
      <p className="bij">{o.taal === "nl" ? "Probeer dit eerst" : "Try this first"}</p>
    </>
  );
}

export function Opgelost({ o }: { o: Omgeving }) {
  const nl = o.taal === "nl";
  const straat = o.g.check?.vermoeden === "straat";
  return (
    <>
      <Kaart
        kop={
          straat
            ? nl
              ? "Bel Liander: 0800 9009"
              : "Call Liander: 0800 9009"
            : nl
              ? "Dan heb je ons niet nodig"
              : "Then you don't need us"
        }
      >
        <p>
          {straat
            ? nl
              ? "De netbeheerder lost dit op. Kijk ook op liander.nl/storingen."
              : "The grid operator fixes this. Also see liander.nl/storingen."
            : nl
              ? "Komt het terug? Zolang deze pagina open staat, weet ik nog wat je hebt verteld."
              : "If it comes back, I still know what you told me while this page is open."}
        </p>
        <div className="kn">
          <button onClick={() => o.doe({ type: "naar", stap: "uitkomst" })}>
            {nl ? "Toch een monteur" : "Send someone anyway"}
          </button>
          <button className="ja" onClick={o.sluit}>
            {nl ? "Bedankt" : "Thanks"}
          </button>
        </div>
      </Kaart>
      <p className="bij">{nl ? "Kosten: niets" : "Cost: nothing"}</p>
    </>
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
  return (
    <>
      <Kaart kop={u.titel[taal]}>
        {p ? (
          <div>
            <div className="prijs">
              <small>{VORM[p.vorm][taal]}</small>
              {bedrag(p.totaalCenten, taal)}
            </div>
            {p.vorm === "eerste_uur" ? (
              <p className="stil" style={{ marginTop: 9 }}>
                {nl
                  ? `Tarief van dit moment. Op werkdagen tussen 8 en 18 uur ${euro(prices.emergencyFirstHour)}, anders ${euro(prices.offHoursFirstHour)}. Met btw.`
                  : `Rate right now. Weekdays between 8 am and 6 pm ${euro(prices.emergencyFirstHour)}, otherwise ${euro(prices.offHoursFirstHour)}. VAT included.`}
              </p>
            ) : null}
          </div>
        ) : null}
        {u.schouwprijs ? (
          <p className="regel">
            <span>{nl ? "Schouw bij jou thuis" : "Visit to your home"}</span>
            <b>{bedrag(u.schouwprijs.totaalCenten, taal)}</b>
          </p>
        ) : null}
        <ul className="letop">
          {u.letOp.map((x) => (
            <li key={x.nl}>{x[taal]}</li>
          ))}
        </ul>
        {def.extras ? (
          <>
            <h3>{def.extras.titel[taal]}</h3>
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
          </>
        ) : null}
        <Knoppen>
          <button onClick={o.sluit}>{nl ? "Nu niet" : "Not now"}</button>
          <button className="ja" onClick={() => o.doe({ type: "verder" })}>
            {nl ? "Ja, graag" : "Yes, please"}
          </button>
        </Knoppen>
      </Kaart>
      <p className="bij">{nl ? "Jij beslist, vooraf" : "You decide, upfront"}</p>
    </>
  );
}

const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export function Wanneer({ o }: { o: Omgeving }) {
  const { g, taal } = o;
  const nl = taal === "nl";
  const nu = new Date();
  const opDag =
    g.dienst === "perilex" || g.dienst === "keuring" || g.dienst === "stopcontact_verlichting";
  const opties: Voorkeur[] =
    g.dienst === "storing"
      ? [
          { soort: "zsm" },
          { soort: "vandaag" },
          { soort: "morgen" },
          ...(nu.getDay() >= 1 && nu.getDay() <= 4 ? [{ soort: "deze_week" } as const] : []),
        ]
      : [
          { soort: "zsm" },
          ...(opDag
            ? werkdagen(nu, 4).map((d) => ({ soort: "datum" as const, datum: iso(d) }))
            : [{ soort: "maand" } as const]),
          { soort: "later" },
        ];
  return (
    <Kaart
      kop={nl ? "Wanneer komt het uit?" : "When suits you?"}
      uitleg={
        nl
          ? "Dit is je voorkeur. Kantoor bevestigt de tijd."
          : "This is your preference. The office confirms the time."
      }
    >
      <div className="keuze">
        {opties.map((v) => {
          const tekst = leesVoorkeur(v, taal);
          return (
            <button key={tekst} onClick={() => o.doe({ type: "voorkeur", voorkeur: v })}>
              {tekst[0].toUpperCase() + tekst.slice(1)}
            </button>
          );
        })}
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
    <form className="kaart" onSubmit={stuur} noValidate>
      <h2>{nl ? "Waar mogen we heen?" : "Where should we go?"}</h2>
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
      <Kaart kop="Zo krijgt kantoor het">
        <Bon regels={werkbonRegels(werkbon, contact, o.fotos)} />
        <div className="kn">
          <button onClick={() => zetBon(false)}>{nl ? "Terug" : "Back"}</button>
        </div>
      </Kaart>
    );
  return (
    <>
      <Kaart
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
      </Kaart>
      <p className="bij">
        {nl
          ? "Ik zie het licht. De monteur straks ook."
          : "I see the light. Your electrician will too."}
      </p>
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
  const start = (dienst: Dienst) => o.doe({ type: "dienst", dienst });
  if (o.g.dienst)
    return (
      <div className="kn">
        <button className="ja" onClick={() => o.doe({ type: "terug" })}>
          {nl ? "Verder met mijn aanvraag" : "Back to my request"}
        </button>
      </div>
    );
  if (voorstel)
    return (
      <div className="kn">
        <button className="ja" onClick={() => start(voorstel)}>
          {nl ? "Ja, regel dit voor mij" : "Yes, arrange this for me"}
        </button>
      </div>
    );
  return (
    <div className="kn">
      <button onClick={() => start("storing")}>
        {nl ? "Er is een storing" : "I have a problem"}
      </button>
      <button onClick={() => o.doe({ type: "naar", stap: "diensten" })}>
        {nl ? "Iets laten doen" : "Get a job done"}
      </button>
    </div>
  );
}

export function AntwoordScherm({ o, voorstel }: { o: Omgeving; voorstel: Dienst | null }) {
  return (
    <>
      <section className="kaart">
        <p style={{ whiteSpace: "pre-line" }}>{o.g.antwoordTekst}</p>
        <VerderMet o={o} voorstel={voorstel} />
      </section>
      <p className="bij">{o.taal === "nl" ? "Wil je nog iets weten?" : "Anything else?"}</p>
    </>
  );
}

export function Nagevraagd({ o, vraag }: { o: Omgeving; vraag: KantoorVraag | undefined }) {
  const nl = o.taal === "nl";
  const binnen = Boolean(vraag?.antwoord);
  return (
    <>
      <Kaart
        kop={
          binnen
            ? nl
              ? "Kantoor heeft geantwoord"
              : "The office has replied"
            : nl
              ? "Ik vraag het na"
              : "I'll ask the office"
        }
      >
        <div className="gesprekje" aria-live="polite">
          <p className="ik">{vraag?.tekst}</p>
          {binnen ? (
            <p className="zij">
              <b>VoltFix</b>
              {vraag?.antwoord}
            </p>
          ) : (
            <p className="zij wacht">{nl ? "Wacht op antwoord…" : "Waiting for a reply…"}</p>
          )}
        </div>
        {binnen ? null : (
          <p className="stil">
            {nl
              ? "Dit weet ik niet zeker. Het antwoord komt hier, laat deze pagina dus open."
              : "I'm not sure about this. The reply appears here, so keep this page open."}
          </p>
        )}
        <VerderMet o={o} voorstel={null} />
      </Kaart>
      <p className="bij">
        {binnen
          ? nl
            ? "Wil je nog iets weten?"
            : "Anything else?"
          : nl
            ? "Liever eerlijk dan gokken"
            : "Honest beats guessing"}
      </p>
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
    <form
      className="kaart"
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
      <h2>{nl ? "Wat wil je weten?" : "What would you like to know?"}</h2>
      <p className="stil">
        {nl
          ? "Over een afspraak, offerte, factuur of iets anders."
          : "About an appointment, quote, invoice or anything else."}
      </p>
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
          {nl ? "Versturen lukte niet. Probeer het opnieuw." : "Sending failed. Please try again."}
        </p>
      ) : null}
      <div className="kn">
        <button className="ja" disabled={!tekst.trim() || bezig}>
          {nl ? "Stuur mijn vraag" : "Send my question"}
        </button>
      </div>
    </form>
  );
}
