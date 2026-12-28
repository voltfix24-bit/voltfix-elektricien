import type { SupabaseClient } from '@supabase/supabase-js'

import type { Database } from '@/integrations/supabase/types'
import { BOOKING_CHECK_LABEL, needsBookingCheck } from '@/lib/booking-check'
import { perilexFollowUp } from "@/lib/booking/perilex-snapshot";
import { business } from '@/lib/business'
import type { GroupBookingFields } from '@/lib/groepenkast'

/**
 * Duurzame meldingenwachtrij voor aanvragen.
 *
 * Iedere aanvraag krijgt bij opslag één rij per melding (interne leadverwerking,
 * eigenaarsmail, klantbevestiging). Slaagt een melding niet, dan blijft de rij
 * staan met een oplopend aantal pogingen en een volgend probeermoment. Zo is
 * uitval tussen opslag en interne opvolging herstelbaar: opnieuw proberen vult
 * precies de ontbrekende melding aan en maakt nooit een tweede lead.
 */

export type NotificationKind =
  | 'internal_lead'
  | 'owner_email'
  | 'customer_email'
  /** Fase 5B: de klant heeft een gevraagde aanvulling ingediend. */
  | 'info_request_received'
  /** Standaard Perilex-aanvraag doorzetten naar VoltFix Booking (standaard uit). */
  | 'booking_forward'

type QuoteRow = Database['public']['Tables']['quote_requests']['Row']

const BACKOFF_MINUTES = [1, 5, 15, 60, 240]
const MAX_ATTEMPTS = 6
const DIRECT_BOOKING_TIMEOUT_MS = 1500;
const DIRECT_BOOKING_LEASE_MS = 60_000;

export async function enqueueNotifications(
  supabase: SupabaseClient<Database>,
  quoteRequestId: string,
  entries: Array<{ kind: NotificationKind; payload?: Record<string, unknown> }>,
) {
  if (!entries.length) return
  const { error } = await supabase.from('notification_outbox').upsert(
    entries.map((entry) => ({
      quote_request_id: quoteRequestId,
      kind: entry.kind,
      status: 'pending',
      payload: (entry.payload ?? {}) as never,
    })),
    { onConflict: 'quote_request_id,kind', ignoreDuplicates: true },
  )
  // Een opslagfout mag nooit stil passeren: zonder taken bestaat er geen
  // opvolging en zou de aanvraag onzichtbaar blijven liggen.
  if (error) throw new Error(`Failed to enqueue notifications: ${error.message}`)
}

/**
 * Zorgt dat de verwachte taken bestaan, ook wanneer een eerdere poging tussen
 * het opslaan van de aanvraag en het vastleggen van de taken is afgebroken.
 */
export async function ensureNotifications(
  supabase: SupabaseClient<Database>,
  quoteRequestId: string,
  entries: Array<{ kind: NotificationKind; payload?: Record<string, unknown> }>,
) {
  const { data, error } = await supabase
    .from('notification_outbox')
    .select('kind')
    .eq('quote_request_id', quoteRequestId)
  if (error) throw new Error(`Failed to read notification outbox: ${error.message}`)
  const known = new Set((data ?? []).map((row) => row.kind))
  const missing = entries.filter((entry) => !known.has(entry.kind))
  if (missing.length) await enqueueNotifications(supabase, quoteRequestId, missing)
  return { existing: known.size, added: missing.length }
}

async function signedAttachments(supabase: SupabaseClient<Database>, paths: string[]) {
  const links: Array<{ url: string; filename: string }> = []
  for (const path of paths) {
    const { data } = await supabase.storage.from('quote-attachments').createSignedUrl(path, 60 * 60 * 24 * 7)
    if (data?.signedUrl) links.push({ url: data.signedUrl, filename: path.split('/').pop() ?? 'foto' })
  }
  return links
}

/**
 * Leest de losse keuzevelden van een groepenkast-aanvraag terug. Oudere
 * aanvragen hebben ze niet; die houden de platte omschrijving.
 */
function readGroupFields(answers: unknown): GroupBookingFields | null {
  const raw = (answers as { groepenkast?: unknown } | null)?.groepenkast
  if (!raw || typeof raw !== 'object') return null
  const value = raw as Partial<GroupBookingFields>
  const kind = value.quoteKind
  if (kind !== 'package' && kind !== 'photo' && kind !== 'survey') return null
  return {
    quoteKind: kind,
    packageName: value.packageName ?? null,
    basePriceCents: typeof value.basePriceCents === 'number' ? value.basePriceCents : null,
    options: Array.isArray(value.options)
      ? value.options
          .map((option: any) => ({ label: String(option?.label ?? '').trim(), priceCents: Number(option?.priceCents) || 0 }))
          .filter((option: { label: string }) => option.label.length > 0)
      : [],
    totalPriceCents: typeof value.totalPriceCents === 'number' ? value.totalPriceCents : null,
    installPreference: typeof value.installPreference === 'string' ? value.installPreference : '',
    customerNote: value.customerNote ?? null,
  }
}

/** De keuzes uit de Sparky-chat, of null bij elke andere aanvraag. Laadt de vragenlijsten alleen dan. */
async function sparkyOpslag(quote: Pick<QuoteRow, 'service_answers'>) {
  if (!(quote.service_answers as { sparky?: unknown } | null)?.sparky) return null
  const { leesOpslag } = await import('./sparky/aanvraag')
  return leesOpslag(quote.service_answers)
}
async function sparkyVoorKlant(
  opslag: NonNullable<Awaited<ReturnType<typeof sparkyOpslag>>>,
  locale: 'nl' | 'en',
) {
  const { voorKlant } = await import('./sparky/aanvraag')
  return voorKlant(opslag.werkbon, locale)
}

async function runOne(
  supabase: SupabaseClient<Database>,
  quote: QuoteRow,
  kind: NotificationKind,
  payload: Record<string, unknown>,
  deliveryToken = "",
  bookingTimeoutMs?: number,
) {
  const locale = (quote.locale === "en" ? "en" : "nl") as "nl" | "en";
  const perilex = perilexFollowUp(quote);
  if (kind === "internal_lead") {
    const { createAndDispatchLead } = await import("./leads-intake.server");
    // Sparky zegt zelf of het spoed is. In zijn omschrijving staan vaste labels die anders meetellen.
    const sparky = await sparkyOpslag(quote);
    const isUrgent = sparky
      ? sparky.spoed
      : /spoed|storing|urgent|emergency/i.test(`${quote.job_type} ${quote.message ?? ""}`);
    // Keuzes uit het aanvraagformulier komen als losse velden mee; alleen de
    // toelichting van de klant blijft vrije tekst in de omschrijving.
    const fields = readGroupFields(quote.service_answers);
    await createAndDispatchLead(
      {
        name: quote.name,
        phone: quote.phone,
        email: quote.email,
        postalCode: quote.postal_code,
        address: quote.street
          ? `${quote.street} ${quote.house_number ?? ""}, ${(quote.postal_code ?? "").toUpperCase()}`.trim()
          : null,
        city: quote.city ?? null,
        jobType: quote.job_type,
        description: fields
          ? payload.bookingFields
            ? ["Kanaal bij ontvangst: Booking", fields.customerNote].filter(Boolean).join("\n")
            : fields.customerNote
          : [
              payload.bookingFields ? "Kanaal bij ontvangst: Booking" : null,
              perilex?.description ?? quote.message,
              quote.appointment_date
                ? `Voorkeur: ${quote.appointment_date}${quote.appointment_slot ? ` · ${quote.appointment_slot}` : ""}`
                : null,
              quote.attachment_paths?.length
                ? `${quote.attachment_paths.length} foto('s) meegestuurd`
                : null,
            ]
              .filter(Boolean)
              .join("\n"),
        customerPriceCents: fields?.totalPriceCents ?? null,
        fixedPerilexCents: perilex?.gross,
        quoteKind: fields?.quoteKind ?? null,
        quotePackage: fields?.packageName ?? null,
        quoteOptions: fields?.options ?? null,
        quoteBasePriceCents: fields?.basePriceCents ?? null,
        installPreference: fields?.installPreference ?? null,
        isUrgent,
        source: quote.appointment_date ? "booking_form" : "website_form",
        sourcePath: quote.source_path ?? null,
        imagePaths: Array.isArray(payload["imagePaths"]) ? (payload["imagePaths"] as string[]) : [],
        // Dezelfde aanvraag levert altijd dezelfde lead op, ook na opnieuw proberen.
        externalRef: `quote:${quote.id}`,
        // Advertentieklik meeverhuizen naar het dossier, samen met de
        // werkelijke cookiekeuze van de bezoeker (of niets, als die ontbreekt).
        adVisitorHash: (quote as { ad_visitor_hash?: string | null }).ad_visitor_hash ?? null,
        gclid: quote.gclid ?? null,
        gbraid: quote.gbraid ?? null,
        wbraid: quote.wbraid ?? null,
        adConsentAdUserData:
          (quote as { ad_consent_ad_user_data?: string | null }).ad_consent_ad_user_data ===
          "granted"
            ? "granted"
            : (quote as { ad_consent_ad_user_data?: string | null }).ad_consent_ad_user_data ===
                "denied"
              ? "denied"
              : null,
        locale,
        // Alleen een aanvraag die via een geldige beheerderstestlink binnenkwam.
        isTest: Boolean((quote as { is_test?: boolean | null }).is_test),
      },
      payload.bookingFields ? "booking" : "telegram",
    );
    if (payload.bookingFields) {
      await enqueueNotifications(supabase, quote.id, [
        {
          kind: "booking_forward",
          payload: { fields: payload.bookingFields, possiblyStored: false },
        },
      ]);
    }
    return;
  }

  if (kind === "booking_forward") {
    const { runBookingForward } = await import("./booking-forward.server");
    await runBookingForward(supabase, quote, payload, deliveryToken, bookingTimeoutMs);
    return;
  }

  if (kind === 'info_request_received') {
    // Minimale interne melding: aanvraagreferentie, dienst, ontvangen
    // categorieën en eventueel ontbrekende punten. Nooit de klantlink, nooit
    // klantgegevens, nooit een bestand. De knop leidt naar de beveiligde
    // beoordeling; alleen een ingelogde beheerder ziet daar de inhoud.
    const { adminChatId, sendMessage } = await import('./telegram.server')
    const { missingLabels, receivedLabels } = await import('./booking/info-request-notification')
    const received = receivedLabels(payload['receivedCategories'])
    const missing = missingLabels(payload['missingItems'])
    const callback = payload['callbackRequested'] === true
    const lines = [
      '<b>Aanvulling ontvangen</b>',
      `Aanvraag: <code>${quote.id.slice(0, 8)}</code>`,
      `Dienst: ${quote.booking_service ?? quote.job_type}`,
      `Ontvangen: ${received.length} onderdeel(en)${received.length ? ` (${received.join(', ')})` : ''}`,
      missing.length ? `Nog ontbrekend: ${missing.join(', ')}` : null,
      callback ? 'Terugbelverzoek: ja' : null,
    ].filter(Boolean)

    // De knop moet de juiste beoordeling openen. De leadpagina kent alleen
    // `lead=`; het aanvraag-ID lossen we hier server-side op.
    const { data: lead } = await supabase
      .from('leads')
      .select('id, is_test, customer_name')
      .eq('external_ref', `quote:${quote.id}`)
      .maybeSingle()
    const chat = adminChatId(lead)
    if (!chat) throw new Error('Geen interne bestemming ingesteld voor aanvullingsmeldingen')
    const url = lead?.id
      ? `${business.url}/admin/leads?lead=${lead.id}`
      : `${business.url}/admin/leads?q=${quote.id.slice(0, 8)}`

    await sendMessage({
      chat_id: chat,
      text: lines.join('\n'),
      reply_markup: { inline_keyboard: [[{ text: 'Open beoordeling', url }]] },
      routing: { event: 'info_request_received', lead },
    })
    return
  }


  // Testaanvragen krijgen nooit een eigenaars- of klantmail, ook niet via herstel.
  if ((quote as { is_test?: boolean | null }).is_test && (kind === 'owner_email' || kind === 'customer_email')) return

  const { sendTemplateEmail } = await import('./email-templates/send-email')
  if (kind === 'owner_email') {
    const result = await sendTemplateEmail('quote-notification', business.email, {
      idempotencyKey: `quote-notification-${quote.id}`,
      templateData: {
        name: quote.name,
        phone: quote.phone,
        email: quote.email ?? undefined,
        postalCode: quote.postal_code ?? undefined,
        jobType: quote.job_type,
        message: perilex?.message ?? quote.message ?? undefined,
        locale,
        sourcePath: quote.source_path ?? undefined,
        appointmentDate: quote.appointment_date ?? undefined,
        appointmentSlot: quote.appointment_slot ?? undefined,
        appointmentNote: quote.appointment_note ?? undefined,
        attachments: await signedAttachments(supabase, quote.attachment_paths ?? []),
        submittedAt: new Date(quote.created_at).toLocaleString('nl-NL', { timeZone: 'Europe/Amsterdam' }),
      },
    })
    if (!result.sent) return // onderdrukt adres telt als afgehandeld
    return
  }

  if (!quote.email) return
  // De omschrijving van Sparky is voor kantoor en altijd Nederlands. De klant krijgt zijn eigen taal.
  const sparky = await sparkyOpslag(quote)
  const klus = sparky ? await sparkyVoorKlant(sparky, locale) : null
  await sendTemplateEmail('quote-confirmation', quote.email, {
    idempotencyKey: `quote-confirmation-${quote.id}`,
    templateData: {
      name: quote.name,
      jobType: klus?.jobType ?? quote.job_type,
      message: klus ? klus.message : perilex?.message ?? quote.message ?? undefined,
      postalCode: quote.postal_code ?? undefined,
      attachmentsCount: quote.attachment_paths?.length ?? 0,
      locale,
      appointmentDate: quote.appointment_date ?? undefined,
      appointmentSlot: klus?.slot ?? quote.appointment_slot ?? undefined,
      appointmentNote: klus ? undefined : quote.appointment_note ?? undefined,
    },
  })
}

async function refreshAggregate(supabase: SupabaseClient<Database>, quoteRequestId: string) {
  const { data } = await supabase.from('notification_outbox').select('status, kind').eq('quote_request_id', quoteRequestId)
  // De doorzetting naar Booking telt niet mee: die zegt niets over de
  // opvolging van de aanvraag zelf (dossier en e-mails).
  const rows = (data ?? []).filter((r) => r.kind !== 'booking_forward')
  // Nul taken is GEEN bewijs van aflevering: dan ontbreekt de opvolging juist.
  const status = rows.length === 0
    ? 'pending'
    : rows.every((r) => r.status === 'sent')
      ? 'sent'
      : rows.some((r) => r.status === 'failed')
        ? 'failed'
        : 'pending'
  await supabase.from('quote_requests').update({ notification_status: status }).eq('id', quoteRequestId)
}

type OutboxRow = Database['public']['Tables']['notification_outbox']['Row']

/**
 * Verwerkt gereserveerde taken. Iedere taak is exclusief geleased, dus twee
 * gelijktijdige verwerkers pakken nooit dezelfde taak op.
 */
async function runReserved(
  supabase: SupabaseClient<Database>,
  rows: OutboxRow[],
  directBooking = false,
) {
  let sent = 0
  let failed = 0
  const touched = new Set<string>()
  const quotes = new Map<string, QuoteRow | null>()

  for (const row of rows) {
    touched.add(row.quote_request_id)
    if (!quotes.has(row.quote_request_id)) {
      const { data } = await supabase.from('quote_requests').select('*').eq('id', row.quote_request_id).maybeSingle()
      quotes.set(row.quote_request_id, (data as QuoteRow | null) ?? null)
    }
    const quote = quotes.get(row.quote_request_id)
    if (!quote) continue

    const attempts = row.attempts + 1
    // Het afleverkenmerk hoort bij precies déze reservering. Zet een nieuwe
    // aanvulling de taak ondertussen terug in de wachtrij, dan vervalt het
    // kenmerk en sluit deze aflevering de nieuwe melding niet af.
    const token = row.delivery_token
    let payload = { ...((row.payload ?? {}) as Record<string, unknown>) };
    try {
      await runOne(
        supabase,
        quote,
        row.kind as NotificationKind,
        payload,
        token ?? "",
        directBooking ? DIRECT_BOOKING_TIMEOUT_MS : undefined,
      );
      const { data: closed } = await supabase
        .from('notification_outbox')
        .update({
          ...(row.kind === "internal_lead" && payload.bookingFields
            ? { payload: { channel: "booking" } }
            : {}),
          status: "sent",
          sent_at: new Date().toISOString(),
          attempts,
          last_error: null,
          lease_until: null,
        })
        .eq('id', row.id)
        .eq('delivery_token', token ?? '')
        .select('id')
      if (closed?.length) sent++
      else console.warn('Notification re-queued during delivery; keeping it pending', row.kind)
    } catch (err) {
      let final =
        attempts >= MAX_ATTEMPTS || (err as { terminal?: unknown } | null)?.terminal === true;
      const reason = (err instanceof Error ? err.message : String(err)).slice(0, 500);
      const booking = row.kind === "booking_forward";
      let retryBooking = booking && !final;
      const checkBooking =
        booking &&
        final &&
        (payload.possiblyStored !== false ||
          (typeof payload.fallbackReason !== "string" &&
            row.attempts > 0 &&
            reason.startsWith("forward disabled")));
      if (checkBooking) {
        // Bewaar de omschrijving van kantoor, ook bij gelijktijdige edits.
        const ref = `quote:${quote.id}`;
        const { data: lead } = await supabase
          .from("leads")
          .select("description")
          .eq("external_ref", ref)
          .maybeSingle();
        if (lead?.description && !needsBookingCheck(lead.description)) {
          await supabase
            .from("leads")
            .update({ description: `${BOOKING_CHECK_LABEL}\n${lead.description}` })
            .eq("external_ref", ref)
            .eq("description", lead.description);
        }
      } else if (booking && final && directBooking) {
        // De weigering staat vast. De retry doet alleen de Telegram-terugval.
        payload = { fallbackReason: reason, possiblyStored: false };
        retryBooking = true;
        final = false;
      } else if (booking && final) {
        // Leg de overstap vast vóór Telegram. Bij een onderbreking of Telegram-
        // storing mag deze taak nooit meer naar Booking.
        const { data: switched } = await supabase
          .from("notification_outbox")
          .update({ payload: { fallbackReason: reason, possiblyStored: false } })
          .eq("id", row.id)
          .eq("delivery_token", token ?? "")
          .select("id");
        if (!switched?.length) continue;
        try {
          await runOne(supabase, quote, "internal_lead", {});
        } catch {
          final = attempts >= MAX_ATTEMPTS + BACKOFF_MINUTES.length;
          console.error("Telegram fallback failed", row.quote_request_id);
        }
      }
      const minutes = BACKOFF_MINUTES[Math.min(attempts - 1, BACKOFF_MINUTES.length - 1)]
      await supabase
        .from('notification_outbox')
        .update({
          // Na het maximum blijft de taak definitief mislukt staan; hij wordt
          // niet opnieuw gereserveerd en dus niet eindeloos herhaald.
          // Een definitieve weigering (bijv. Booking wijst de inhoud af) wordt
          // direct afgesloten.
          status: final ? "failed" : "pending",
          attempts,
          ...(retryBooking ? { payload: payload as never } : {}),
          last_error: checkBooking ? BOOKING_CHECK_LABEL : reason,
          next_attempt_at: new Date(Date.now() + minutes * 60_000).toISOString(),
          lease_until: null,
        })
        .eq('id', row.id)
        .eq('delivery_token', token ?? '')
      failed++
      console.error(
        final ? "Notification delivery failed" : "Notification delivery failed; retry scheduled",
        row.kind,
        row.quote_request_id,
      );
    }
  }

  for (const id of touched) await refreshAggregate(supabase, id)
  return { sent, failed }
}

/** Verwerkt de achterstallige meldingen van één aanvraag. */
export async function runNotificationsForRequest(supabase: SupabaseClient<Database>, quoteRequestId: string) {
  const { data, error } = await supabase.rpc('reserve_notifications', {
    _limit: 10,
    _quote_request_id: quoteRequestId,
  })
  if (error) throw new Error(`reserve_notifications failed: ${error.message}`)
  const rows = (data ?? []) as OutboxRow[]
  if (!rows.length) {
    await refreshAggregate(supabase, quoteRequestId)
    return { sent: 0, failed: 0 }
  }
  return runReserved(supabase, rows)
}

/** Probeert de nieuwe Booking-taak direct. De retry-hook herstelt een verlopen lease. */
export async function runBookingForwardForRequest(
  supabase: SupabaseClient<Database>,
  quoteRequestId: string,
) {
  try {
    // De retry claimt dezelfde rij met een row lock en zet ook een delivery_token.
    // Deze conditionele UPDATE kan alleen winnen zolang niemand de taak heeft geclaimd.
    const now = Date.now();
    const { data, error } = await supabase
      .from("notification_outbox")
      .update({
        delivery_token: crypto.randomUUID(),
        lease_until: new Date(now + DIRECT_BOOKING_LEASE_MS).toISOString(),
      })
      .eq("quote_request_id", quoteRequestId)
      .eq("kind", "booking_forward")
      .eq("status", "pending")
      .is("delivery_token", null)
      .lte("next_attempt_at", new Date(now).toISOString())
      .select("*");
    if (error) throw error;
    if (data?.length) await runReserved(supabase, data, true);
  } catch {
    console.error("Direct Booking forward failed; queued for retry", quoteRequestId);
  }
}

/** Achterstallige meldingen opnieuw proberen (retry-hook). */
export async function processDueNotifications(supabase: SupabaseClient<Database>, limit = 25) {
  const { data, error } = await supabase.rpc('reserve_notifications', { _limit: limit })
  if (error) throw new Error(`reserve_notifications failed: ${error.message}`)
  const rows = (data ?? []) as OutboxRow[]
  const result = await runReserved(supabase, rows)
  const requests = new Set(rows.map((row) => row.quote_request_id)).size
  return { requests, ...result }
}

/** Alleen voor tests: één melding verwerken. */
export const __runOneForTest = runOne
