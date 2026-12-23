const GEBIED: [number, number, string][] = [
  [1000, 1109, "Amsterdam"],
  [1110, 1113, "Diemen"],
  [1180, 1189, "Amstelveen"],
  [1380, 1384, "Weesp"],
  [1500, 1509, "Zaandam"],
];
export const schoonPostcode = (p: string) => p.toUpperCase().replace(/\s/g, "");
export const isPostcode = (p: string) => /^[1-9]\d{3}[A-Z]{2}$/.test(schoonPostcode(p));
/** Plaats binnen het vaste gebied, of null. */
export function plaatsInGebied(postcode: string): string | null {
  const n = parseInt(schoonPostcode(postcode), 10);
  return GEBIED.find(([van, tot]) => n >= van && n <= tot)?.[2] ?? null;
}
