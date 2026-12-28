import { KASTEN } from "@/components/sparky/kasten";
import { Lamp } from "@/components/sparky/lamp";
import { usePathname } from "@/lib/i18n";
import type { Taal } from "@/lib/sparky/contract";
import { knopOpPad } from "@/lib/sparky/plek";
import type { SparkyPlek } from "@/lib/sparky/schakelaar";
import {
  leesPaginaStart,
  usePaginaStart,
  useSparkyPlekken,
  useSparkyStand,
  vraagSparky,
  type Oproep,
} from "./oproep";
import { BLOKKEN, BOVEN, LAADT, MISLUKT, NIEUW, VERDER } from "./teksten";
import "./sparky-site.css";

/** De knop die de chat opent. Loopt er al een gesprek, dan gaat hij daarmee verder. */
function Knoppen({ taal, knop, oproep }: { taal: Taal; knop: string; oproep: Oproep }) {
  const { loopt, laadt, mislukt } = useSparkyStand();
  return (
    <>
      <button
        type="button"
        className="vf-knop"
        aria-haspopup="dialog"
        aria-busy={laadt}
        onClick={() => vraagSparky(oproep)}
      >
        {laadt ? LAADT[taal] : loopt ? VERDER[taal] : knop}
      </button>
      {loopt ? (
        <button
          type="button"
          className="vf-link"
          onClick={() => vraagSparky({ ...oproep, nieuw: true })}
        >
          {NIEUW[taal]}
        </button>
      ) : null}
      <p className="vf-fout" role="status">
        {mislukt ? MISLUKT[taal] : ""}
      </p>
    </>
  );
}

/** Sparky als blok in een bestaande pagina. Staat de schakelaar uit, dan is hier niets. */
export function SparkyBlok({ plek, taal }: { plek: Exclude<SparkyPlek, "home">; taal: Taal }) {
  const aan = useSparkyPlekken().includes(plek);
  const b = BLOKKEN[plek];
  usePaginaStart(b.start, aan);
  if (!aan) return null;
  return (
    <aside className="vf-plek" aria-label="Sparky">
      <div className={`vf-sparky${b.kast ? " met-beeld" : ""}`}>
        <span className="vf-lamp">
          <Lamp sterkte={0.06} />
        </span>
        <div className="vf-tekst">
          <h2>{b.kop[taal]}</h2>
          <p>{b.tekst[taal]}</p>
          <Knoppen taal={taal} knop={b.knop[taal]} oproep={{ start: b.start }} />
        </div>
        {b.kast ? <img className="vf-kast" src={KASTEN.drie_fasen} alt="" loading="lazy" /> : null}
      </div>
    </aside>
  );
}

/** Staat Sparky bovenaan de homepage? */
export const useSparkyBoven = () => useSparkyPlekken().includes("home");
/** De bovenkant van de homepage. De kop staat in de pagina zelf, ook zonder dat de chat laadt. */
export function SparkyBoven({ taal }: { taal: Taal }) {
  const { loopt } = useSparkyStand();
  return (
    <div className="vf-boven">
      <span className="vf-lamp">
        <Lamp sterkte={0.06} />
      </span>
      <h1>
        <small>{BOVEN.plaats[taal]}</small> {BOVEN.kop[taal]}
      </h1>
      <Knoppen taal={taal} knop={BOVEN.knop[taal]} oproep={{}} />
      {loopt ? null : (
        <div className="vf-vragen">
          {BOVEN.vragen.map((v) => (
            <button key={v.nl} type="button" onClick={() => vraagSparky({ zin: v[taal] })}>
              {v[taal]}
            </button>
          ))}
          <button
            type="button"
            onClick={() =>
              vraagSparky({
                start: [
                  {
                    type: "met",
                    zin: BOVEN.laten[taal],
                    actie: { type: "naar", stap: "diensten" },
                  },
                ],
              })
            }
          >
            {BOVEN.laten[taal]}
          </button>
        </div>
      )}
      <p className="vf-wie">{BOVEN.wie[taal]}</p>
    </div>
  );
}

/**
 * De derde knop in de balk onderaan een telefoon. Bellen blijft de grootste. Hij staat alleen op
 * pagina's waar Sparky aanstaat, ook als er al een gesprek loopt.
 */
export function SparkyBalkKnop({ taal }: { taal: Taal }) {
  const { loopt } = useSparkyStand();
  const pad = usePathname();
  if (!knopOpPad(pad, useSparkyPlekken())) return null;
  return (
    <button
      type="button"
      className="vf-balkknop"
      aria-haspopup="dialog"
      onClick={() => vraagSparky({ start: leesPaginaStart() })}
    >
      {loopt
        ? taal === "nl"
          ? "Verder"
          : "Continue"
        : taal === "nl"
          ? "Vraag Sparky"
          : "Ask Sparky"}
    </button>
  );
}
