import { Component, lazy, Suspense, useEffect, useState, type ReactNode } from "react";
import type { Taal } from "@/lib/sparky/contract";
import { gesprekLoopt, useSparkyPlekken, useSparkyStand, zetSparky } from "./oproep";

/** Een mislukte lading blijft bij React bewaard. Een nieuwe poging krijgt daarom een nieuw onderdeel. */
const laad = () => lazy(() => import("./chat"));
let Chat = laad();

/** Laadt de chat niet, dan blijft de pagina gewoon werken en wijst de knop naar bellen. */
class Vangnet extends Component<{ children: ReactNode }, { stuk: boolean }> {
  state = { stuk: false };
  static getDerivedStateFromError = () => ({ stuk: true });
  componentDidCatch() {
    Chat = laad();
    document.documentElement.style.overflow = "";
    zetSparky({ laadt: false, oproep: null, mislukt: true, loopt: false });
  }
  render() {
    return this.state.stuk ? null : this.props.children;
  }
}

/** Eén chat voor de hele website, zodat een gesprek doorloopt als de klant naar een andere pagina gaat. */
export function SparkyGastheer({ taal }: { taal: Taal }) {
  const aan = useSparkyPlekken().length > 0;
  const { oproep, loopt, poging } = useSparkyStand();
  // Eenmaal geladen blijft de chat staan, ook als hij dicht is.
  const [nodig, zetNodig] = useState(false);
  if (aan && !nodig && (oproep || loopt)) zetNodig(true);
  useEffect(() => {
    if (aan && gesprekLoopt()) zetSparky({ loopt: true });
  }, [aan]);
  if (!aan || !nodig) return null;
  return (
    <Vangnet key={poging}>
      <Suspense fallback={null}>
        <Chat taal={taal} />
      </Suspense>
    </Vangnet>
  );
}
