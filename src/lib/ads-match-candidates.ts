export type CandidateEvidenceType =
  | 'exact_gclid'
  | 'same_visitor_event'
  | 'ads_cta_le_2m'
  | 'ads_form_success_le_15s'
  | 'ads_landing_before_le_15m'
  | 'ads_landing_after_inbound'
  | 'counter_evidence_organic_referral'
  | 'date_only'

export type CandidateConfidence = 'hoog' | 'middel' | 'laag' | 'onwaarschijnlijk'
export type CandidateReviewStatus = 'unreviewed' | 'reviewed' | 'confirmed_contact' | 'dismissed'
export type CandidateConsentStatus = 'granted' | 'denied' | 'unknown'

export const CANDIDATE_EVIDENCE_LABEL: Record<CandidateEvidenceType, string> = {
  exact_gclid: 'Exact klik-ID',
  same_visitor_event: 'Zelfde bezoeker (terugkeer)',
  ads_cta_le_2m: 'Ads bel/WhatsApp ≤ 2 min',
  ads_form_success_le_15s: 'Ads formulier ≤ 15 sec',
  ads_landing_before_le_15m: 'Ads-landing vóór contact ≤ 15 min',
  ads_landing_after_inbound: 'Ads-signaal ná contact',
  counter_evidence_organic_referral: 'Tegenbewijs (organisch/referral)',
  date_only: 'Alleen zelfde dag',
}

export const CONFIDENCE_LABEL: Record<CandidateConfidence, string> = {
  hoog: 'Hoog',
  middel: 'Middel',
  laag: 'Laag',
  onwaarschijnlijk: 'Onwaarschijnlijk',
}

export const REVIEW_STATUS_LABEL: Record<CandidateReviewStatus, string> = {
  unreviewed: 'Onbeoordeeld',
  reviewed: 'Bekeken',
  confirmed_contact: 'Echt contact',
  dismissed: 'Afgewezen',
}

export const CONSENT_LABEL: Record<CandidateConsentStatus, string> = {
  granted: 'Toegestaan',
  denied: 'Geweigerd',
  unknown: 'Onbekend',
}

export type ReturningVisitCheckInput = {
  isTest: boolean
  returnEventGclid: string | null
  returnEventVisitorHash: string | null
  returnEventAt: string
  paidEventGclid: string | null
  paidEventVisitorHash: string | null
  paidEventSource: string | null
  paidEventAt: string
  consentAdUserData: string | null
  consentAdStorage: string | null
  gclidUsedElsewhere: boolean
  nowIso?: string
}

export type ReturningVisitCheckResult =
  | { ok: true }
  | { ok: false; reason: string }

/**
 * Strikte server-side validatie voor `verified_returning_visit`:
 * - geen testdossier
 * - exact gelijke gclid én bezoekershash op zowel het eerdere google-ads event als het terugkeerevent
 * - gezaghebbende toestemming (ad_user_data + ad_storage) is 'granted'
 * - betaalde klik ligt vóór het terugkeerevent en binnen het 90-dagenvenster
 * - klik-ID is nergens anders gebruikt
 */
export function validateVerifiedReturningVisit(input: ReturningVisitCheckInput): ReturningVisitCheckResult {
  if (input.isTest) return { ok: false, reason: 'Testdossier mag niet worden gekoppeld.' }
  if (!input.returnEventGclid || !input.paidEventGclid) {
    return { ok: false, reason: 'Klik-ID ontbreekt op een van de gebeurtenissen.' }
  }
  if (input.returnEventGclid !== input.paidEventGclid) {
    return { ok: false, reason: 'Klik-ID op terugkeer komt niet overeen met de eerdere Ads-klik.' }
  }
  if (!input.returnEventVisitorHash || !input.paidEventVisitorHash) {
    return { ok: false, reason: 'Bezoekershash ontbreekt op een van de gebeurtenissen.' }
  }
  if (input.returnEventVisitorHash !== input.paidEventVisitorHash) {
    return { ok: false, reason: 'Bezoekershash komt niet overeen tussen beide bezoeken.' }
  }
  if (input.paidEventSource !== 'google-ads') {
    return { ok: false, reason: 'Eerdere gebeurtenis is geen Google Ads-bezoek.' }
  }
  if (input.consentAdUserData !== 'granted' || input.consentAdStorage !== 'granted') {
    return { ok: false, reason: 'Gezaghebbende advertentietoestemming is niet verleend.' }
  }
  if (input.gclidUsedElsewhere) {
    return { ok: false, reason: 'Dit klik-ID is al gekoppeld aan een ander dossier of een andere terugmelding.' }
  }
  const paidMs = Date.parse(input.paidEventAt)
  const retMs = Date.parse(input.returnEventAt)
  const nowMs = Date.parse(input.nowIso ?? new Date().toISOString())
  if (!Number.isFinite(paidMs) || !Number.isFinite(retMs) || paidMs >= retMs) {
    return { ok: false, reason: 'Eerdere Ads-klik moet vóór het terugkeercontact liggen.' }
  }
  const ninetyDaysMs = 90 * 86_400_000
  if (nowMs - paidMs > ninetyDaysMs || retMs - paidMs > ninetyDaysMs) {
    return { ok: false, reason: 'Klik valt buiten het maximale venster van 90 dagen.' }
  }
  return { ok: true }
}