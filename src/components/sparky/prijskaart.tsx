import { KASTEN } from "./kasten";
import type { ReactNode } from "react";

export type Tekening = keyof typeof KASTEN;

export type PrijsKolom = {
  code: Tekening;
  naam: string;
  beeld: string;
  vanaf?: string;
  bedrag: string;
};

/** Gelijkwaardige prijzen naast elkaar, met een tekening erbij. Staat in het witte vlak van de chat. */
export function PrijsKaart({
  kolommen,
  kop,
  uitleg,
  gekozen = null,
  kies,
  info,
  tik = "",
  children,
}: {
  kolommen: PrijsKolom[];
  kop: string;
  uitleg: string;
  gekozen?: Tekening | null;
  /** Zonder dit zijn de kasten alleen om naar te kijken. */
  kies?: (k: Tekening) => void;
  /** Wat er bij de aangetikte kast hoort. Komt in de plaats van de gewone uitleg. */
  info?: ReactNode;
  /** De woorden onder de prijs, zodat je ziet dat je kunt tikken. */
  tik?: string;
  /** De knop eronder. */
  children?: ReactNode;
}) {
  return (
    <div className="prijskaart">
      <ul>
        {kolommen.map((k) => {
          const inhoud = (
            <>
              <b>{k.naam}</b>
              <img src={k.beeld} alt="" width="126" height="224" />
              <span className="prijs">
                {k.vanaf ? <small>{k.vanaf} </small> : null}
                <strong>{k.bedrag}</strong>
              </span>
            </>
          );
          return (
            <li key={k.code}>
              {kies ? (
                <button
                  type="button"
                  aria-pressed={gekozen === k.code}
                  onClick={() => kies(k.code)}
                >
                  {inhoud}
                  <span className="tik">{tik}</span>
                </button>
              ) : (
                inhoud
              )}
            </li>
          );
        })}
      </ul>
      {info ? (
        // De knop staat boven de lijst, zodat je hem meteen ziet.
        <>
          {children}
          {info}
        </>
      ) : (
        <>
          <h2>{kop}</h2>
          <p className="tekst">{uitleg}</p>
          {children}
        </>
      )}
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
