import { prices } from "@/lib/pricing";
import type { Taal } from "./contract";
import { bedrag } from "./tarief";

/** De merken voor een nieuwe groepenkast. Andere merken bieden we niet aan. */
export const MERKEN = [
  { code: "abb_aeg", naam: "ABB / AEG", meer: 0 },
  { code: "eaton", naam: "Eaton", meer: prices.groepenkastMerkEaton },
  { code: "hager", naam: "Hager", meer: prices.groepenkastMerkHager },
] as const;
export type Merk = (typeof MERKEN)[number]["code"];

export const merkVan = (code: Merk | undefined) => MERKEN.find((m) => m.code === code) ?? MERKEN[0];
/** "Eaton, € 75 extra". Het gewone merk heeft geen meerprijs. */
export function leesMerk(code: Merk | undefined, taal: Taal): string {
  const { naam, meer } = merkVan(code);
  return meer ? `${naam}, ${bedrag(meer * 100, taal)} extra` : naam;
}
