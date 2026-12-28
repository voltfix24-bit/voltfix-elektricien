import type { SparkyDienst } from "./contract";

type Antwoord = Awaited<ReturnType<SparkyDienst["verstuur"]>>;
/**
 * Wat een gelukt antwoord van de server betekent:
 * - ontvangen: er is een aanvraagnummer. Alleen dan melden we "Aanvraag ontvangen".
 * - bewaard: kantoor heeft de gegevens en kijkt ze eerst na. Er is nog geen nummer, en dit telt
 *   nergens als geslaagde aanvraag.
 * - onbekend: geen nummer en niet bewaard. Dan weten we het niet zeker en mag de klant het met
 *   dezelfde sleutel opnieuw proberen.
 */
export type Uitslag = { soort: "ontvangen"; id: string } | { soort: "bewaard" | "onbekend" };
export function uitslagVan(r: Extract<Antwoord, { ok: true }>): Uitslag {
  if (r.aanvraagId) return { soort: "ontvangen", id: r.aanvraagId };
  return { soort: r.bewaard === true ? "bewaard" : "onbekend" };
}
