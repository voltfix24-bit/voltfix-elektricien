import { describe, expect, it } from 'vitest';
import { groupBookingMessage, groupBookingSchema, groupChips, groupFaqs, groupMoney, groupOptions, groupPackages, groupPackagesShown, groupShortAnswer, groupTotal } from './groepenkast';
import { ratingLine } from '@/data/reviews';
import { redactLeadText } from './lead-privacy';

const booking = { packageId: 'single', optionIds: ['induction', 'solar'], photoReview: 'photo', postalCode: '1068 TD', houseNumber: '963', street: 'Teststraat', city: 'Amsterdam', planning: { schemaVersion: 1, mode: 'preference', kind: 'flexible', date: null, daypart: null } };
describe('Fuse box packages NL and EN', () => {
  it('uses the agreed package and all-in option prices', () => {
    expect(groupPackages.map(p => p.price)).toEqual([695, 845, 1095]);
    expect(groupOptions.map(o => o.price)).toEqual([149, 129, 120, 39, 49, 169]);
    expect(groupTotal('single', ['induction', 'solar']).total).toBe(973);
    expect(groupTotal('extended', groupOptions.map(o => o.id)).total).toBe(1750);
    expect(groupTotal('single', ['socket', 'socket']).total).toBe(734);
    expect(groupTotal('unknown', ['induction'])).toEqual({ base: null, extras: 149, extraGroups: 0, total: null });
    // Extra groepen: EUR 35 per groep, bovenop pakket en opties.
    expect(groupTotal('single', [], 3).total).toBe(800);
    expect(groupTotal('single', ['socket'], 99).extraGroups).toBe(12);
  });
  it('offers three-phase with 9 circuits plus extra circuits, no longer the 10-12 package', () => {
    expect(groupPackagesShown.map(p => [p.id, p.circuits])).toEqual([['single', '6–8'], ['three', '9']]);
    expect(groupTotal('three', [], 3).total).toBe(950);
    for (const lang of ['nl', 'en'] as const) {
      const text = JSON.stringify([groupFaqs(lang), groupShortAnswer[lang]]);
      expect(text).toContain('€35');
      expect(text).not.toMatch(/1[.,]095|10–12/);
    }
    // Een aanvraag die al onderweg was, blijft geldig.
    expect(groupBookingSchema.safeParse({ ...booking, packageId: 'extended' }).success).toBe(true);
  });
  it('validates address and selections and ignores a client-provided price', () => {
    const parsed = groupBookingSchema.parse({ ...booking, total: 1 });
    expect(groupBookingMessage(parsed, 'nl')).toContain('€973');
    for (const patch of [{ packageId: '' }, { packageId: 'cheap' }, { optionIds: ['fake'] }, { postalCode: 'abcd' }, { houseNumber: '' }, { street: '' }, { photoReview: 'none' },
      { planning: { kind: 'specific_date', date: null, daypart: 'morning' } },
      { planning: { kind: 'specific_date', date: '2020-01-02', daypart: 'morning' } },
      { planning: { kind: 'specific_date', date: '2027-02-30', daypart: 'morning' } },
      { planning: { kind: 'flexible', date: '2027-03-02', daypart: null } },
      { planning: { kind: 'asap', date: null, daypart: 'morning' } }]) {
      expect(groupBookingSchema.safeParse({ ...booking, ...patch }).success).toBe(false);
    }
    expect(groupBookingSchema.parse({ ...booking, optionIds: ['socket', 'socket'] }).optionIds).toEqual(['socket']);
  });
  it.each(['nl', 'en'] as const)('preserves price details but redacts customer address in %s', lang => {
    const original = groupBookingMessage(groupBookingSchema.parse(booking), lang);
    const redacted = redactLeadText(original, { customer_name: 'Test Customer', customer_phone: '+31612345678', customer_email: 'test@example.com', address: '1068 TD 963' });
    expect(original).toContain('963');
    expect(redacted).not.toContain('963');
    expect(redacted).not.toContain('1068 TD');
    expect(redacted).toContain('€973');
    expect(redacted).toContain('6–8');
    expect(redacted).toContain('21%');
    expect(groupFaqs(lang).map(f => f.a).join(' ')).not.toMatch(/€455|€490/);
  });
  it('formats prices for both locales', () => {
    expect(groupMoney(1095, 'nl')).toBe('€1.095');
    expect(groupMoney(1095, 'en')).toBe('€1,095');
  });
  it('renders the live Google rating, never a hardcoded 4,9', () => {
    expect(groupChips.nl[0]).toBe(ratingLine('nl'));
    expect(groupChips.en[0]).toBe(ratingLine('en'));
    expect(groupChips.nl[0]).not.toContain('4,9');
  });
});
