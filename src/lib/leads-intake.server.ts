// Server-only helper: zet een publieke aanvraag om in een lead en verzorgt
// de Telegram-dispatch tenzij Booking de aanvraag krijgt.

import { z } from 'zod'
import { detectCustomerLanguage } from './customer-language'
import { escalationMinutes } from './lead-overdue'

export const leadIntakeSchema = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z
    .string()
    .trim()
    .min(8)
    .max(20)
    .regex(/^[0-9+()\s-]+$/),
  email: z.string().trim().email().max(120).optional().nullable(),
  postalCode: z.string().trim().max(12).optional().nullable(),
  address: z.string().trim().max(200).optional().nullable(),
  city: z.string().trim().max(80).optional().nullable(),
  jobType: z.string().trim().min(2).max(80),
  description: z.string().trim().max(2000).optional().nullable(),
  isUrgent: z.boolean().default(false),
  source: z.string().trim().max(60).default('website_form'),
  sourcePath: z.string().trim().max(200).optional().nullable(),
  priceCents: z.number().int().min(0).max(100000).optional(),
  // Paden in de bucket `lead-attachments` (max 3 foto's).
  imagePaths: z.array(z.string().max(300)).max(3).default([]),
  /** Unieke verwijzing naar de bronaanvraag; voorkomt dubbele leads bij opnieuw proberen. */
  externalRef: z.string().trim().max(120).optional().nullable(),
  /** Taal van de aanvraagpagina (nl of en); wordt gebruikt om de klanttaal te bepalen. */
  locale: z.enum(['nl', 'en']).optional().nullable(),
  /** Verzonnen testaanvraag: blijft buiten de werklijst en gaat naar het testkanaal. */
  isTest: z.boolean().optional(),
  /** Wat de KLANT betaalt (offertetotaal). Niet te verwarren met priceCents (leadprijs). */
  customerPriceCents: z.number().int().min(0).max(10_000_00).optional().nullable(),
  quoteKind: z.enum(['package', 'photo', 'survey']).optional().nullable(),
  quotePackage: z.string().trim().max(120).optional().nullable(),
  quoteOptions: z
    .array(z.object({ label: z.string().trim().min(1).max(120), priceCents: z.number().int().min(0).max(10_000_00) }))
    .max(30)
    .optional()
    .nullable(),
  /** Basisprijs van het gekozen pakket, los van de opties. */
  quoteBasePriceCents: z.number().int().min(0).max(10_000_00).optional().nullable(),
  /** Korte installatievoorkeur, bv. 'in overleg'. */
  installPreference: z.string().trim().max(120).optional().nullable(),
  /** Klik-id van Google Ads; aanwezig betekent: deze lead komt uit een advertentie. */
  gclid: z.string().trim().max(200).optional().nullable(),
  /** iOS-varianten van het klik-id, wanneer Google geen gclid meegeeft. */
  gbraid: z.string().trim().max(200).optional().nullable(),
  wbraid: z.string().trim().max(200).optional().nullable(),
  /** Toestemming voor advertentiegegevens op het moment van verzenden. */
  adConsentAdUserData: z.enum(['granted', 'denied']).optional().nullable(),
  adConsentAdStorage: z.enum(['granted', 'denied']).optional().nullable(),
  adConsentSeq: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER).optional().nullable(),
  /** Geheim van de browser; wordt alleen als vingerafdruk bewaard. */
  adVisitorToken: z.string().trim().min(16).max(200).optional().nullable(),
  /** Al berekende vingerafdruk (komt uit een eerder opgeslagen aanvraag). */
  adVisitorHash: z.string().trim().max(128).optional().nullable(),
})

export type LeadIntake = z.infer<typeof leadIntakeSchema>

const FALLBACK_PRICE_CENTS = 1000

/**
 * Leadprijs: eerst de prijs die voor deze klussoort is ingesteld, anders de
 * algemene prijs. Een groepenkastlead is voor de monteur veel meer waard dan
 * een spoedlead, dus die staat apart in lead_job_prices.
 */
export async function resolveLeadPriceCents(isUrgent: boolean, jobType?: string | null): Promise<number> {
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
  const key = (jobType ?? '').trim().toLowerCase()
  if (key) {
    const { data: tiers } = await supabaseAdmin
      .from('lead_job_prices')
      .select('job_type, price_cents')
      .order('price_cents', { ascending: false })
    const rows = (tiers ?? []) as { job_type: string; price_cents: number }[]
    // Klussoorten komen als vrije tekst binnen ("Groepenkast vervangen —
    // prijscontrole"): eerst exact, daarna op trefwoord.
    const exact = rows.find((row) => row.job_type.toLowerCase() === key)
    const partial = rows.find((row) => key.includes(row.job_type.toLowerCase()))
    const hit = exact ?? partial
    if (hit && Number.isFinite(Number(hit.price_cents))) return Number(hit.price_cents)
  }
  const { data, error } = await supabaseAdmin
    .from('lead_settings')
    .select('default_price_cents, urgent_price_cents')
    .eq('id', 1)
    .maybeSingle()
  if (error || !data) return FALLBACK_PRICE_CENTS
  return isUrgent ? data.urgent_price_cents : data.default_price_cents
}

/**
 * De wachttijd tot escalatie wordt bij het aanmaken op de lead gezet. De
 * database vergelijkt alleen nog met dit getal en kent zelf geen klussoorten.
 */
export async function resolveEscalationMinutes(lead: { isUrgent: boolean; jobType: string }): Promise<number> {
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
  const { data } = await supabaseAdmin
    .from('lead_settings')
    .select('escalation_urgent_minutes, escalation_planned_minutes')
    .eq('id', 1)
    .maybeSingle()
  return escalationMinutes({ is_urgent: lead.isUrgent, job_type: lead.jobType }, data ?? undefined)
}

/**
 * Bewaart een als spam herkende aanvraag met status 'blocked_spam'.
 * Er gaat bewust GEEN Telegram-bericht of notificatie uit.
 */
async function storeHeldLead(
  input: Partial<LeadIntake>,
  reason: string,
  status: 'blocked_spam' | 'spam_review',
  quoteId?: string,
): Promise<boolean> {
  try {
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
    const ref = quoteId ? `quote:${quoteId}` : null
    const { error } = await supabaseAdmin.from('leads').insert({
      ...(ref ? { external_ref: ref } : {}),
      customer_name: input.name || 'Onbekend',
      customer_phone: input.phone || 'onbekend',
      customer_email: input.email || null,
      postal_code: input.postalCode || null,
      address: input.address || null,
      city: input.city || null,
      job_type: input.jobType || 'onbekend',
      description: [input.description, `[spamfilter: ${reason}]`].filter(Boolean).join('\n\n'),
      price_cents: 0,
      status,
      source: input.source || 'website_form',
      source_path: input.sourcePath || null,
      is_urgent: false,
      image_urls: [],
      customer_language: detectCustomerLanguage({
        locale: input.locale ?? null,
        sourcePath: input.sourcePath ?? null,
        jobType: input.jobType ?? null,
        description: input.description ?? null,
      }),
    })
    // De unieke bronverwijzing beslist ook bij gelijktijdige pogingen.
    // Een al beoordeeld dossier nooit opnieuw in controle zetten.
    if (ref && error?.code === '23505') {
      const existing = await supabaseAdmin.from('leads').select('id').eq('external_ref', ref).maybeSingle()
      return !existing.error && Boolean(existing.data)
    }
    if (error) throw error
    return true
  } catch (err) {
    console.error('Failed to store blocked spam lead', err)
    return false
  }
}

/** Zekere spam blijft buiten de werklijst en veroorzaakt geen meldingen. */
export async function storeBlockedSpamLead(input: Partial<LeadIntake>, reason: string, sparkyKey?: string): Promise<boolean> {
  return storeHeldLead(input, reason, 'blocked_spam', sparkyKey ? 'sparky-spam:' + sparkyKey : undefined)
}

/** Een verkeerspiek is geen bewijs van spam: bewaar hem zichtbaar voor kantoorcontrole. */
export async function storeBurstReviewLead(input: Partial<LeadIntake>, reason: string, quoteId?: string): Promise<boolean> {
  return storeHeldLead(input, reason, 'spam_review', quoteId)
}

/**
 * Slaat de lead op en dispatcht hem naar Telegram. Telegram-fouten worden
 * gelogd maar gooien niet: de lead staat dan al veilig in de database en kan
 * vanuit de backoffice alsnog verstuurd worden.
 */
export async function createAndDispatchLead(
  // Alleen de server vult dit uit de opgeslagen aanvraag, nooit het publieke JSON-formulier.
  input: LeadIntake & { fixedPerilexCents?: number },
  channel: "telegram" | "booking" = "telegram",
): Promise<{ id: string } | null> {
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
  // Dezelfde bronaanvraag mag nooit twee leads opleveren. Bestaat de lead al,
  // dan gaan we door naar de dispatchstap: die vult ontbrekende opvolging aan.
  let row: any = null
  if (input.externalRef) {
    const { data: existing } = await supabaseAdmin.from('leads').select('*').eq('external_ref', input.externalRef).maybeSingle()
    if (existing) row = existing
  }

  const fixedPrice =
    input.fixedPerilexCents == null
      ? null
      : ({
          customer_price_cents: input.fixedPerilexCents,
          price_status: "fixed",
          pricing_type: "fixed",
        } as const);

  // Een vóór de prijswissel klaargezette Booking-taak kan nu alsnog naar Telegram.
  // Vul uitsluitend een nog leeg, ongeclaimd dossier aan. Laat handmatige afspraken intact.
  if (
    row &&
    channel === "telegram" &&
    fixedPrice &&
    row.status === "new" &&
    !row.claimed_by &&
    row.customer_price_cents == null &&
    row.price_status === "none" &&
    row.pricing_type === "standard" &&
    row.pricing_note == null &&
    row.agreed_price_details == null
  ) {
    const { data: updated, error } = await supabaseAdmin
      .from("leads")
      .update(fixedPrice)
      .eq("id", row.id)
      .eq("status", "new")
      .is("claimed_by", null)
      .is("customer_price_cents", null)
      .eq("price_status", "none")
      .eq("pricing_type", "standard")
      .is("pricing_note", null)
      .is("agreed_price_details", null)
      .select("*");
    if (error || !updated?.length)
      throw new Error("Dossier gewijzigd, lees opnieuw voor verzending");
    row = updated[0];
  }

  if (!row) {
    // Vingerafdruk van de bezoeker: zonder deze binding kan een latere
    // intrekking dit dossier niet bereiken.
    const { visitorHashFrom, recordFormConsent, missingConsentColumn, consentForStorage } = await import('@/lib/ads-consent.server')
    await recordFormConsent(input)
    const visitorHash = input.adVisitorHash ?? (await visitorHashFrom(input.adVisitorToken ?? null))
    const consent = await consentForStorage(supabaseAdmin, visitorHash)
    const hasClickId = consent === 'granted' && Boolean(input.gclid || input.gbraid || input.wbraid)
    const priceCents = input.priceCents ?? (await resolveLeadPriceCents(input.isUrgent, input.jobType))
    const escalateAfter = await resolveEscalationMinutes({ isUrgent: input.isUrgent, jobType: input.jobType })
    const leadRow: Record<string, unknown> = {
        customer_name: input.name,
        customer_phone: input.phone,
        customer_email: input.email || null,
        postal_code: input.postalCode || null,
        address: input.address || null,
        city: input.city || null,
        job_type: input.jobType,
        description: input.description || null,
        price_cents: priceCents,
        status: 'new',
        source: input.source,
        source_path: input.sourcePath || null,
        is_urgent: input.isUrgent,
        image_urls: input.imagePaths ?? [],
        customer_language: detectCustomerLanguage({
          locale: input.locale ?? null,
          sourcePath: input.sourcePath ?? null,
          jobType: input.jobType,
          description: input.description ?? null,
        }),
        external_ref: input.externalRef || null,
        escalation_minutes: escalateAfter,
        is_test: input.isTest ?? false,
        customer_price_cents: input.customerPriceCents ?? null,
        quote_kind: input.quoteKind ?? null,
        quote_package: input.quotePackage ?? null,
        quote_options: input.quoteOptions ?? null,
        quote_base_price_cents: input.quoteBasePriceCents ?? null,
        install_preference: input.installPreference ?? null,
        gclid: consent === 'granted' ? input.gclid ?? null : null,
        gbraid: consent === 'granted' ? input.gbraid ?? null : null,
        wbraid: consent === 'granted' ? input.wbraid ?? null : null,
        // Het klik-id kwam mee met het ingevulde formulier van dezelfde
        // bezoeker: dat is bewijs van de koppeling, geen vermoeden. Zonder
        // deze markering blokkeert de terugmelding aan Google op 'geen bewijs'.
        ad_click_evidence: hasClickId ? 'form' : null,
        ad_click_linked_at: hasClickId ? new Date().toISOString() : null,
        // Toestemming wordt NOOIT afgeleid uit de aanwezigheid van een klik-id:
        // zonder cookiekeuze staat dat id alleen in het geheugen van de pagina
        // en is er dus geen toestemming gegeven. Ontbreekt de keuze, dan blijft
        // de toestemming onbekend en blokkeert dat de terugmelding aan Google.
        // De aanvraag van de klant werkt gewoon door.
        ad_consent_ad_user_data: consent,
        ...(visitorHash ? { consent_visitor_hash: visitorHash } : {}),
    }
    if (fixedPrice) Object.assign(leadRow, fixedPrice);
    let { data: inserted, error } = await supabaseAdmin
      .from('leads')
      .insert(leadRow as never)
      .select('*')
      .single()

    if (missingConsentColumn(error) && visitorHash) {
      // Omgeving zonder de voorbereide uitbreiding: het dossier van de klant
      // gaat altijd voor, dus dan zonder vingerafdruk opslaan.
      console.warn('Bezoekersbinding nog niet beschikbaar; dossier zonder vingerafdruk opgeslagen')
      const { consent_visitor_hash: _drop, ...rest } = leadRow
      ;({ data: inserted, error } = await supabaseAdmin
        .from('leads')
        .insert({ ...rest, gclid: null, gbraid: null, wbraid: null, ad_consent_ad_user_data: null, ad_click_evidence: null } as never)
        .select('*')
        .single())
    }

    if (error || !inserted) {
      if (error?.code === '23505' && input.externalRef) {
        const { data: existing } = await supabaseAdmin.from('leads').select('*').eq('external_ref', input.externalRef).maybeSingle()
        if (existing) return { id: existing.id }
      }
      console.error('Failed to insert lead from website form', error)
      // Met bronverwijzing hoort de wachtrij opnieuw te proberen; zonder
      // verwijzing blijft het oude gedrag (stil falen) ongewijzigd.
      if (input.externalRef) throw new Error(`Lead insert failed: ${error?.message ?? 'unknown'}`)
      return null
    }
    row = inserted

    // Fase "aanvraag ontvangen": eigen gebeurtenis, eigen tijdstip. Mislukt dit,
    // dan blijft de aanvraag zelf gewoon staan.
    try {
      const { enqueueRequestReceived } = await import('@/lib/ads-outbox.server')
      await enqueueRequestReceived(row.id)
    } catch (err) {
      console.error('Conversie "aanvraag ontvangen" klaarzetten mislukt', err)
    }
  }

  if (channel === "booking" || row.status === "dispatched" || row.claimed_by) return { id: row.id };

  try {
    // Eerst voorranggroep (als die aan staat), anders de gewone groep. Een
    // claim die tijdens het versturen binnenkomt wordt nooit overschreven.
    const { dispatchLead } = await import('@/lib/lead-priority.server')
    await dispatchLead(row as any)
  } catch (err) {
    console.error('Telegram dispatch for website lead failed', err)
    if (input.externalRef) throw err instanceof Error ? err : new Error('Telegram dispatch failed')
  }



  return { id: row.id }
}
