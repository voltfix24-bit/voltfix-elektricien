import { describe, expect, it } from 'vitest'
import { isProvenEvidence } from './ads-outbox'
import { resolveLeadContactTime, validateVerifiedReturningVisit } from './ads-match-candidates'

const BASE_1194 = {
  isTest: false,
  candidateMatched: true,
  candidateDismissed: false,
  leadExistingGclid: null,
  leadFirstContactAt: '2026-11-19T08:04:00Z',
  returnEventName: 'contact_call',
  returnEventSource: 'google-organic',
  returnEventIsBot: false,
  returnEventIsInternal: false,
  returnEventGclid: 'gclid-1194-exact',
  returnEventVisitorHash: 'hash-1194-exact',
  returnEventAt: '2026-11-19T08:04:18Z',
  paidEventGclid: 'gclid-1194-exact',
  paidEventVisitorHash: 'hash-1194-exact',
  paidEventSource: 'google-ads',
  paidEventIsBot: false,
  paidEventIsInternal: false,
  paidEventAt: '2026-11-18T06:05:31Z',
  consentAdUserData: 'granted',
  consentAdStorage: 'granted',
  gclidUsedElsewhere: false,
  nowIso: '2026-11-29T10:30:00Z',
}

describe('verified_returning_visit validatie (#1194 en blokkades)', () => {
  it('accepteert #1194 met exact gelijke gclid, bezoekershash, google-ads bron en granted consent', () => {
    expect(validateVerifiedReturningVisit(BASE_1194)).toEqual({ ok: true })
    expect(isProvenEvidence('verified_returning_visit')).toBe(true)
    expect(isProvenEvidence('manual_guess')).toBe(false)
  })

  it('weigert bij geweigerde of ontbrekende toestemming (#1163/#1176/#1180/#1189/#1205)', () => {
    const denied = validateVerifiedReturningVisit({ ...BASE_1194, consentAdUserData: 'denied' })
    expect(denied.ok).toBe(false)
    const missing = validateVerifiedReturningVisit({ ...BASE_1194, consentAdStorage: null })
    expect(missing.ok).toBe(false)
  })

  it('weigert bij ontbrekend klik-ID of afwijkende bezoekershash', () => {
    expect(validateVerifiedReturningVisit({ ...BASE_1194, returnEventGclid: null }).ok).toBe(false)
    expect(validateVerifiedReturningVisit({ ...BASE_1194, returnEventVisitorHash: 'ander' }).ok).toBe(false)
  })

  it('weigert bij verkeerde leadId/onbekende kandidaat of afgewezen kandidaat', () => {
    expect(validateVerifiedReturningVisit({ ...BASE_1194, candidateMatched: false }).ok).toBe(false)
    expect(validateVerifiedReturningVisit({ ...BASE_1194, candidateDismissed: true }).ok).toBe(false)
  })

  it('weigert bij te groot tijdsverschil (>15 min) of ander eventtype', () => {
    expect(
      validateVerifiedReturningVisit({ ...BASE_1194, leadFirstContactAt: '2026-11-19T08:25:00Z' }).ok,
    ).toBe(false)
    expect(validateVerifiedReturningVisit({ ...BASE_1194, returnEventName: 'quote_sent' }).ok).toBe(false)
  })

  it('weigert bij bestaande afwijkende GCLID op dossier, bot/intern of toekomsttijd', () => {
    expect(validateVerifiedReturningVisit({ ...BASE_1194, leadExistingGclid: 'ander-gclid' }).ok).toBe(false)
    expect(validateVerifiedReturningVisit({ ...BASE_1194, returnEventIsBot: true }).ok).toBe(false)
    expect(validateVerifiedReturningVisit({ ...BASE_1194, paidEventIsInternal: true }).ok).toBe(false)
    expect(
      validateVerifiedReturningVisit({ ...BASE_1194, returnEventAt: '2026-11-29T11:30:00Z' }).ok,
    ).toBe(false)
  })

  it('weigert als klik-ID al gebruikt is, testdossier is, of ouder dan 90 dagen', () => {
    expect(validateVerifiedReturningVisit({ ...BASE_1194, gclidUsedElsewhere: true }).ok).toBe(false)
    expect(validateVerifiedReturningVisit({ ...BASE_1194, isTest: true }).ok).toBe(false)
    expect(
      validateVerifiedReturningVisit({ ...BASE_1194, nowIso: '2027-03-01T00:00:00Z' }).ok,
    ).toBe(false)
  })
})

describe('resolveLeadContactTime per aanvraagbron', () => {
  it('gebruikt last_customer_message_at voor whatsapp_manual (#1171) als customer_first_contact_at ontbreekt', () => {
    expect(
      resolveLeadContactTime({
        source: 'whatsapp_manual',
        customer_first_contact_at: null,
        last_customer_message_at: '2026-11-08T08:08:25Z',
        created_at: '2026-11-08T08:13:14Z',
      }),
    ).toBe('2026-11-08T08:08:25Z')
  })

  it('gebruikt customer_first_contact_at voor phone_manual en created_at voor booking_form (#1201)', () => {
    expect(
      resolveLeadContactTime({
        source: 'phone_manual',
        customer_first_contact_at: '2026-11-28T12:51:00Z',
        last_customer_message_at: '2026-11-28T12:50:00Z',
        created_at: '2026-11-28T12:54:29Z',
      }),
    ).toBe('2026-11-28T12:51:00Z')
    expect(
      resolveLeadContactTime({
        source: 'booking_form',
        customer_first_contact_at: '2026-11-23T18:36:30Z',
        last_customer_message_at: null,
        created_at: '2026-11-23T18:35:40Z',
      }),
    ).toBe('2026-11-23T18:35:40Z')
  })
})