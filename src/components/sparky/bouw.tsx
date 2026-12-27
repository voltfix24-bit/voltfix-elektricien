import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { T, type Blok, type Foto, type Taal, type Tekst } from "@/lib/sparky/contract";
import { begrepen } from "@/lib/sparky/herken";
import { bedrag, isKantoortijd } from "@/lib/sparky/tarief";
import { Fasen } from "./voorbeeld";
import { groupExtraGroupPrice, groupOptions, groupPackages, groupTrust } from "@/lib/groepenkast";
import { useKlant } from "./klant";
import { KASTEN } from "./kasten";
import { PrijsKaart, type Tekening } from "./prijskaart";
import { Vorm } from "./vorm";

/** De onderdelen waarmee het scherm zichzelf opbouwt. */
const rustig = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const n = (i: number) => ({ "--n": i }) as CSSProperties;

/* ---------- Wat de klant zei, als bericht in de chat ---------- */
export function Zin({
  tekst,
  leest = false,
  fotos = [],
  taal,
  wijzig,
}: {
  tekst: string;
  leest?: boolean;
  fotos?: Foto[];
  taal: Taal;
  wijzig?: () => void;
}) {
  const delen = leest ? begrepen(tekst) : [];
  let vanaf = 0;
  return (
    <div className="mijn">
      <div className="zin">
        {fotos
          .filter((f) => !f.pdf)
          .map((f) => (
            <img key={f.id} src={f.url} alt={taal === "nl" ? "Jouw foto" : "Your photo"} />
          ))}
        <p>
          {delen.map(([a, b], i) => {
            const voor = tekst.slice(vanaf, a);
            vanaf = b;
            return (
              <span key={a}>
                {voor}
                <mark style={n(i)}>{tekst.slice(a, b)}</mark>
              </span>
            );
          })}
          {tekst.slice(vanaf)}
        </p>
      </div>
      {wijzig ? (
        <button onClick={wijzig} aria-label={`${taal === "nl" ? "Wijzig" : "Edit"}: ${tekst}`}>
          {taal === "nl" ? "Wijzig" : "Edit"}
        </button>
      ) : null}
    </div>
  );
}

/** Staat alleen boven een antwoord van een mens. Sparky zelf is de lamp bovenaan. */
export function Wie({ taal, wie }: { taal: Taal; wie: Spreker }) {
  const nl = taal === "nl";
  const { bedrijf } = useKlant();
  return (
    <p className="wie mens">
      <svg className="helm" viewBox="0 0 34 34" aria-hidden="true">
        <circle cx="17" cy="17" r="17" fill="#ffc928" />
        <path d="M7 34a10 9 0 0 1 20 0z" fill="#330295" />
        <circle cx="17" cy="17" r="6" fill="#fff" stroke="#330295" strokeWidth="2" />
        {wie === "elektricien" ? (
          <path
            d="M10 15a7 7 0 0 1 14 0zM8 15h18"
            fill="#330295"
            stroke="#330295"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        ) : null}
      </svg>
      {
        {
          kantoor: nl ? `Kantoor van ${bedrijf}` : `${bedrijf} office`,
          elektricien: nl ? `Elektricien van ${bedrijf}` : `${bedrijf} electrician`,
        }[wie]
      }
    </p>
  );
}
export type Spreker = "kantoor" | "elektricien";
export const Puntjes = () => (
  <span className="puntjes" aria-hidden="true">
    <i />
    <i />
    <i />
  </span>
);

/** Sparky zoekt een vraag op. Dit staat er alleen zolang het echt duurt. */
export function Denkt({ taal }: { taal: Taal }) {
  const nl = taal === "nl";
  return (
    <div className="beurt">
      <Vorm klasse="leeg">
        <p className="denkt" role="status">
          <Puntjes />
          {nl ? "Ik zoek het voor je uit" : "Looking into it for you"}
        </p>
        <div className="glans" aria-hidden="true">
          <i />
          <i />
          <i />
        </div>
      </Vorm>
    </div>
  );
}

/* ---------- Onderdelen bij een antwoord ---------- */
export function BlokView({
  blok,
  taal,
}: {
  blok: Exclude<Blok, { soort: "prijskaart" }>;
  taal: Taal;
}) {
  const nl = taal === "nl";
  if (blok.soort === "gebied")
    return (
      <ul className="gebied">
        {blok.plaatsen.map((p, i) => (
          <li key={p} style={n(i)}>
            {p}
          </li>
        ))}
      </ul>
    );
  if (blok.soort === "prijzen") {
    const top = Math.max(...blok.regels.map((r) => r.euro));
    return (
      <ul className={`prijzen${blok.kaal ? " kaal" : ""}`}>
        {blok.regels.map((r) => (
          <li key={r.naam.nl}>
            {r.tekening ? <Fasen drie={r.tekening === "drie_fasen"} /> : null}
            <span>
              {r.naam[taal]}
              {blok.kaal ? null : <i style={{ "--deel": r.euro / top } as CSSProperties} />}
            </span>
            <b>
              {r.vanaf ? <small>{nl ? "vanaf" : "from"}</small> : null}
              {bedrag(r.euro * 100, taal)}
            </b>
          </li>
        ))}
      </ul>
    );
  }
  const overdag = isKantoortijd(new Date());
  return (
    <div className="tijden">
      <div className={overdag ? "nu" : ""}>
        <small>{nl ? "Werkdag, 8 tot 18 uur" : "Weekdays, 8 am to 6 pm"}</small>
        <b>{bedrag(blok.overdag * 100, taal)}</b>
        {overdag ? <em>{nl ? "Nu" : "Now"}</em> : null}
      </div>
      <div className={overdag ? "" : "nu"}>
        <small>{nl ? "Avond, nacht, weekend" : "Evenings, nights, weekends"}</small>
        <b>{bedrag(blok.daarbuiten * 100, taal)}</b>
        {overdag ? null : <em>{nl ? "Nu" : "Now"}</em>}
      </div>
    </div>
  );
}

/** Wat er bij een kast hoort en wat er nog bij kan. Alles komt uit de gegevens van de site. */
function KastInfo({ kast, taal }: { kast: Tekening; taal: Taal }) {
  const t = (x: Tekst) => x[taal];
  const geld = (n: number) => bedrag(n * 100, taal);
  const pakket = groupPackages.find((p) => p.id === (kast === "een_fase" ? "single" : "three"))!;
  const groot = groupPackages.find((p) => p.id === "extended")!;
  const vast = groupTrust[taal].slice(0, 4);
  return (
    <div className="kastinfo" aria-live="polite">
      <h2>{t(T("Dit zit erbij", "This is included"))}</h2>
      <ul className="erbij">
        <li>{t(T(`${pakket.circuits} groepen`, `${pakket.circuits} circuits`))}</li>
        {vast.map((x) => (
          <li key={x}>{x}</li>
        ))}
      </ul>
      <h2>{t(T("Dit kan erbij", "You can add"))}</h2>
      <dl>
        {kast === "drie_fasen" ? (
          <div>
            <dt>
              {t(
                T(
                  `Grotere kast, ${groot.circuits} groepen`,
                  `Larger box, ${groot.circuits} circuits`,
                ),
              )}
            </dt>
            <dd>+ {geld(groot.price - pakket.price)}</dd>
          </div>
        ) : null}
        <div>
          <dt>{t(T("Extra groep, per stuk", "Extra circuit, each"))}</dt>
          <dd>+ {geld(groupExtraGroupPrice)}</dd>
        </div>
        {groupOptions.map((x) => (
          <div key={x.id}>
            <dt>{x[taal]}</dt>
            <dd>+ {geld(x.price)}</dd>
          </div>
        ))}
      </dl>
      <p className="tekst">
        {t(
          T(
            "Aarding en bedrading buiten de kast rekenen we apart. Je krijgt vooraf een vaste prijs.",
            "Earthing and wiring outside the box are charged separately. You get a fixed price first.",
          ),
        )}
      </p>
    </div>
  );
}

/** De groepenkast: twee prijzen naast elkaar. Tik je er een aan, dan zie je wat erbij hoort. */
export const PrijskaartBlok = ({
  blok,
  uitleg,
  taal,
  gekozen = null,
  kies,
  children,
}: {
  blok: Extract<Blok, { soort: "prijskaart" }>;
  uitleg: string;
  taal: Taal;
  gekozen?: Tekening | null;
  kies?: (k: Tekening) => void;
  children?: ReactNode;
}) => (
  <PrijsKaart
    kolommen={blok.kolommen.map((k) => ({
      code: k.tekening,
      naam: k.naam[taal],
      beeld: KASTEN[k.tekening],
      vanaf: k.vanaf ? T("vanaf", "from")[taal] : undefined,
      bedrag: bedrag(k.euro * 100, taal),
    }))}
    kop={blok.kop[taal]}
    uitleg={uitleg}
    gekozen={gekozen}
    kies={kies}
    tik={T("Wat zit erbij?", "What's included?")[taal]}
    info={gekozen ? <KastInfo kast={gekozen} taal={taal} /> : undefined}
  >
    {children}
  </PrijsKaart>
);

/* ---------- Voorbeelden op de homepage ---------- */
export const VOORBEELDEN: Tekst[] = [
  T("Een deel van mijn huis heeft geen stroom", "Part of my home has no power"),
  T("Wat kost een groepenkast?", "What does a fuse box cost?"),
];
