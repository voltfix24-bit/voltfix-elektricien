/** Zoeken in de antwoorden, zonder de antwoorden zelf: dit deel mag naar de browser. */
export type Kennis = {
  id: string;
  onderwerp: string;
  vragen: string[];
  /** Met prijscodes, nog zonder bedragen. */
  nl: string;
  en: string;
  /** Alleen voor kantoor. De klant ziet dit nooit. */
  daarna: string;
  /** Is dit een pagina van de site, dan krijgt de klant er een link naartoe. */
  bron: string;
  /** Onwaar: een voorstel. Sparky zegt het dan niet. */
  akkoord: boolean;
};

/* ---------- Het juiste antwoord zoeken ---------- */
const plat = (x: string) =>
  x
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\p{L}\d]+/gu, " ")
    .trim();
const VULWOORD = new Set(
  "de het een en of is zijn ben er ik je jij jullie we wij mijn me mij dat dit die deze in op aan van voor bij met te ook dan nu wat kan kun kunnen kunt doen doe wil graag even heb hebben heeft moet mag".split(
    " ",
  ),
);
/** Woorden die een vraag niet anders maken. */
const NEUTRAAL = new Set(
  "altijd eigenlijk ongeveer precies misschien alsjeblieft hoi hallo zo nog wel hoeveel jouw the a an is are do does please about my your".split(
    " ",
  ),
);
const kern = (x: string) =>
  new Set(
    plat(x)
      .split(" ")
      .filter((w) => !VULWOORD.has(w)),
  );
const lijkt = (a: Set<string>, b: Set<string>) => {
  const samen = [...a].filter((w) => b.has(w)).length;
  return samen / (a.size + b.size - samen || 1);
};
const isVast = (k: Pick<Kennis, "id" | "vragen">) => k.id.startsWith("gevaar-") || !k.vragen.length;

/** Precies een voorbeeldvraag, op hoofdletters en leestekens na. */
export function precies<K extends Pick<Kennis, "id" | "vragen"> & { akkoord?: boolean }>(
  lijst: readonly K[],
  vraag: string,
): K | undefined {
  const v = plat(vraag);
  const raak = lijst.filter((k) => !isVast(k) && k.vragen.some((x) => plat(x) === v));
  return raak.find((k) => k.akkoord) ?? raak[0];
}
/** Een voorbeeldvraag, of iets dat er duidelijk op lijkt. Bij twijfel niets. */
export function zoek(lijst: readonly Kennis[], vraag: string): Kennis | undefined {
  const raak = precies(lijst, vraag);
  if (raak) return raak;
  const v = kern(vraag);
  if (v.size < 2) return undefined;
  const [een, twee] = lijst
    .filter((k) => !isVast(k))
    .map((k) => ({ k, n: Math.max(...k.vragen.map((x) => lijkt(v, kern(x)))) }))
    .sort((a, b) => b.n - a.n);
  if (!een || een.n < 0.6 || een.n <= (twee?.n ?? 0)) return undefined;
  // Eén vreemd woord maakt er vaak een andere klus van: "Hager rookmelder" is geen groepenkast.
  const bekend = new Set(een.k.vragen.flatMap((x) => [...kern(x)]));
  return [...v].every((w) => bekend.has(w) || NEUTRAAL.has(w)) ? een.k : undefined;
}
/** Of iets wettelijk moet, zegt Sparky nooit zelf. */
export const vraagtNaarWet = (q: string) =>
  /verplicht|wettelijk|\bde wet\b|\bwetgeving\b|\bmoet (het|dat|dit) van\b|mandatory|compulsory|obligat|\blegal|\billegal|\brequire|building code|bouwbesluit|\bnorm(en)?\b|\bthe law\b|regulation/i.test(
    q,
  );
