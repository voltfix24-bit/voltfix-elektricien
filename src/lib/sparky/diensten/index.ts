import type { Antwoorden, Dienst, DienstDefinitie, Vraag } from "../contract";
import { groepenkast } from "./groepenkast";
import { keuken, laadpaal, renovatie, stopcontactVerlichting } from "./overig";
import { perilex } from "./perilex";
import { storing } from "./storing";

export const DIENSTEN: Record<Dienst, DienstDefinitie> = {
  storing,
  groepenkast,
  perilex,
  laadpaal,
  keuken,
  renovatie,
  stopcontact_verlichting: stopcontactVerlichting,
};

/** Komen we eerst kijken? Dan gaat het gekozen moment over de schouw. */
export const isSchouw = (g: { dienst: Dienst | null; antwoorden: Antwoorden }): boolean =>
  g.dienst !== null && DIENSTEN[g.dienst].uitkomst(g.antwoorden, new Date()).route === "schouw";

/** De enige plek die bepaalt welke vraag nu komt. */
export function volgendeVraag(
  def: DienstDefinitie,
  antwoorden: Antwoorden,
  klaar: readonly string[],
): Vraag | null {
  return (
    def.vragen.find((v) => (v.tonenAls?.(antwoorden) ?? true) && !klaar.includes(v.code)) ?? null
  );
}
