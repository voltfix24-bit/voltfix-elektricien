import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware'
import {
  validateVerifiedReturningVisit,
  type CandidateConfidence,
  type CandidateConsentStatus,
  type CandidateEvidenceType,
  type CandidateReviewStatus,
} from '@/lib/ads-match-candidates'

async function assertAdmin(context: { supabase: any; userId: string }) {
  const { data, error } = await context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'admin' })
  if (error) throw new Error('Rechten controleren mislukt.')
  if (!data) throw new Error('Geen beheerdersrechten.')
}

const listCandidatesInput = z.object({
  includeUnlikely: z.boolean().default(false),
  confidence: z.enum(['all', 'hoog', 'middel', 'laag', 'onwaarschijnlijk']).default('all'),
  reviewStatus: z.enum(['all', 'unreviewed', 'reviewed', 'confirmed_contact', 'dismissed']).default('all'),
  search: z.string().trim().max(30).default(''),
})

export type AdsMatchCandidateRow = {
  id: string
  leadId: string
  refNumber: number
  leadSource: string
  leadStatus: string
  leadEvidence: string | null
  outboxStatus: string | null
  alreadySubmitted: boolean
  anchorEventId: string | null
  firstContactAt: string
  signalAt: string
  deltaMinutes: number
  signalType: string
  pagePath: string | null
  evidenceType: CandidateEvidenceType
  confidence: CandidateConfidence
  counterEvidence: string | null
  hasClickId: boolean
  consentStatus: CandidateConsentStatus
  note: string | null
  reviewStatus: CandidateReviewStatus
  reviewedAt: string | null
  reviewNote: string | null
  canLinkReturningVisit: boolean
}

export const listAdsMatchCandidates = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: z.input<typeof listCandidatesInput>) => listCandidatesInput.parse(d))
  .handler(async ({ context, data }) => {
    await assertAdmin(context)
    const sb = context.supabase
    const { data: rows, error } = await sb
      .from('ads_lead_match_candidates')
      .select(
        'id, lead_id, anchor_event_id, first_contact_at, signal_at, delta_minutes, signal_type, page_path, evidence_type, confidence, counter_evidence, has_click_id, consent_status, note, review_status, reviewed_at, review_note',
      )
      .order('first_contact_at', { ascending: false })
      .limit(500)
    if (error) throw new Error('Kandidaten laden mislukt.')

    const leadIds = [...new Set((rows ?? []).map((r: any) => r.lead_id as string))]
    const leadMap = new Map<string, { ref_number: number; source: string; status: string; gclid: string | null; ad_click_evidence: string | null }>()
    const outboxMap = new Map<string, { summary: string; submitted: boolean }>()

    if (leadIds.length > 0) {
      const { data: leads } = await sb
        .from('leads')
        .select('id, ref_number, source, status, gclid, ad_click_evidence')
        .in('id', leadIds)
      for (const l of leads ?? []) leadMap.set(l.id, l)

      const { data: outbox } = await sb
        .from('ads_conversion_outbox')
        .select('lead_id, phase, status')
        .in('lead_id', leadIds)
      const grouped = new Map<string, string[]>()
      for (const o of outbox ?? []) {
        const arr = grouped.get(o.lead_id) ?? []
        arr.push(`${o.phase}:${o.status}`)
        grouped.set(o.lead_id, arr)
      }
      for (const [lid, items] of grouped) {
        outboxMap.set(lid, {
          summary: [...new Set(items)].sort().join(', '),
          submitted: items.some((s) => s.endsWith(':submitted') || s.endsWith(':processed')),
        })
      }
    }

    const all: AdsMatchCandidateRow[] = (rows ?? []).map((r: any) => {
      const lead = leadMap.get(r.lead_id)
      const ob = outboxMap.get(r.lead_id)
      const alreadySubmitted = Boolean(ob?.submitted)
      const canLinkReturningVisit =
        r.evidence_type === 'same_visitor_event' &&
        r.consent_status === 'granted' &&
        Boolean(r.has_click_id) &&
        Boolean(r.anchor_event_id) &&
        !alreadySubmitted &&
        !lead?.gclid
      return {
        id: r.id,
        leadId: r.lead_id,
        refNumber: lead?.ref_number ?? 0,
        leadSource: lead?.source ?? 'onbekend',
        leadStatus: lead?.status ?? 'onbekend',
        leadEvidence: lead?.ad_click_evidence ?? null,
        outboxStatus: ob?.summary ?? null,
        alreadySubmitted,
        anchorEventId: r.anchor_event_id,
        firstContactAt: r.first_contact_at,
        signalAt: r.signal_at,
        deltaMinutes: Number(r.delta_minutes),
        signalType: r.signal_type,
        pagePath: r.page_path,
        evidenceType: r.evidence_type,
        confidence: r.confidence,
        counterEvidence: r.counter_evidence,
        hasClickId: Boolean(r.has_click_id),
        consentStatus: r.consent_status,
        note: r.note,
        reviewStatus: r.review_status,
        reviewedAt: r.reviewed_at,
        reviewNote: r.review_note,
        canLinkReturningVisit,
      }
    })

    const counts = {
      total: all.length,
      distinctLeads: new Set(all.map((r) => r.leadId)).size,
      hoog: all.filter((r) => r.confidence === 'hoog').length,
      middel: all.filter((r) => r.confidence === 'middel').length,
      laag: all.filter((r) => r.confidence === 'laag').length,
      onwaarschijnlijk: all.filter((r) => r.confidence === 'onwaarschijnlijk').length,
      submittedLeads: new Set(all.filter((r) => r.alreadySubmitted).map((r) => r.leadId)).size,
    }

    const q = data.search.trim().replace(/^#/, '').toLowerCase()
    const filtered = all.filter((r) => {
      if (!data.includeUnlikely && r.confidence === 'onwaarschijnlijk') return false
      if (data.confidence !== 'all' && r.confidence !== data.confidence) return false
      if (data.reviewStatus !== 'all' && r.reviewStatus !== data.reviewStatus) return false
      if (q && !String(r.refNumber).includes(q) && !(r.pagePath ?? '').toLowerCase().includes(q)) return false
      return true
    })

    return { rows: filtered, counts }
  })

const reviewInput = z.object({
  candidateId: z.string().uuid(),
  reviewStatus: z.enum(['reviewed', 'confirmed_contact', 'dismissed']),
  reviewNote: z.string().trim().max(300).optional(),
})

export const reviewAdsMatchCandidate = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: z.input<typeof reviewInput>) => reviewInput.parse(d))
  .handler(async ({ context, data }) => {
    await assertAdmin(context)
    const { error } = await context.supabase
      .from('ads_lead_match_candidates')
      .update({
        review_status: data.reviewStatus,
        reviewed_by: context.userId,
        reviewed_at: new Date().toISOString(),
        review_note: data.reviewNote ?? null,
      })
      .eq('id', data.candidateId)
    if (error) throw new Error('Beoordeling opslaan mislukt.')
    return { ok: true }
  })

const linkReturningInput = z.object({
  leadId: z.string().uuid(),
  anchorEventId: z.string().uuid(),
})

/**
 * Eenmalige, idempotente, streng geverifieerde koppeling voor een terugkerend
 * Ads-bezoek (zoals dossier #1194). Vereist ingelogde admin.
 */
export const linkVerifiedReturningVisit = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: z.input<typeof linkReturningInput>) => linkReturningInput.parse(d))
  .handler(async ({ context, data }) => {
    await assertAdmin(context)
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server')

    // 1) Kandidaat moet exact en uniek gekoppeld zijn aan dit dossier + anker.
    const { data: candidates, error: candErr } = await supabaseAdmin
      .from('ads_lead_match_candidates')
      .select('id, evidence_type, confidence, review_status')
      .eq('lead_id', data.leadId)
      .eq('anchor_event_id', data.anchorEventId)
      .eq('evidence_type', 'same_visitor_event')
      .eq('confidence', 'hoog')
      .limit(2)
    if (candErr) throw new Error('Kandidaatcontrole mislukt.')
    const candidate = candidates?.length === 1 ? candidates[0] : null

    const { data: lead, error: leadErr } = await supabaseAdmin
      .from('leads')
      .select('id, ref_number, is_test, gclid, ad_click_evidence, customer_first_contact_at, first_contact_at, created_at')
      .eq('id', data.leadId)
      .single()
    if (leadErr || !lead) throw new Error('Dossier niet gevonden.')

    const { data: retEv, error: evErr } = await supabaseAdmin
      .from('conversion_events')
      .select('id, created_at, event_name, gclid, consent_visitor_hash, source, is_bot, is_internal')
      .eq('id', data.anchorEventId)
      .single()
    if (evErr || !retEv) throw new Error('Ankergebeurtenis niet gevonden.')

    // Idempotente herhaal-link alleen bij exact dezelfde gclid; ander klik-ID wordt hieronder geweigerd.
    if (lead.gclid && retEv.gclid && lead.gclid === retEv.gclid && lead.ad_click_evidence === 'verified_returning_visit') {
      return { ok: true, alreadyLinked: true, queued: [] }
    }

    const { data: paidEvents, error: paidErr } = await supabaseAdmin
      .from('conversion_events')
      .select('id, created_at, gclid, consent_visitor_hash, source, is_bot, is_internal')
      .eq('gclid', retEv.gclid ?? '')
      .eq('source', 'google-ads')
      .eq('is_bot', false)
      .eq('is_internal', false)
      .lt('created_at', retEv.created_at)
      .order('created_at', { ascending: true })
      .limit(1)
    if (paidErr) throw new Error('Eerdere Ads-gebeurtenis controleren mislukt.')
    const paidEv = paidEvents?.[0] ?? null

    const { data: consentRow, error: consentErr } = retEv.consent_visitor_hash
      ? await supabaseAdmin
          .from('ad_consent_subjects_v2')
          .select('ad_user_data, ad_storage')
          .eq('visitor_hash', retEv.consent_visitor_hash)
          .maybeSingle()
      : { data: null, error: null }
    if (consentErr) throw new Error('Toestemmingscontrole mislukt.')

    const [otherLeadsRes, otherOutboxRes] = await Promise.all([
      supabaseAdmin
        .from('leads')
        .select('id', { count: 'exact', head: true })
        .eq('gclid', retEv.gclid ?? '')
        .neq('id', data.leadId),
      supabaseAdmin
        .from('ads_conversion_outbox')
        .select('id', { count: 'exact', head: true })
        .eq('gclid', retEv.gclid ?? '')
        .neq('lead_id', data.leadId),
    ])
    if (otherLeadsRes.error || otherOutboxRes.error) {
      throw new Error('Uniciteitscontrole van klik-ID mislukt.')
    }

    const check = validateVerifiedReturningVisit({
      isTest: Boolean(lead.is_test),
      candidateMatched: Boolean(candidate),
      candidateDismissed: candidate?.review_status === 'dismissed',
      leadExistingGclid: lead.gclid,
      leadFirstContactAt: lead.customer_first_contact_at ?? lead.first_contact_at ?? lead.created_at,
      returnEventName: retEv.event_name,
      returnEventSource: retEv.source,
      returnEventIsBot: Boolean(retEv.is_bot),
      returnEventIsInternal: Boolean(retEv.is_internal),
      returnEventGclid: retEv.gclid,
      returnEventVisitorHash: retEv.consent_visitor_hash,
      returnEventAt: retEv.created_at,
      paidEventGclid: paidEv?.gclid ?? null,
      paidEventVisitorHash: paidEv?.consent_visitor_hash ?? null,
      paidEventSource: paidEv?.source ?? null,
      paidEventIsBot: Boolean(paidEv?.is_bot),
      paidEventIsInternal: Boolean(paidEv?.is_internal),
      paidEventAt: paidEv?.created_at ?? '',
      consentAdUserData: consentRow?.ad_user_data ?? null,
      consentAdStorage: consentRow?.ad_storage ?? null,
      gclidUsedElsewhere: (otherLeadsRes.count ?? 0) > 0 || (otherOutboxRes.count ?? 0) > 0,
    })
    if (!check.ok) throw new Error(check.reason)

    const detail = 'Geverifieerd terugkerend Ads-bezoek (gelijke gclid en bezoekershash met eerdere google-ads klik)'
    const { error: updErr } = await supabaseAdmin
      .from('leads')
      .update({
        gclid: retEv.gclid,
        ad_click_evidence: 'verified_returning_visit',
        ad_click_evidence_detail: detail,
        ad_click_linked_at: new Date().toISOString(),
        ad_click_linked_by: context.userId,
        ad_consent_ad_user_data: 'granted',
        consent_visitor_hash: retEv.consent_visitor_hash,
      } as never)
      .eq('id', data.leadId)
    if (updErr) throw new Error('Dossier bijwerken mislukt.')

    await supabaseAdmin.from('lead_audit_logs').insert({
      lead_id: data.leadId,
      actor_id: context.userId,
      action: 'ad_click_linked_verified_returning_visit',
      changes: { evidence: 'verified_returning_visit', anchorEventId: data.anchorEventId, consent: 'granted' },
    })

    const { enqueueApplicablePhases } = await import('@/lib/ads-outbox.server')
    const queued = await enqueueApplicablePhases(data.leadId).catch(() => [])
    return { ok: true, alreadyLinked: false, queued }
  })