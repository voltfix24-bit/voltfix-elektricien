import type { ReactNode } from "react";
import eenFase from "@/assets/sparky/groepenkast-1-fase.svg";
import drieFasen from "@/assets/sparky/groepenkast-3-fasen.svg";

/** De tekeningen van Hassan. Als bestand, zodat ze precies blijven zoals ze zijn. */
export const KASTEN = { een_fase: eenFase, drie_fasen: drieFasen };

export type PrijsKolom = { naam: string; beeld: string; vanaf?: string; bedrag: string };

/** Gelijkwaardige prijzen naast elkaar, met een tekening erbij. Staat in het witte vlak van de chat. */
export function PrijsKaart({
  kolommen,
  kop,
  uitleg,
  children,
}: {
  kolommen: PrijsKolom[];
  kop: string;
  uitleg: string;
  /** De knop eronder. */
  children?: ReactNode;
}) {
  return (
    <div className="prijskaart">
      <ul>
        {kolommen.map((k) => (
          <li key={k.naam}>
            <b>{k.naam}</b>
            <img src={k.beeld} alt="" width="126" height="224" />
            <p>
              {k.vanaf ? <small>{k.vanaf} </small> : null}
              <strong>{k.bedrag}</strong>
            </p>
          </li>
        ))}
      </ul>
      <h2>{kop}</h2>
      <p className="tekst">{uitleg}</p>
      {children}
    </div>
  );
}

export const FotoKnop = ({ children, opKlik }: { children: ReactNode; opKlik: () => void }) => (
  <button type="button" className="fotoknop" onClick={opKlik}>
    <svg
      aria-hidden="true"
      viewBox="0 0 24 19.4"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M14.800.85H9.200L7 4H3A2.150 2.150 0 0 0 .85 6.150v10.250a2.150 2.150 0 0 0 2.150 2.150h18a2.150 2.150 0 0 0 2.150-2.150V6.150A2.150 2.150 0 0 0 21 4h-4z" />
      <circle cx="12" cy="10.500" r="4.400" />
    </svg>
    {children}
  </button>
);
