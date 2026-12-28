import { useEffect, useSyncExternalStore } from "react";
import { getRouteApi } from "@tanstack/react-router";
import type { Actie } from "@/lib/sparky/gesprek";
import type { SparkyPlek } from "@/lib/sparky/schakelaar";

/**
 * De knoppen op de pagina vragen om de chat, de chat zelf wordt pas dan geladen. Dit bestand is
 * bewust klein: het zit in de gewone website.
 */
export type Oproep = {
  /** De eerste stap die bij de pagina past. */
  start?: Actie[];
  /** Een voorbeeldvraag, alsof de klant hem typt. */
  zin?: string;
  /** Begin opnieuw, ook als er al een gesprek loopt. */
  nieuw?: boolean;
};
type Stand = {
  oproep: Oproep | null;
  loopt: boolean;
  laadt: boolean;
  mislukt: boolean;
  /** Telt op bij elke nieuwe poging om de chat te laden. */
  poging: number;
};
const LEEG: Stand = { oproep: null, loopt: false, laadt: false, mislukt: false, poging: 0 };
let stand = LEEG;
const luisteraars = new Set<() => void>();
export const zetSparky = (n: Partial<Stand>) => {
  stand = { ...stand, ...n };
  luisteraars.forEach((l) => l());
};
export const useSparkyStand = () =>
  useSyncExternalStore(
    (l) => {
      luisteraars.add(l);
      return () => luisteraars.delete(l);
    },
    () => stand,
    () => LEEG,
  );
/** Laadde de chat eerder niet, dan probeert een nieuwe tik het opnieuw. */
export const vraagSparky = (oproep: Oproep) =>
  zetSparky({
    oproep,
    laadt: true,
    mislukt: false,
    poging: stand.poging + (stand.mislukt ? 1 : 0),
  });

/** Staat er nog een gesprek in dit tabblad? Zonder de chat te laden. */
export function gesprekLoopt(): boolean {
  try {
    const b = JSON.parse(sessionStorage.getItem("sparky:gesprek") ?? "null");
    // Een foto vóór het eerste bericht telt ook: een nieuw gesprek zou hem wissen.
    return b?.gesprek?.pad?.length > 0 || b?.fotos?.length > 0;
  } catch {
    return false;
  }
}

const root = getRouteApi("__root__");
/** De plekken waar Sparky aan staat. Leeg betekent: de website is precies zoals zonder Sparky. */
export function useSparkyPlekken(): readonly SparkyPlek[] {
  const data = root.useLoaderData() as { sparky?: SparkyPlek[] } | undefined;
  return data?.sparky ?? [];
}

/** Met één blok op de pagina weten we ook welke eerste stap bij de knop onderaan hoort. */
let paginaStart: Actie[] | undefined;
export const leesPaginaStart = () => paginaStart;
export function usePaginaStart(start: Actie[] | undefined, aan: boolean) {
  useEffect(() => {
    if (!aan) return;
    paginaStart = start;
    return () => {
      paginaStart = undefined;
    };
  }, [start, aan]);
}
