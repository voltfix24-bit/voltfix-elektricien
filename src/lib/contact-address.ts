/**
 * Adres in het contactformulier. De opzoeking levert alleen straat en plaats;
 * postcode en huisnummer blijven altijd zoals de klant ze typte. Een resultaat
 * telt alleen zolang het bij de huidige invoer hoort, zodat nooit het adres van
 * een vorige poging meegaat.
 */
export type FoundAddress = { key: string; street: string; city: string };

const compact = (postcode?: string) => (postcode ?? "").replace(/\s+/g, "").toUpperCase();

/** Volledige postcode: vier cijfers en twee letters. */
export const fullPostcode = /^[1-9][0-9]{3}\s?[A-Za-z]{2}$/;
/** Huisnummer met een gewone toevoeging: 12B, 12-3, 12 hs, 12 II, 12A-2. */
export const houseNumberPattern =
  /^[1-9]\d{0,4}(?:(?:\s?[a-z]|\s?[-/]\s?[a-z0-9]|\s[a-z0-9])[a-z0-9]{0,5}){0,2}$/i;

/** Herkenning van het adres dat nu is ingevuld; `null` zolang het niet compleet is. */
export function contactAddressKey(postcode?: string, houseNumber?: string): string | null {
  const pc = compact(postcode);
  const number = (houseNumber ?? "").trim();
  if (!/^[0-9]{4}[A-Z]{2}$/.test(pc) || !/^[0-9]+/.test(number)) return null;
  return `${pc}|${number.toUpperCase()}`;
}

/** Adresregel voor de aanvraag en het WhatsApp-bericht. */
export function contactAddressLine(
  found: FoundAddress | null,
  postcode?: string,
  houseNumber?: string,
): string {
  const key = contactAddressKey(postcode, houseNumber);
  if (found && key && found.key === key) {
    const pc = compact(postcode);
    return `${found.street} ${(houseNumber ?? "").trim()}, ${pc.slice(0, 4)} ${pc.slice(4)} ${found.city}`;
  }
  return [postcode, houseNumber]
    .map((value) => (value ?? "").trim())
    .filter(Boolean)
    .join(" ");
}

/**
 * Hoort dit antwoord van de adresdienst bij de vraag? De toevoeging telt niet mee:
 * die blijft zoals de klant hem typte en verandert straat en plaats niet.
 */
export function isAddressAnswer(
  doc: { postcode?: string; huisnummer?: number | string } | undefined,
  postcode: string,
  houseNumber: string,
): boolean {
  return (
    compact(doc?.postcode) === compact(postcode) &&
    Number(doc?.huisnummer) === parseInt(houseNumber, 10)
  );
}
