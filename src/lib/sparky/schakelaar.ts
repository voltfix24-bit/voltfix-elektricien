/** Waar Sparky op de website kan staan. */
export const sparkyPlekken = ["home", "groepenkast", "samenstellen", "perilex", "storing"] as const;
export type SparkyPlek = (typeof sparkyPlekken)[number];

/**
 * De schakelaar. Leeg of onbekend is uit, dus dan is de website precies zoals zonder Sparky.
 * "alles" zet elke plek aan, "groepenkast,perilex" alleen die pagina's.
 */
export function leesSchakelaar(waarde: string | undefined): SparkyPlek[] {
  const delen = (waarde ?? "")
    .toLowerCase()
    .split(",")
    .map((x) => x.trim());
  if (delen.length === 1 && delen[0] === "alles") return [...sparkyPlekken];
  return sparkyPlekken.filter((p) => delen.includes(p));
}
