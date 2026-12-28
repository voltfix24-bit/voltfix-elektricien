import type { Dienst } from "./contract";
import type { Actie } from "./gesprek";

/** Welke eerste vraag past bij de pagina of advertentie waar iemand vandaan komt. */
const PAGINA: [RegExp, Dienst][] = [
  [/spoed|stroomstoring|power-outage/, "storing"],
  [/groepenkast|meterkast|fuse-box|3-fase|3-phase/, "groepenkast"],
  [/perilex|inductie|induction/, "perilex"],
  [/laadpaal|ev-charger/, "laadpaal"],
];
export function startVan(pad: string): Actie[] | undefined {
  const dienst = PAGINA.find(([r]) => r.test(pad.toLowerCase()))?.[1];
  return dienst && [{ type: "dienst", dienst }];
}
