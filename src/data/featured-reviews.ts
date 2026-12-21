// Reviews op de homepage: een selectie uit de echte Google-reviews in reviews.ts.
// Hier staan alleen verwijzingen. Tekst, naam (achternaam afgekort) en datum komen
// altijd uit de bron, zodat de homepage niets anders kan tonen dan de klant schreef.

import type { Locale } from "@/lib/i18n";
import { localizedReviews } from "./reviews";

/** Naam + datum van het bronrecord; samen uniek. */
export const featuredReviewKeys = [
  "Thomas S.|2026-08-28",
  "Berend de M.|2026-08-28",
  "Paddy N.|2026-08-21",
  "Wim|2026-08-21",
  "Octavio C.|2026-08-21",
  "Katja H.|2026-08-21",
  "Sander van der H.|2026-08-21",
  "Otto S.|2026-07-24",
  "Werner H.|2026-07-03",
  "Laura P.|2024-07-26",
  "Andrea G.|2024-06-10",
  "Matt R.|2024-03-07",
] as const;

/** Uitgelichte reviews: eerst de taal van de pagina, daarna de nieuwste. */
export function featuredReviews(locale: Locale) {
  const keys = new Set<string>(featuredReviewKeys);
  return localizedReviews(locale).filter((review) => keys.has(`${review.name}|${review.date}`));
}
