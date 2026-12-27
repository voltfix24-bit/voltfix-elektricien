import { describe, expect, it } from 'vitest';
import { perilexCtas, perilexAmount, perilexAmountEur, perilexConnectionTerms, perilexConsumerAmount, perilexFaqs, resolvedCtaPriceStatus } from './perilex-content';
import { perilexServiceOffers } from './perilex-schema';
import { perilexCatalog } from './booking/pricing-catalog';

describe('perilex CTA-matrix', () => {
  it('iedere CTA belooft precies de prijsstatus die de beslisfunctie geeft', () => {
    for (const cta of perilexCtas) {
      expect(resolvedCtaPriceStatus(cta.id), cta.id).toBe(cta.priceStatus);
    }
  });

  it('alleen de expliciete schouwknop draagt een vast bedrag', () => {
    const withRule = perilexCtas.filter(cta => cta.priceRuleId !== null);
    expect(withRule.map(cta => cta.id)).toEqual(['rate_survey']);
    expect(withRule[0].priceRuleId).toBe('site_survey');
  });

  it('geen enkele CTA verklaart zelf dat de aansluiting geschikt is', () => {
    for (const cta of perilexCtas) {
      expect(cta.answers.preparation, cta.id).toBeUndefined();
    }
  });

  it('voorrang opent connect_existing met priority_24h en nog geen bedrag', () => {
    const cta = perilexCtas.find(c => c.id === 'rate_priority')!;
    expect(cta.answers).toEqual({ intent: 'connect_existing', urgency: 'priority_24h' });
    expect(cta.priceStatus).toBe('pending');
  });
});

describe('perilexbedragen', () => {
  it('komen uit de catalogus en tonen excl. btw', () => {
    expect(perilexAmount('existing_connection_standard', 'nl')).toBe('€103,31 excl. btw');
    expect(perilexAmount('existing_connection_priority_24h', 'nl')).toBe('€103,31 excl. btw');
    expect(perilexAmount('site_survey', 'en')).toBe('€74.38 excl. VAT');
    expect(perilexAmountEur('existing_connection_standard') * 100).toBeCloseTo(
      perilexCatalog.rules.existing_connection_standard.amountExVatCents,
    );
  });

  it('legt inbegrepen en uitgesloten onderdelen in beide talen vast', () => {
    expect(perilexConnectionTerms.nl).toContain('Inclusief voorrijkosten');
    expect(perilexConnectionTerms.nl).toContain('Exclusief Perilex-stekker en aansluitkabel');
    expect(perilexConnectionTerms.en).toContain('Travel costs included');
    expect(perilexConnectionTerms.en).toContain('plug and connection cable not included');
    expect(perilexFaqs('nl')[0]?.a).toContain('Voorrijkosten zijn inbegrepen');
    expect(perilexFaqs('en')[0]?.a).toContain('Travel costs are included');
  });
});

describe('perilex consumentenweergave (incl. btw)', () => {
  it('toont de standaardklus als €125 incl. btw / €125 incl. VAT', () => {
    expect(perilexConsumerAmount('existing_connection_standard', 'nl')).toBe('€125 incl. btw');
    expect(perilexConsumerAmount('existing_connection_standard', 'en')).toBe('€125 incl. VAT');
  });

  it('toont voorrang voor dezelfde €125 en de schouw als €90 incl. btw', () => {
    expect(perilexConsumerAmount('existing_connection_priority_24h', 'nl')).toBe('€125 incl. btw');
    expect(perilexConsumerAmount('site_survey', 'nl')).toBe('€90 incl. btw');
    expect(perilexConsumerAmount('site_survey', 'en')).toBe('€90 incl. VAT');
  });

  it('laat de nettobedragen in de catalogus ongewijzigd', () => {
    expect(perilexCatalog.rules.existing_connection_standard.amountExVatCents).toBe(10331);
    expect(perilexCatalog.rules.existing_connection_priority_24h.amountExVatCents).toBe(10331);
    expect(perilexCatalog.rules.site_survey.amountExVatCents).toBe(7438);
  });

  it('machineleesbare prijs is gelijk aan de zichtbare prijs incl. btw', () => {
    const offers = perilexServiceOffers('nl', '/perilex-amsterdam').offers.map(offer => offer.priceSpecification);
    expect(offers.map(spec => spec.price)).toEqual([125, 125, 90]);
    expect(offers.every(spec => spec.valueAddedTaxIncluded === true)).toBe(true);
  });

  it('eerste FAQ noemt de consumentenprijs met het nettobedrag erbij, in beide talen', () => {
    expect(perilexFaqs('nl')[0]?.a).toContain('€125 incl. btw (€103,31 excl. btw)');
    expect(perilexFaqs('en')[0]?.a).toContain('€125 incl. VAT (€103.31 excl. VAT)');
  });
});
