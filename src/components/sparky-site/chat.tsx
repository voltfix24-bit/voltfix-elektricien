import { useEffect, useRef, useState } from "react";
import { Sparky, type SparkyHandvat } from "@/components/sparky/sparky";
import { useTurnstileToken } from "@/lib/booking/use-turnstile-token";
import { trackSparky } from "@/lib/booking/analytics";
import { maakSparkyMeting } from "@/lib/stappen/meting";
import type { Taal } from "@/lib/sparky/contract";
import { maakEchteDienst } from "@/lib/sparky/echte-dienst";
import { useSparkyStand, zetSparky } from "./oproep";

/** De chat zelf, met de echte achterkant. Dit deel laadt pas na een tik op een knop. */
export default function Chat({ taal: paginaTaal }: { taal: Taal }) {
  const { oproep } = useSparkyStand();
  const [taal, zetTaal] = useState(paginaTaal);
  const [klaar, zetKlaar] = useState(false);
  const chat = useRef<SparkyHandvat>(null);
  const plek = useRef<HTMLDivElement>(null);
  const controle = useTurnstileToken(plek);
  const taalNu = useRef(taal);
  taalNu.current = taal;
  const [stappen] = useState(() => maakSparkyMeting(() => taalNu.current));
  const nu = useRef(controle);
  nu.current = controle;
  const [dienst] = useState(() => maakEchteDienst({ controle: () => nu.current() }));

  // Een andere pagina in een andere taal: een lopend gesprek houdt zijn eigen taal.
  useEffect(() => {
    if (!chat.current?.loopt()) zetTaal(paginaTaal);
  }, [paginaTaal]);
  useEffect(() => {
    const h = chat.current;
    if (!klaar || !oproep || !h) return;
    if (h.loopt() && !oproep.nieuw) h.open();
    else
      h.open(
        oproep.zin ? [] : (oproep.start ?? (oproep.nieuw ? [] : undefined)),
        undefined,
        oproep.zin,
      );
    zetSparky({ oproep: null, laadt: false });
  }, [klaar, oproep]);
  return (
    <Sparky
      ref={chat}
      toon="niets"
      taal={taal}
      opTaal={zetTaal}
      dienst={dienst}
      opStap={(m) => {
        trackSparky(m);
        stappen.meld(m);
      }}
      opOpnieuw={stappen.opnieuw}
      opLoopt={(loopt) => zetSparky({ loopt })}
      opKlaar={() => zetKlaar(true)}
      terugPlek={() => document.querySelector<HTMLElement>("main .vf-knop, .vf-balkknop")}
      extra={<div ref={plek} />}
    />
  );
}
