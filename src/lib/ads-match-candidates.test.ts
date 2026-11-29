import { describe, expect, it } from 'vitest'
import { isProvenEvidence } from './ads-outbox'
import { validateVerifiedReturningVisit } from './ads-match-candidates'

const BASE_1194 = {
  isTest: false,
  returnEventGclid: 'gclid-1194-exact',
  returnEventVisitorHash: 'hash-1194-exact',
  returnEventAt: '2026-11-19T08:04:18Z',
  paidEventGclid: 'gclid-1194-exact',
  paidEventVisitorHash: 'hash-1194-exact',
  paidEventSource: 'google-ads',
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

  it('weigert als klik-ID al gebruikt is, testdossier is, of ouder dan 90 dagen', () => {
    expect(validateVerifiedReturningVisit({ ...BASE_1194, gclidUsedElsewhere: true }).ok).toBe(false)
    expect(validateVerifiedReturningVisit({ ...BASE_1194, isTest: true }).ok).toBe(false)
    expect(
      validateVerifiedReturningVisit({ ...BASE_1194, nowIso: '2027-03-01T00:00:00Z' }).ok,
    ).toBe(false)
  })
})