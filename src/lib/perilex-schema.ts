import { business } from '@/lib/business';
import { perilexCatalog } from '@/lib/booking/pricing-catalog';
import { perilexAmountIncVatEur } from '@/lib/perilex-content';
import type { GroupLocale } from '@/lib/groepenkast';

/**
 * Structured data voor de Perilexpagina's. Bedragen komen uit de catalogus
 * (netto) en staan hier INCL. btw — gelijk aan de zichtbare consumentenprijs
 * op de pagina, expliciet met `valueAddedTaxIncluded: true`.
 *
 * Alleen werk met een echt bedrag krijgt een Offer. Offertewerk staat er
 * bewust niet in: een €0-aanbod zou een prijs suggereren die er niet is.
 */
export function perilexServiceOffers(lang: GroupLocale, path: string) {
  const en = lang === 'en';
  const url = `${business.url}${path}`;
  const offer = (
    id: keyof typeof perilexCatalog.rules,
    name: string,
    description: string,
  ) => ({
    '@type': 'Offer',
    name,
    description,
    url,
    priceSpecification: {
      '@type': 'PriceSpecification',
      price: perilexAmountIncVatEur(id),
      priceCurrency: perilexCatalog.currency,
      valueAddedTaxIncluded: true,
    },
  });

  return {
    offers: [
      offer(
        'existing_connection_standard',
        en ? 'Connect the Perilex plug to your appliance' : 'Perilex-stekker op je apparaat aansluiten',
        en
          ? 'Fixed connection rate with an existing, suitable Perilex socket and a working, suitable cooking circuit. Travel costs, connecting and testing included; Perilex plug and connection cable not included.'
          : 'Vast aansluittarief bij een bestaande, geschikte Perilex-wandcontactdoos en werkende, geschikte kookgroep. Voorrijkosten, aansluiten en testen inbegrepen; Perilex-stekker en aansluitkabel niet inbegrepen.',
      ),
      offer(
        'existing_connection_priority_24h',
        en ? 'Same connection with priority within 24 hours' : 'Dezelfde aansluiting met voorrang binnen 24 uur',
        en
          ? 'Total fixed connection rate for the same job with priority within 24 hours, only with confirmed availability and never guaranteed. Not a surcharge. Travel costs included; Perilex plug and connection cable not included.'
          : 'Totaal vast aansluittarief voor dezelfde klus met voorrang binnen 24 uur, alleen bij bevestigde beschikbaarheid en nooit gegarandeerd. Geen toeslag. Voorrijkosten inbegrepen; Perilex-stekker en aansluitkabel niet inbegrepen.',
      ),
      offer(
        'site_survey',
        en ? 'Site visit and advice' : 'Schouw en advies op locatie',
        en
          ? 'Fully deducted from the final invoice, only when VoltFix carries out the quoted work.'
          : 'Volledig verrekend op de eindfactuur, alleen wanneer VoltFix de geoffreerde werkzaamheden uitvoert.',
      ),
    ],
  };
}
