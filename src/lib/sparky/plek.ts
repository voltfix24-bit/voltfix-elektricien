import type { SparkyPlek } from "./schakelaar";

/**
 * Op welke pagina's elke plek staat, in het Nederlands en het Engels. Dit is de enige lijst: komt er
 * een SparkyBlok of SparkyBoven op een route bij, dan hoort die hier ook. plek.test.ts controleert dat.
 */
export const PLEK_PADEN: Record<SparkyPlek, readonly string[]> = {
  home: ["/", "/en-gb"],
  groepenkast: ["/groepenkast-amsterdam", "/en-gb/groepenkast-amsterdam"],
  samenstellen: ["/groepenkast-samenstellen", "/en-gb/how-to-assemble-a-fuse-box"],
  perilex: ["/perilex-amsterdam", "/en-gb/perilex-amsterdam"],
  storing: ["/stroomstoring-amsterdam", "/en-gb/stroomstoring-amsterdam"],
};
const PLEK_VAN = new Map(
  (Object.keys(PLEK_PADEN) as SparkyPlek[]).flatMap((plek) =>
    PLEK_PADEN[plek].map((pad) => [pad, plek] as const),
  ),
);

/** De plek die bij een pagina hoort, of niets als Sparky daar niet staat. */
export const plekVanPad = (pad: string): SparkyPlek | null =>
  PLEK_VAN.get(pad.replace(/\/+$/, "") || "/") ?? null;

/** Hoort de knop onderaan een telefoon op deze pagina? Alleen als Sparky op die pagina aanstaat. */
export function knopOpPad(pad: string, aan: readonly SparkyPlek[]): boolean {
  const plek = plekVanPad(pad);
  return plek !== null && aan.includes(plek);
}
