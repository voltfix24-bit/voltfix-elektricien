import type { Prijs, Uitkomst } from "./contract";
import { DIENSTEN } from "./diensten";
import type { Gesprek } from "./gesprek";

/** De prijs met wat de klant er zelf bij koos. De website en de server rekenen hiermee hetzelfde. */
export function prijsMetExtras(g: Pick<Gesprek, "dienst" | "extras">, u: Uitkomst): Prijs | null {
  if (!u.prijs || !g.dienst) return u.prijs;
  const erbij = (DIENSTEN[g.dienst].extras?.opties ?? []).filter(
    (x) => x.prijs && g.extras.includes(x.code),
  );
  const regels = [
    ...u.prijs.regels,
    ...erbij.map((x) => ({ sleutel: `extra:${x.code}`, aantal: 1, centen: x.prijs! * 100 })),
  ];
  return { ...u.prijs, regels, totaalCenten: regels.reduce((s, r) => s + r.centen * r.aantal, 0) };
}
