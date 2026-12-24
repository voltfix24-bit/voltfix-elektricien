import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { T, type Blok, type Foto, type Taal, type Tekst } from "@/lib/sparky/contract";
import { begrepen } from "@/lib/sparky/herken";
import { bedrag, isKantoortijd } from "@/lib/sparky/tarief";
import { Fasen } from "./voorbeeld";
import { KASTEN, PrijsKaart } from "./prijskaart";
import { Vorm } from "./vorm";

/** De onderdelen waarmee het scherm zichzelf opbouwt. */
const rustig = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
export const DENKTIJD = { tik: 900, bericht: 2600 };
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
          kantoor: nl ? "Kantoor van VoltFix" : "VoltFix office",
          elektricien: nl ? "Elektricien van VoltFix" : "VoltFix electrician",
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

/**
 * Even nadenken. Bij een getypte vraag langer, en dan zegt Sparky ook wat het doet.
 * "Ik zoek het uit" staat er alleen als er echt iets wordt opgezocht.
 */
export function Denkt({ taal, lang, zoekt }: { taal: Taal; lang: boolean; zoekt: boolean }) {
  const [verder, zetVerder] = useState(false);
  useEffect(() => {
    if (!zoekt) return;
    const id = setTimeout(() => zetVerder(true), 1200);
    return () => clearTimeout(id);
  }, [zoekt]);
  const nl = taal === "nl";
  return (
    <div className="beurt">
      <Vorm klasse="leeg">
        <p className="denkt" role="status">
          <Puntjes />
          {!lang
            ? null
            : verder
              ? nl
                ? "Ik zoek het voor je uit"
                : "Looking into it for you"
              : nl
                ? "Ik lees je bericht"
                : "Reading your message"}
        </p>
        {lang ? (
          <div className="glans" aria-hidden="true">
            <i />
            <i />
            <i />
          </div>
        ) : null}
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
      <ul className="prijzen">
        {blok.regels.map((r) => (
          <li key={r.naam.nl}>
            {r.tekening ? <Fasen drie={r.tekening === "drie_fasen"} /> : null}
            <span>
              {r.naam[taal]}
              <i style={{ "--deel": r.euro / top } as CSSProperties} />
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

/** De groepenkast: twee prijzen naast elkaar en een foto als volgende stap. */
export const PrijskaartBlok = ({
  blok,
  uitleg,
  taal,
  children,
}: {
  blok: Extract<Blok, { soort: "prijskaart" }>;
  uitleg: string;
  taal: Taal;
  children?: ReactNode;
}) => (
  <PrijsKaart
    kolommen={blok.kolommen.map((k) => ({
      naam: k.naam[taal],
      beeld: KASTEN[k.tekening],
      vanaf: k.vanaf ? T("vanaf", "from")[taal] : undefined,
      bedrag: bedrag(k.euro * 100, taal),
    }))}
    kop={blok.kop[taal]}
    uitleg={uitleg}
  >
    {children}
  </PrijsKaart>
);

/* ---------- De balk op de homepage schrijft voorbeelden ---------- */
export const VOORBEELDEN: Tekst[] = [
  T("Een deel van mijn huis heeft geen stroom", "Part of my home has no power"),
  T("Wat kost een groepenkast?", "What does a fuse box cost?"),
  T("De vaatwasser doet niks", "The dishwasher is dead"),
  T("Ik wil een laadpaal laten plaatsen", "I want to install an EV charger"),
];
export function useVoorbeeldzin(taal: Taal, aan: boolean): string {
  const [i, zetI] = useState(0);
  const [lang, zetLang] = useState(99);
  const zin = VOORBEELDEN[i][taal];
  useEffect(() => {
    if (!aan || rustig()) return;
    const id =
      lang < zin.length
        ? setTimeout(() => zetLang(lang + 1), 42)
        : setTimeout(() => {
            zetI((i + 1) % VOORBEELDEN.length);
            zetLang(0);
          }, 2600);
    return () => clearTimeout(id);
  }, [aan, i, lang, zin]);
  return zin.slice(0, lang);
}
