import { createFileRoute } from '@tanstack/react-router'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { z } from 'zod'

import { business } from '@/lib/business'
import { sendTemplateEmail } from '@/lib/email-templates/send-email'
import { burstDecision, burstWindowStart } from '@/lib/burst-guard'
import { checkSpam } from '@/lib/spam-filter'
import { turnstileGate } from '@/lib/turnstile-policy'
import { createAndDispatchLead, storeBlockedSpamLead, storeBurstReviewLead } from '@/lib/leads-intake.server'

import type { Database } from '@/integrations/supabase/types'
import {
  groupBookingFields,
  groupBookingMessage,
  groupBookingSchema,
  type GroupBooking,
  type GroupBookingFields,
} from '@/lib/groepenkast'
import {
  appointmentPurposeFor,
  daypartLabels,
  planningPreferenceSchema,
  purposeLabel,
} from '@/lib/booking/planning'
import {
  isBookingIntent,
  isBookingServiceActive,
  postalAreaOf,
  recalculateGroepenkastPrice,
  type PriceSnapshot,
} from '@/lib/booking/activation'
import { priceCatalogVersionFor } from '@/lib/booking/pricing-catalog'
import {
  normalisePerilexAnswers,
  recalculatePerilexPrice,
  type PerilexAnswers,
  type PerilexPriceSnapshot,
} from '@/lib/booking/perilex-routing'
import { conflictsWithRate, perilexRate } from "@/lib/booking/perilex-planning";
import {
  attachmentStoragePath,
  parseAttachmentSelection,
  requiredFollowUpItems,
} from '@/lib/booking/attachments'
import { linkDraftAttachments, readDraftAttachments } from '@/lib/booking/draft-attachments.server'

// ---------------------------------------------------------------------------
// Public endpoint that accepts a multipart form submission from the contact
// form (max 3 image attachments, 20 MB each). It:
//   1. Validates all fields with Zod.
//   2. Validates every attachment on MIME + magic bytes (no spoofed files).
//   3. Uploads attachments to the private `quote-attachments` storage bucket.
//   4. Inserts a row in `quote_requests`.
//   5. Sends 2 emails: notification to the owner inbox + customer confirmation.
// ---------------------------------------------------------------------------

const MAX_ATTACHMENTS = 3
const MAX_ATTACHMENT_BYTES = 20 * 1024 * 1024 // 20 MB
const ALLOWED_MIME = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
])

const OWNER_EMAIL = business.email


const bodySchema = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z
    .string()
    .trim()
    .min(8)
    .max(20)
    .regex(/^[0-9+()\s-]+$/),
  email: z
    .union([z.string().trim().toLowerCase().email().max(120), z.literal('')])
    .optional()
    .nullable()
    .transform((v) => (v ? v : null)),
  postalCode: z
    .union([
      z
        .string()
        .trim()
        .min(4)
        .max(10)
        .regex(/^[0-9]{4}\s?[A-Za-z]{0,2}$/),
      z.literal(''),
    ])
    .optional()
    .nullable()
    .transform((v) => (v ? v : null)),

  jobType: z.string().trim().min(1).max(80),
  message: z.string().trim().max(2000).optional().nullable(),
  locale: z.enum(['nl', 'en']).default('nl'),
  sourcePath: z.string().max(200).optional().nullable(),
  appointmentDate: z.string().trim().max(120).optional().nullable(),
  appointmentSlot: z.string().trim().max(60).optional().nullable(),
  appointmentNote: z.string().trim().max(120).optional().nullable(),
  hp: z.string().max(0).optional(), // honeypot: must be empty
  // Klik-id van Google Ads (gclid, of gbraid/wbraid op iOS).
  gclid: z.string().trim().max(200).optional().nullable(),
  gbraid: z.string().trim().max(200).optional().nullable(),
  wbraid: z.string().trim().max(200).optional().nullable(),
  /**
   * De werkelijke advertentietoestemming van de bezoeker. Ontbreekt die, dan
   * blijft de toestemming onbekend; we leiden hem nooit af uit het klik-id.
   */
  adConsentAdUserData: z.enum(['granted', 'denied']).optional().nullable(),
  adConsentAdStorage: z.enum(['granted', 'denied']).optional().nullable(),
  adConsentSeq: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER).optional().nullable(),
  /** Geheim van de browser; alleen als vingerafdruk bewaard. */
  adVisitorToken: z.string().trim().min(16).max(200).optional().nullable(),
})

function detectImageMime(bytes: Uint8Array): string | null {
  if (bytes.length < 12) return null
  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg'
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return 'image/png'
  }
  // WebP: "RIFF" .... "WEBP"
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return 'image/webp'
  }
  // HEIC/HEIF: bytes 4..11 start with "ftyp" and brand contains heic/heix/hevc/mif1/msf1
  if (
    bytes[4] === 0x66 &&
    bytes[5] === 0x74 &&
    bytes[6] === 0x79 &&
    bytes[7] === 0x70
  ) {
    const brand = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11])
    const heifBrands = ['heic', 'heix', 'hevc', 'hevx', 'heim', 'heis', 'mif1', 'msf1', 'heif']
    if (heifBrands.includes(brand)) return 'image/heic'
  }
  return null
}

function extForMime(mime: string): string {
  switch (mime) {
    case 'image/jpeg':
      return 'jpg'
    case 'image/png':
      return 'png'
    case 'image/webp':
      return 'webp'
    case 'image/heic':
    case 'image/heif':
      return 'heic'
    default:
      return 'bin'
  }
}

function jsonError(status: number, error: string, details?: unknown) {
  return Response.json({ error, details }, { status })
}

async function sha256Hex(input: string): Promise<string> {
  const enc = new TextEncoder().encode(input)
  const buf = await crypto.subtle.digest('SHA-256', enc)
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

// Cloudflare Turnstile server-side verificatie. Op productie is een
// ontbrekende secret key fail-closed; op ontwikkel-/previewadressen blijft de
// controle bewust open zodat testen mogelijk blijft.
async function verifyTurnstile(token: string, ip: string | null, hostname: string): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY
  const gate = turnstileGate({ hasSecret: Boolean(secret), hostname })
  if (gate === 'deny') {
    console.error('Turnstile secret ontbreekt op productie; aanvraag geweigerd', { hostname })
    return false
  }
  if (gate === 'allow-open') {
    console.warn('Turnstile niet geconfigureerd; controle overgeslagen (niet-productie)', { hostname })
    return true
  }
  if (!secret) return false
  if (!token) return false
  try {
    const body = new URLSearchParams({ secret, response: token })
    if (ip) body.set('remoteip', ip)
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body,
    })
    if (!res.ok) return false
    const json = (await res.json()) as { success?: boolean }
    return json.success === true
  } catch (err) {
    console.error('Turnstile verification failed', err)
    return false
  }
}

async function logSend(
  supabase: SupabaseClient<Database>,
  row: {
    template_name: string
    recipient_email: string
    status: 'sent' | 'suppressed' | 'failed'
    error_message?: string
  },
) {
  const { error } = await supabase.from('email_send_log').insert({
    message_id: null,
    template_name: row.template_name,
    recipient_email: row.recipient_email,
    status: row.status,
    error_message: row.error_message ?? null,
  })
  if (error) {
    console.error('Failed to write email send log', {
      code: error.code,
      message: error.message,
    })
  }
}

/**
 * Herstel bij een herhaalde verzending: zorgt dat de opvolgtaken van een al
 * opgeslagen aanvraag bestaan en alsnog worden uitgevoerd. Zonder dit kan een
 * aanvraag die tussen opslaan en opvolging is afgebroken blijven liggen.
 */
async function recoverFollowUp(
  supabase: SupabaseClient<Database>,
  quoteRequestId: string,
  email?: string | null,
  isTest = false,
  imagePaths?: string[],
) {
  try {
    const { ensureNotifications, runNotificationsForRequest } = await import('@/lib/notifications.server')
    await ensureNotifications(supabase, quoteRequestId, [
      { kind: 'internal_lead', ...(imagePaths ? { payload: { imagePaths } } : {}) },
      ...(isTest ? [] : [{ kind: 'owner_email' as const }]),
      ...(email && !isTest ? [{ kind: 'customer_email' as const }] : []),
    ])
    await runNotificationsForRequest(supabase, quoteRequestId)
  } catch (err) {
    console.error('Follow-up recovery failed; queued for retry', quoteRequestId, err)
  }
}

async function sendEmail(
  supabase: SupabaseClient<Database>,
  opts: {
    templateName: string
    recipient: string
    idempotencyKey: string
    templateData: Record<string, any>
  },
) {
  const recipient = opts.recipient.toLowerCase()
  try {
    const result = await sendTemplateEmail(opts.templateName, recipient, {
      templateData: opts.templateData,
      idempotencyKey: opts.idempotencyKey,
    })

    if (result.sent) {
      await logSend(supabase, {
        template_name: opts.templateName,
        recipient_email: recipient,
        status: 'sent',
      })
      return { skipped: false }
    }

    await logSend(supabase, {
      template_name: opts.templateName,
      recipient_email: recipient,
      status: 'suppressed',
    })
    return { skipped: true, reason: 'suppressed' as const }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    await logSend(supabase, {
      template_name: opts.templateName,
      recipient_email: recipient,
      status: 'failed',
      error_message: message.slice(0, 1000),
    })
    throw err
  }
}


export const Route = createFileRoute('/api/public/quote-request')({
  server: {
    handlers: {
      OPTIONS: async () =>
        new Response(null, {
          status: 204,
          headers: {
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'POST, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type',
          },
        }),

      POST: async ({ request }) => {
        const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
        const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
        if (!supabaseUrl || !supabaseServiceKey) {
          return jsonError(500, 'Server configuration error')
        }

        let form: FormData
        try {
          form = await request.formData()
        } catch {
          return jsonError(400, 'Invalid multipart form')
        }

        const raw = {
          name: String(form.get('name') ?? ''),
          phone: String(form.get('phone') ?? ''),
          email: String(form.get('email') ?? ''),
          postalCode: String(form.get('postalCode') ?? ''),
          jobType: String(form.get('jobType') ?? ''),
          message: form.get('message') ? String(form.get('message')) : undefined,
          locale: (form.get('locale') as string) || 'nl',
          sourcePath: form.get('sourcePath') ? String(form.get('sourcePath')) : undefined,
          appointmentDate: form.get('appointmentDate') ? String(form.get('appointmentDate')) : undefined,
          appointmentSlot: form.get('appointmentSlot') ? String(form.get('appointmentSlot')) : undefined,
          appointmentNote: form.get('appointmentNote') ? String(form.get('appointmentNote')) : undefined,
          hp: form.get('hp') ? String(form.get('hp')) : '',
          gclid: form.get('gclid') ? String(form.get('gclid')) : undefined,
          gbraid: form.get('gbraid') ? String(form.get('gbraid')) : undefined,
          wbraid: form.get('wbraid') ? String(form.get('wbraid')) : undefined,
          adConsentAdUserData: form.get('adConsentAdUserData')
            ? String(form.get('adConsentAdUserData'))
            : undefined,
          adVisitorToken: form.get('adVisitorToken') ? String(form.get('adVisitorToken')) : undefined,
          adConsentAdStorage: form.get('adConsentAdStorage') || undefined,
          adConsentSeq: form.get('adConsentSeq') ? Number(form.get('adConsentSeq')) : undefined,
          turnstileToken: form.get('turnstileToken') ? String(form.get('turnstileToken')) : '',
        }

        // Aanvraag uit de Sparky-chat. De browser stuurt codes en eigen woorden; soort klus,
        // omschrijving, prijs en moment bepaalt de server zelf.
        const sparkyRaw = form.get('sparkyBooking')
        let sparky: import('@/lib/sparky/aanvraag').GelezenAanvraag | null = null
        let sparkyIssue: import('@/lib/sparky/aanvraag').Weigering | null = null
        let sparkyStored: import('@/lib/sparky/aanvraag').SparkyOpslag | null = null
        const sparkyError = (status: number, code: string) =>
          Response.json({ success: false, code, error: 'Sparky request rejected' }, { status })
        if (sparkyRaw !== null) {
          const { sparkyStaatAan } = await import('@/lib/sparky/schakelaar.server')
          if (!sparkyStaatAan()) return sparkyError(403, 'uit')
          if (typeof sparkyRaw !== 'string' || form.get('groupBooking') !== null || form.get('perilexBooking') !== null) {
            return sparkyError(400, 'ongeldig')
          }
          const { alsAanvraag, keurAanvraag, leesAanvraag } = await import('@/lib/sparky/aanvraag')
          const gelezen = leesAanvraag(sparkyRaw)
          if (!gelezen.ok) return sparkyError(gelezen.code === 'gevaar' ? 422 : 400, gelezen.code)
          const { contactSchema } = await import('@/lib/sparky/adres')
          const contact = z.object({
            name: contactSchema.naam, phone: contactSchema.telefoon,
            email: contactSchema.email, postalCode: contactSchema.postcode,
          }).safeParse(raw)
          if (!contact.success) return sparkyError(400, 'ongeldig')
          Object.assign(raw, contact.data)
          sparky = gelezen.aanvraag
          // Prijs en moment veranderen met de tijd. Een herhaalde poging van een aanvraag die al
          // is opgeslagen mag daar niet op stranden, dus de weigering volgt pas verderop.
          sparkyIssue = keurAanvraag(sparky.werkbon)
          raw.jobType = 'Sparky'
          raw.message = undefined
          raw.locale = sparky.werkbon.taal
          if (!sparkyIssue) {
            const { opslag, ...velden } = alsAanvraag(
              sparky,
              { naam: raw.name, telefoon: raw.phone, email: raw.email || null, postcode: raw.postalCode },
              parseAttachmentSelection(form)?.length ?? 0,
            )
            sparkyStored = opslag
            raw.jobType = velden.jobType
            raw.message = velden.message
            raw.appointmentDate = velden.appointmentDate ?? undefined
            raw.appointmentSlot = velden.appointmentSlot ?? undefined
            raw.appointmentNote = velden.appointmentNote
          }
        }

        const parsed = bodySchema.safeParse(raw)
        if (!parsed.success) {
          return jsonError(400, 'Invalid form data', parsed.error.flatten())
        }
        const data = parsed.data

        // Beheerderstestlink: wordt vóór elke opslag en elke melding server-side
        // gecontroleerd. Een ongeldige, verlopen of gebruikte link gaat NOOIT
        // door als gewone klantaanvraag.
        const formTestToken = String(form.get('formTestToken') ?? '').trim()
        let formTest: { linkId: string } | null = null
        if (formTestToken) {
          const { claimFormTestLink, formTestRejection } = await import('@/lib/form-test-link.server')
          const idemRaw = String(form.get('idempotencyKey') ?? '').trim().slice(0, 100)
          const claim = await claimFormTestLink(createClient(supabaseUrl, supabaseServiceKey, {
            auth: { persistSession: false, autoRefreshToken: false },
          }), {
            token: formTestToken,
            idempotencyKey: /^[A-Za-z0-9_-]{8,100}$/.test(idemRaw) ? idemRaw : null,
          })
          if (!claim.ok) {
            const rejection = formTestRejection(claim.reason, data.locale === 'en' ? 'en' : 'nl')
            console.warn('Testaanvraag geweigerd', claim.reason)
            return jsonError(rejection.status, rejection.message)
          }
          formTest = { linkId: claim.linkId }
        }

        // Package IDs, not client-supplied totals, determine the guide price.
        // Keep the existing intake, email, private uploads and spam checks intact.
        let groupBooking: GroupBooking | null = null
        // Keuzes van de klant als losse velden; gaat mee naar het dossier.
        let groupFields: GroupBookingFields | null = null
        let bookingServiceId: string | null = null
        let bookingIntentId: string | null = null
        let priceSnapshot: PriceSnapshot | null = null
        // Perilex heeft een eigen, dienstspecifieke prijsstructuur.
        let perilexAnswers: PerilexAnswers | null = null
        let perilexSnapshot: PerilexPriceSnapshot | null = null
        let perilexAddress: { street: string | null; houseNumber: string | null; city: string | null } | null = null
        let perilexBookingRaw: unknown = null
        const groupRaw = form.get('groupBooking')
        const perilexPayloadRaw = form.get('perilexBooking')

        // Dienst en formulierinhoud horen bij elkaar. De dienst bepaalt welke
        // berekening draait; precies de bijbehorende inhoud wordt geaccepteerd.
        // Twee inhouden tegelijk, of inhoud die niet bij de dienst hoort, gaat
        // terug vóór er iets opgeslagen wordt.
        if (groupRaw !== null && perilexPayloadRaw !== null) {
          return jsonError(400, data.locale === 'en' ? 'Invalid request.' : 'Ongeldige aanvraag.')
        }
        if (groupRaw !== null || perilexPayloadRaw !== null) {
          const declared = String(form.get('bookingService') ?? (groupRaw !== null ? 'groepenkast' : 'perilex')).slice(0, 40)
          const expectsPerilex = declared === 'perilex'
          if (expectsPerilex !== (perilexPayloadRaw !== null)) {
            return jsonError(400, data.locale === 'en' ? 'Invalid request.' : 'Ongeldige aanvraag.')
          }
          if (!isBookingServiceActive(declared)) {
            return jsonError(
              403,
              data.locale === 'en'
                ? 'This service cannot be booked online yet. Please call or send a message.'
                : 'Deze dienst is nog niet online aan te vragen. Bel of stuur een bericht.',
            )
          }
        }

        if (groupRaw !== null) {
          try {
            groupBooking = groupBookingSchema.parse(JSON.parse(String(groupRaw)))
          } catch {
            return jsonError(400, data.locale === 'en' ? 'Please check your package, address and preferred time.' : 'Controleer je pakket, adres en voorkeursmoment.')
          }
          // E-mail is optioneel: telefoon is het verplichte contactkanaal. Zonder
          // adres wordt er geen klantbevestiging gemaild (zie notification outbox).


          // Activatiecontrole: alleen diensten die in de centrale registry op
          // `enabled` staan mogen publiek aangevraagd worden.
          const rawService = String(form.get('bookingService') ?? 'groepenkast').slice(0, 40)
          if (!isBookingServiceActive(rawService)) {
            return jsonError(
              403,
              data.locale === 'en'
                ? 'This service cannot be booked online yet. Please call or send a message.'
                : 'Deze dienst is nog niet online aan te vragen. Bel of stuur een bericht.',
            )
          }
          bookingServiceId = rawService
          const rawIntent = String(form.get('bookingIntent') ?? '').slice(0, 40)
          bookingIntentId = isBookingIntent(rawIntent) ? rawIntent : null

          // Bedragen worden altijd server-side herberekend uit pakket- en
          // optie-ID's. Clientbedragen zijn nooit doorslaggevend.
          priceSnapshot = recalculateGroepenkastPrice({
            packageId: groupBooking.packageId,
            optionIds: groupBooking.optionIds,
            extraGroups: groupBooking.extraGroups,
            photoReview: groupBooking.photoReview,
          })

          // Prijswijziging tijdens een openstaande aanvraag: de klant kreeg een
          // ander bedrag te zien dan nu geldt. We slaan niets op, geven de
          // nieuwe prijs terug en vragen om opnieuw bevestigen. Alle ingevulde
          // gegevens blijven aan de clientzijde bewaard.
          // Alleen de catalogusversie van de AANGEVRAAGDE dienst telt mee: een
          // prijswijziging bij een andere dienst mag deze aanvraag niet raken.
          const serviceCatalogVersion = priceCatalogVersionFor(bookingServiceId)
          const submittedCatalog = String(form.get('catalogVersion') ?? '').slice(0, 120)
          if (submittedCatalog && submittedCatalog !== serviceCatalogVersion) {
            return Response.json(
              {
                success: false,
                code: 'price_changed',
                error:
                  data.locale === 'en'
                    ? 'Our prices changed while you were filling in this request. Please check the new price and confirm again.'
                    : 'Onze prijzen zijn gewijzigd terwijl je deze aanvraag invulde. Bekijk de nieuwe prijs en bevestig opnieuw.',
                price: priceSnapshot,
                previousCatalogVersion: submittedCatalog,
              },
              { status: 409 },
            )
          }



          data.postalCode = groupBooking.postalCode.toUpperCase()
          data.jobType = data.locale === 'en' ? 'Fuse box replacement — price check' : 'Groepenkast vervangen — prijscontrole'
          // De tekstversie blijft bestaan voor de e-mails aan klant en kantoor.
          // De monteur krijgt de keuzes als losse velden (zie groupFields).
          data.message = groupBookingMessage(groupBooking, data.locale)
          groupFields = groupBookingFields(groupBooking, data.locale)
          // Planning is uitsluitend een voorkeur. Het afspraakdoel wordt hier
          // server-side afgeleid uit de aanvraagroute; een client kan geen
          // bevestigde status of ander doel claimen.
          const purpose = appointmentPurposeFor(groupBooking.photoReview)
          const planning = groupBooking.planning
          data.appointmentDate = planning.kind === 'specific_date' ? planning.date : null
          data.appointmentSlot = planning.kind === 'specific_date' && planning.daypart
            ? daypartLabels[data.locale][planning.daypart]
            : purposeLabel(purpose, data.locale)
          data.appointmentNote = `${purposeLabel(purpose, data.locale)} · ${planning.kind} · ${
            data.locale === 'en' ? 'preference, to be confirmed' : 'voorkeur, nog te bevestigen'
          }`.slice(0, 120)
        }

        // -------------------------------------------------------------------
        // Perilex / kookaansluiting (fase 3).
        //
        // De dienst is hierboven al gevalideerd: alleen `bookingService=perilex`
        // mét precies deze inhoud komt hier. De berekening is dienstspecifiek;
        // de groepenkast­berekening blijft ongewijzigd en onbereikbaar vanaf
        // deze inhoud.
        // -------------------------------------------------------------------
        const perilexRaw = perilexPayloadRaw
        if (perilexRaw !== null && groupBooking === null) {
          let parsedPerilex: {
            planning?: unknown;
            answers?: unknown;
            street?: unknown;
            houseNumber?: unknown;
            city?: unknown;
          };
          try {
            parsedPerilex = JSON.parse(String(perilexRaw)) as typeof parsedPerilex
          } catch {
            return jsonError(400, data.locale === 'en' ? 'Please check your answers.' : 'Controleer je antwoorden.')
          }
          bookingServiceId = 'perilex'
          perilexBookingRaw = parsedPerilex
          const rawIntent = String(form.get('bookingIntent') ?? '').slice(0, 40)
          bookingIntentId = isBookingIntent(rawIntent) ? rawIntent : null
          // Alleen stabiele codes; bedragen komen uitsluitend uit de catalogus.
          perilexAnswers = normalisePerilexAnswers(parsedPerilex.answers as never)
          perilexSnapshot = recalculatePerilexPrice(perilexAnswers)
          const rate = perilexRate(perilexSnapshot.route);
          if (rate) {
            const preference = planningPreferenceSchema.safeParse(parsedPerilex.planning);
            if (
              !preference.success ||
              conflictsWithRate(rate, preference.data) ||
              (data.appointmentDate && data.appointmentDate !== preference.data.date)
            ) {
              return jsonError(
                400,
                data.locale === "en"
                  ? "Check the date and the selected rate."
                  : "Controleer de datum en het gekozen tarief.",
              );
            }
          }
          perilexAddress = {
            street: typeof parsedPerilex.street === 'string' ? parsedPerilex.street.slice(0, 120) : null,
            houseNumber: typeof parsedPerilex.houseNumber === 'string' ? parsedPerilex.houseNumber.slice(0, 18) : null,
            city: typeof parsedPerilex.city === 'string' ? parsedPerilex.city.slice(0, 80) : null,
          }
          const submittedCatalog = String(form.get('catalogVersion') ?? '').slice(0, 120)
          if (submittedCatalog && submittedCatalog !== priceCatalogVersionFor(bookingServiceId)) {
            return Response.json(
              {
                success: false,
                code: 'price_changed',
                error:
                  data.locale === 'en'
                    ? 'Our prices changed while you were filling in this request. Please check the new price and confirm again.'
                    : 'Onze prijzen zijn gewijzigd terwijl je deze aanvraag invulde. Bekijk de nieuwe prijs en bevestig opnieuw.',
                price: perilexSnapshot,
                previousCatalogVersion: submittedCatalog,
              },
              { status: 409 },
            )
          }
        }

        // Silent success on honeypot hit
        if (raw.hp && raw.hp.length > 0) {
          return Response.json({ success: true })
        }

        // Hash IP for basic abuse tracking (never store raw IP)
        const ipHeader =
          request.headers.get('cf-connecting-ip') ??
          request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
          request.headers.get('x-real-ip') ??
          null
        const ipHash = ipHeader ? await sha256Hex(ipHeader) : null

        const idempotencyKeyRaw = String(form.get('idempotencyKey') ?? '').trim().slice(0, 100)
        const idempotencyKey = /^[A-Za-z0-9_-]{8,100}$/.test(idempotencyKeyRaw) ? idempotencyKeyRaw : null
        // Spamfilter: Zuidoost-Aziatische nummers, SEO/backlink/review-spam en
        // links in het bericht worden geweigerd. Toegestaan: NL, UK, EU, VS, CA.
        const spam = checkSpam({
          name: data.name,
          phone: data.phone,
          email: data.email,
          message: data.message,
          jobType: data.jobType,
        })
        if (spam.spam && formTest) {
          // Een testaanvraag mag nooit als (niet-test) spamdossier worden opgeslagen.
          return jsonError(400, data.locale === 'en' ? 'Test request blocked by the spam filter. Nothing was stored.' : 'Testaanvraag tegengehouden door het spamfilter. Er is niets opgeslagen.')
        }
        if (spam.spam) {
          console.warn('Quote request blocked by spam filter', spam.reason)
          // Stil opslaan met status 'blocked_spam': geen Telegram-dispatch en
          // geen e-mails, maar wel een succesantwoord richting de afzender.
          if (sparky && !idempotencyKey) return sparkyError(400, 'ongeldig')
          const storedSpam = await storeBlockedSpamLead(
            {
              name: data.name,
              phone: data.phone,
              email: data.email ?? null,
              postalCode: data.postalCode ?? null,
              jobType: data.jobType,
              description: data.message ?? null,
              source: 'website_form',
              sourcePath: data.sourcePath ?? null,
            },
            spam.reason,
            sparky ? idempotencyKey ?? undefined : undefined,
          )
          if (!storedSpam) return jsonError(503, 'Request could not be stored')
          if (sparky) return Response.json({ success: true, stored: true })
          return Response.json({ success: true })
        }


        // Turnstile anti-spam verificatie (actief zodra TURNSTILE_SECRET_KEY is ingesteld)
        const turnstileIp =
          request.headers.get('cf-connecting-ip') ??
          request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
          null
        const turnstileOk = await verifyTurnstile(raw.turnstileToken, turnstileIp, new URL(request.url).hostname)
        if (!turnstileOk) {
          return jsonError(
            400,
            data.locale === 'en'
              ? 'The anti-spam check failed. Refresh the page and try again.'
              : 'De anti-spamcontrole is mislukt. Ververs de pagina en probeer opnieuw.',
          )
        }

        // Collect attachments
        const files: File[] = []
        for (const value of form.getAll('attachments')) {
          if (value instanceof File && value.size > 0) files.push(value)
        }
        const meterCabinetValue = form.get('meterCabinetPhoto')
        const meterCabinetPhoto = meterCabinetValue instanceof File && meterCabinetValue.size > 0 ? meterCabinetValue : null
        const meterCabinetAllowed = /groepenkast|fuse box|verzwaring|upgrade|laadpaal|ev charger|laadpunt/i.test(data.jobType)
        if (files.length > MAX_ATTACHMENTS) {
          return jsonError(400, `Maximum ${MAX_ATTACHMENTS} attachments allowed`)
        }
        if (groupBooking?.photoReview === 'photo' && files.length === 0) {
          return jsonError(400, data.locale === 'en' ? 'Add a photo or request a site inspection.' : 'Voeg een foto toe of vraag een schouw aan.')
        }
        for (const f of files) {
          if (f.size > MAX_ATTACHMENT_BYTES) {
            return jsonError(400, `File "${f.name}" exceeds 20 MB`)
          }
          if (!ALLOWED_MIME.has(f.type)) {
            return jsonError(400, `File type "${f.type}" not allowed for "${f.name}"`)
          }
        }

        const supabase = createClient<Database>(supabaseUrl, supabaseServiceKey, {
          auth: { persistSession: false, autoRefreshToken: false },
        })

        // Burstbescherming: een reeks aanvragen vlak achter elkaar mag nooit een
        // rij Telegram-berichten naar de groep sturen. Een piek is geen bewijs
        // van spam: bewaar de aanvraag zichtbaar in de controlebak voor kantoor.
        // Een herhaalde poging van een al opgeslagen aanvraag (zelfde
        // herhaalsleutel) telt niet als piek: die krijgt verderop gewoon
        // dezelfde aanvraag terug in plaats van een controledossier.
        const reviewError = () => jsonError(503, data.locale === 'en'
          ? 'We could not save your request. Please try again.'
          : 'We konden je aanvraag niet opslaan. Probeer het opnieuw.')
        const lookup = (key: string) => supabase.from('quote_requests')
          .select('id, request_hash, is_test, attachment_paths, service_answers, name, phone, email, postal_code, street, house_number, city, job_type, message, locale, source_path')
          .eq('idempotency_key', key).maybeSingle()
        if (sparky && !idempotencyKey) return sparkyError(400, 'ongeldig')
        const found = idempotencyKey ? await lookup(idempotencyKey) : null
        if (sparky && found?.error) return reviewError()
        const existing = found?.data ?? null
        const isKnownRetry = Boolean(existing)
        let reviewReason: string | null = null
        if (sparkyIssue === 'price_changed' && sparky && !isKnownRetry) {
          const { nieuwePrijs } = await import('@/lib/sparky/aanvraag')
          return Response.json({ success: false, code: sparkyIssue, error: 'Sparky request rejected',
            nieuwePrijs: nieuwePrijs(sparky.werkbon) }, { status: 409 })
        }
        if (sparkyIssue && !isKnownRetry) return sparkyError(sparkyIssue === 'ongeldig' ? 400 : 409, sparkyIssue)
        if (!isKnownRetry) {
          const windowStart = burstWindowStart()
          // Vastgehouden Sparky-aanvragen tellen niet mee, anders houden ze de gewone formulieren langer dicht.
          const sender = await supabase
            .from('quote_requests')
            .select('id', { count: 'exact', head: true })
            .gte('created_at', windowStart)
            .neq('notification_status', 'spam_review')
            .or(`ip_hash.eq.${ipHash ?? '-'},phone.eq.${data.phone}`)
          const overall = await supabase
            .from('quote_requests')
            .select('id', { count: 'exact', head: true })
            .gte('created_at', windowStart)
            .neq('notification_status', 'spam_review')
          if (sparky && (sender.error || overall.error)) return reviewError()
          const decision = burstDecision({
            sameSender: sender.count ?? 0,
            total: overall.count ?? 0,
          })
          if (decision.hold && formTest) {
            // Testaanvraag: nooit als gewoon controledossier opslaan.
            return jsonError(
              429,
              data.locale === 'en'
                ? 'Test request held by the burst guard. Nothing was stored.'
                : 'Testaanvraag tegengehouden door de piekbeveiliging. Er is niets opgeslagen.',
            )
          }
          if (decision.hold) {
            console.warn('Quote request held by burst guard', decision.reason)
            if (sparky) {
              reviewReason = decision.reason
            } else {
              const storedForReview = await storeBurstReviewLead(
                {
                  name: data.name,
                  phone: data.phone,
                  email: data.email ?? null,
                  postalCode: data.postalCode ?? null,
                  jobType: data.jobType,
                  description: data.message ?? null,
                  source: 'website_form',
                  sourcePath: data.sourcePath ?? null,
                },
                decision.reason,
              )
              if (!storedForReview) return reviewError()
              return Response.json({ success: true })
            }
          }
        }

        // -------------------------------------------------------------------
        // Idempotentie: dezelfde verzendpoging (dubbelklik, timeout, retry)
        // levert exact dezelfde aanvraag op. De uniciteit wordt in de database
        // afgedwongen; een uitgeschakelde knop alleen is onvoldoende. Een
        // vernieuwd Turnstile-token verandert de zakelijke inhoud niet.
        // -------------------------------------------------------------------
        const attachmentDraftId = String(form.get('attachmentDraftId') ?? '').toLowerCase()
        const selection = parseAttachmentSelection(form)
        const invalidFiles = () => jsonError(400, data.locale === 'en'
          ? 'Check your files and try again.'
          : 'Controleer je bestanden en probeer het opnieuw.')
        const attachmentError = () => jsonError(503, data.locale === 'en'
          ? 'We could not attach your files. Please try sending again.'
          : 'We konden je bestanden niet koppelen. Probeer het opnieuw te versturen.')
        if (selection === undefined || (sparky && attachmentDraftId && selection === null) || (!perilexSnapshot && !sparky && (attachmentDraftId || selection !== null))) {
          return invalidFiles()
        }
        // Bij Sparky telt wat de klant stuurde, niet de tekst die de server ervan maakt: die kan na
        // een update van de vragenlijst anders zijn terwijl het dezelfde aanvraag is.
        const requestHash = await sha256Hex(
          JSON.stringify(sparky ? {
            name: data.name,
            phone: data.phone,
            email: data.email,
            postalCode: data.postalCode,
            sparky: sparkyRaw,
            attachmentDraftId,
            selection,
          } : {
            name: data.name,
            phone: data.phone,
            email: data.email,
            postalCode: data.postalCode,
            jobType: data.jobType,
            message: data.message,
            locale: data.locale,
            service: bookingServiceId,
            intent: bookingIntentId,
            price: priceSnapshot,
            ...(selection === null ? {} : { attachmentDraftId, selection }),
            files: [...files, ...(meterCabinetPhoto && meterCabinetAllowed ? [meterCabinetPhoto] : [])].map(f => `${f.name}:${f.size}`),
          }),
        )
        // Eerst herkennen of deze aanvraag al bestaat, dan pas de bestanden lezen. Na een
        // verloren antwoord horen die bij de vorige aanvraag: met andere gegevens moet de
        // klant dan 409 krijgen (nieuwe aanvraag) en geen bestandsfout waar hij in vastloopt.
        const conflict = () => jsonError(
          409,
          data.locale === 'en'
            ? 'This request was already sent with different details. Please try again.'
            : 'Deze aanvraag is al verstuurd met andere gegevens. Probeer opnieuw te versturen.',
        )
        if (existing?.request_hash && existing.request_hash !== requestHash) return conflict()
        if (sparky && (files.length || meterCabinetPhoto)) return invalidFiles()
        const draft = await readDraftAttachments(supabase, attachmentDraftId, selection)
        if (!draft.ok) return draft.status === 400 ? invalidFiles() : attachmentError()
        const linkFiles = (id: string) => linkDraftAttachments(supabase, attachmentDraftId, draft.files, id)

        // Sparky of standaard Perilex doorzetten naar VoltFix Booking. Standaard
        // uit, alleen server-naar-server, pas ná opslag,
        // en nooit van invloed op het antwoord aan de klant.
        const emails = [
          ...(formTest ? [] : [{ kind: "owner_email" as const }]),
          ...(data.email && !formTest ? [{ kind: "customer_email" as const }] : []),
        ];
        type SparkyFollowUp = {
          images: string[]
          text?: { summary: string; customerNote: string }
        }
        let sparkyFollowUp: SparkyFollowUp | undefined
        let websiteForm: import("@/lib/forms-forward.server").PreparedForm | null = null;
        const forwardToBooking = async (quoteRequestId: string, imagePaths: string[]) => {
          if (!websiteForm && !groupBooking && !sparkyStored && !perilexSnapshot) return;
          try {
            const { queueBookingForward } = await import("@/lib/booking-forward.server");
            if (websiteForm && idempotencyKey) {
              return await queueBookingForward(
                supabase,
                {
                  hostname: new URL(request.url).hostname,
                  isTest: Boolean(formTest),
                  quoteRequestId,
                  idempotencyKey,
                  name: data.name,
                  phone: data.phone,
                  email: data.email ?? null,
                  locale: data.locale,
                  form: websiteForm,
                  photoCount: uploadedPaths.length + draft.files.length,
                },
                process.env,
                { imagePaths, emails },
              );
            }
            if (
              groupBooking &&
              groupFields &&
              bookingServiceId === "groepenkast" &&
              idempotencyKey
            ) {
              return await queueBookingForward(
                supabase,
                {
                  hostname: new URL(request.url).hostname,
                  isTest: Boolean(formTest),
                  quoteRequestId,
                  idempotencyKey,
                  name: data.name,
                  phone: data.phone,
                  email: data.email ?? null,
                  locale: data.locale,
                  group: groupBooking,
                  choices: groupFields,
                  photoCount: uploadedPaths.length,
                },
                process.env,
                { imagePaths, emails },
              );
            }
            if (sparky && sparkyStored && idempotencyKey && sparkyFollowUp?.text && draft.ok) {
              return await queueBookingForward(supabase, {
                hostname: new URL(request.url).hostname, isTest: Boolean(formTest),
                quoteRequestId, idempotencyKey, name: data.name, phone: data.phone,
                email: data.email ?? null, postalCode: data.postalCode ?? '',
                address: sparky.adres, sparky: sparkyStored, photoCount: draft.files.length,
                savedText: sparkyFollowUp.text,
              }, process.env, { imagePaths, emails })
            }
            if (!perilexSnapshot || !perilexAnswers) return;
            return await queueBookingForward(
              supabase,
              {
                hostname: new URL(request.url).hostname,
                isTest: Boolean(formTest),
                route: perilexSnapshot.route,
                quoteRequestId,
                idempotencyKey,
                name: data.name,
                phone: data.phone,
                email: data.email ?? null,
                postalCode: data.postalCode ?? null,
                locale: data.locale,
                sourcePath: data.sourcePath ?? null,
                jobType: data.jobType,
                message: data.message ?? null,
                catalogVersion: priceCatalogVersionFor("perilex"),
                answers: perilexAnswers,
                rawBooking: perilexBookingRaw,
              },
              process.env,
              { imagePaths, emails },
            );
          } catch {
            console.error("Booking forward skipped", quoteRequestId);
          }
        }

        type Saved = NonNullable<typeof existing>
        const finishReview = async (quote: Omit<Saved, 'is_test' | 'attachment_paths'>, reason: string) => {
          const stored = await storeBurstReviewLead({
            name: quote.name,
            phone: quote.phone,
            email: quote.email,
            postalCode: quote.postal_code,
            address: [quote.street, quote.house_number].filter(Boolean).join(' '),
            city: quote.city,
            jobType: quote.job_type,
            description: quote.message,
            locale: quote.locale === 'en' ? 'en' : 'nl',
            source: 'website_form',
            sourcePath: quote.source_path,
          }, reason, quote.id)
          return stored ? Response.json({ success: true, stored: true }) : reviewError()
        }
        // Ook na een unieke-sleutelconflict beslist uitsluitend de opgeslagen rij.
        const retry = async (quote: Saved) => {
          if (quote.request_hash && quote.request_hash !== requestHash) return conflict()
          if (sparky && (!quote.request_hash || Boolean(quote.is_test) !== Boolean(formTest))) return conflict()
          if (!await linkFiles(quote.id)) return attachmentError()
          const answers = quote.service_answers
          if (answers && typeof answers === 'object' && 'sparky_review' in answers) {
            return typeof answers.sparky_review === 'string'
              ? finishReview(quote, answers.sparky_review) : reviewError()
          }
          if (formTest) {
            const { bindFormTestLink } = await import('@/lib/form-test-link.server')
            await bindFormTestLink(supabase as any, formTest.linkId, quote.id)
          }
          if (sparky && idempotencyKey) {
            const { leesOpslag } = await import('@/lib/sparky/aanvraag')
            const saved = leesOpslag(answers)
            if (!saved) return conflict()
            const meta = answers as { sparky_follow_up?: SparkyFollowUp }
            const follow = meta.sparky_follow_up
            const images = follow?.images ?? []
            const test = Boolean(quote.is_test)
            // Alleen een bij ontvangst toegestane koppeling herstellen. Een oude rij
            // bewijst niet op welke host de aanvraag is gedaan of welke kopieën lukten.
            if (follow?.text && !test && quote.street && quote.house_number && quote.city && quote.postal_code) {
              const { queueBookingForward } = await import('@/lib/booking-forward.server')
              await queueBookingForward(supabase, {
                hostname: new URL(request.url).hostname, isTest: test,
                quoteRequestId: quote.id, idempotencyKey, name: quote.name, phone: quote.phone,
                email: quote.email, postalCode: quote.postal_code, sparky: saved,
                address: { straat: quote.street, huisnummer: quote.house_number, plaats: quote.city },
                photoCount: quote.attachment_paths.length, savedText: follow.text,
              }, process.env, { imagePaths: images, emails: [
                { kind: 'owner_email' }, ...(quote.email ? [{ kind: 'customer_email' as const }] : []),
              ] })
            }
            await recoverFollowUp(supabase, quote.id, quote.email, test, images)
          } else {
            await recoverFollowUp(supabase, quote.id, formTest ? null : data.email, Boolean(formTest))
          }
          return Response.json({ success: true, id: quote.id, duplicate: true })
        }
        if (existing) return retry(existing)
        if (draft.files.some(file => file.linkedTo)) {
          // De andere poging kan tussen de eerste lezing en de fotocontrole klaar zijn.
          const winner = sparky && idempotencyKey ? (await lookup(idempotencyKey)).data : null
          return winner ? retry(winner) : invalidFiles()
        }
        const usableMeterCabinetPhoto = meterCabinetPhoto && meterCabinetAllowed && meterCabinetPhoto.size <= MAX_ATTACHMENT_BYTES && ALLOWED_MIME.has(meterCabinetPhoto.type)
          ? meterCabinetPhoto
          : null

        // Validate & upload attachments (magic-byte check)
        const requestId = crypto.randomUUID()
        const uploadedPaths: string[] = []
        const leadImagePaths: string[] = []
        const attachmentLinks: Array<{ url: string; filename: string }> = []


        const uploadFiles = [...files, ...(usableMeterCabinetPhoto ? [usableMeterCabinetPhoto] : [])]
        for (let i = 0; i < uploadFiles.length; i++) {
          const f = uploadFiles[i]
          const isMeterCabinet = f === usableMeterCabinetPhoto
          const buf = new Uint8Array(await f.arrayBuffer())
          const detected = detectImageMime(buf)
          if (!detected) {
            if (isMeterCabinet) continue
            return jsonError(400, `File "${f.name}" is not a valid image`)
          }
          const ext = extForMime(detected)
          const safeName = f.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 60)
          const objectPath = `${isMeterCabinet ? 'meter-cabinet' : new Date().toISOString().slice(0, 10)}/${requestId}/${i + 1}-${safeName}.${ext}`

          const { error: uploadError } = await supabase.storage
            .from('quote-attachments')
            .upload(objectPath, buf, {
              contentType: detected,
              upsert: false,
            })
          if (uploadError) {
            console.error('Attachment upload failed', uploadError)
            if (isMeterCabinet) continue
            return jsonError(500, 'Attachment upload failed')
          }
          uploadedPaths.push(objectPath)

          // Kopie in de leadbucket, zodat de monteur de foto's in Telegram ziet.
          // Ook HEIC/HEIF gaat mee: die wordt als bestand naar Telegram gestuurd.
          {
            const { error: leadUploadError } = await supabase.storage
              .from('lead-attachments')
              .upload(objectPath, buf, { contentType: detected, upsert: false })
            if (leadUploadError) {
              console.error('Lead attachment upload failed', leadUploadError)
            } else {
              leadImagePaths.push(objectPath)
            }
          }


          const { data: signed } = await supabase.storage
            .from('quote-attachments')
            .createSignedUrl(objectPath, 60 * 60 * 24 * 7) // 7 days
          if (signed?.signedUrl) {
            attachmentLinks.push({ url: signed.signedUrl, filename: safeName })
          }
        }

        const attachmentCategories = draft.files.map(file => file.category)
        // Foto's uit Sparky staan al in de beveiligde opslag. De monteur ziet ze via de leadbucket,
        // kantoor via de link in de mail. Lukt een kopie niet, dan gaat de aanvraag gewoon door.
        if (sparky) {
          await Promise.all(draft.files.map(async (file) => {
            const path = attachmentStoragePath(attachmentDraftId, file.id, file.mime)
            uploadedPaths.push(path)
            if (reviewReason || file.mime === 'application/pdf') return
            const { data: blob, error } = await supabase.storage.from('quote-attachments').download(path)
            if (error || !blob) return console.error('Sparky photo copy failed', error?.message)
            const { error: copyError } = await supabase.storage
              .from('lead-attachments')
              .upload(path, new Uint8Array(await blob.arrayBuffer()), { contentType: file.mime, upsert: true })
            if (copyError) console.error('Sparky photo copy failed', copyError.message)
            else leadImagePaths.push(path)
          }))
        }
        const followUpItems = perilexSnapshot
          ? requiredFollowUpItems({
              route: perilexSnapshot.route,
              intent: perilexAnswers?.intent ?? null,
              categories: attachmentCategories,
            })
          : []

        // Vingerafdruk van de browser: reist mee naar het dossier zodat een
        // latere intrekking deze aanvraag ook echt kan bereiken.
        const { visitorHashFrom, recordFormConsent, missingConsentColumn, consentForStorage } = await import('@/lib/ads-consent.server')
        await recordFormConsent(data)
        const adVisitorHash = await visitorHashFrom(data.adVisitorToken ?? null)
        const adConsent = await consentForStorage(supabase, adVisitorHash)
        if (sparkyStored && !reviewReason) {
          sparkyFollowUp = { images: leadImagePaths }
          try {
            const { bookingForwardConfig, sparkyForwardText } = await import('@/lib/booking-forward.server')
            const { isProductionHost } = await import('@/lib/turnstile-policy')
            if (!formTest && isProductionHost(new URL(request.url).hostname) &&
                bookingForwardConfig(process.env, 'sparky').enabled) {
              sparkyFollowUp.text = sparkyForwardText(sparkyStored, uploadedPaths.length)
            }
          } catch {
            // Een fout in de koppeling mag de gewone opslag en opvolging nooit blokkeren.
            console.error('Sparky Booking preparation skipped')
          }
        }
        // Pas na de duplicaatcontrole. PDOK volgt alleen voor de winnaar van de insert.
        if (
          !groupBooking &&
          !sparky &&
          !reviewReason &&
          !formTest &&
          idempotencyKey &&
          process.env.BOOKING_FORMS_FORWARD_ENABLED === "true"
        ) {
          try {
            const { bookingForwardConfig, BOOKING_FORWARD_ROUTE } =
              await import("@/lib/booking-forward.server");
            const { isProductionHost } = await import("@/lib/turnstile-policy");
            if (
              perilexSnapshot?.route !== BOOKING_FORWARD_ROUTE &&
              isProductionHost(new URL(request.url).hostname) &&
              bookingForwardConfig(process.env, "forms").enabled
            ) {
              const { prepareForm } = await import("@/lib/forms-forward.server");
              websiteForm = prepareForm(
                data,
                form,
                perilexSnapshot,
                perilexBookingRaw,
                process.env.BOOKING_FORMS_FORWARD_URGENT_ENABLED === "true",
              );
            }
          } catch {
            console.error("Website Booking preparation skipped");
          }
        }
        const quoteRow = {
            name: data.name,
            phone: data.phone,
            email: data.email,
            postal_code: data.postalCode,
            street: groupBooking?.street ?? perilexAddress?.street ?? sparky?.adres.straat ?? null,
            house_number: groupBooking?.houseNumber ?? perilexAddress?.houseNumber ?? sparky?.adres.huisnummer ?? null,
            city: groupBooking?.city ?? perilexAddress?.city ?? sparky?.adres.plaats ?? null,
            job_type: data.jobType,
            message: data.message ?? null,
            locale: data.locale,
            source_path: data.sourcePath ?? null,
            gclid: adConsent === 'granted' ? data.gclid ?? null : null,
            gbraid: adConsent === 'granted' ? data.gbraid ?? null : null,
            wbraid: adConsent === 'granted' ? data.wbraid ?? null : null,
            // De werkelijke cookiekeuze reist mee naar het dossier; ontbreekt
            // hij, dan blijft de toestemming onbekend.
            ad_consent_ad_user_data: adConsent,
            appointment_date: data.appointmentDate ?? null,
            appointment_slot: data.appointmentSlot ?? null,
            appointment_note: data.appointmentNote ?? null,
            attachment_paths: uploadedPaths,
            user_agent: request.headers.get('user-agent')?.slice(0, 500) ?? null,
            ip_hash: ipHash,
            booking_service: bookingServiceId,
            booking_intent: bookingIntentId,
            booking_route: groupBooking?.photoReview ?? perilexSnapshot?.route ?? sparky?.werkbon.getoond.route ?? null,
            price_status: priceSnapshot?.status ?? perilexSnapshot?.status ?? null,
            // Stabiele codes, nooit vertaalde UI-teksten.
            service_answers: {
              ...(perilexAnswers ?? {}),
              ...(websiteForm ? { website_form: websiteForm.source } : {}),
              // Losse keuzevelden van de groepenkast-aanvraag; de lead leest ze
              // hieruit, zodat de monteur geen lap tekst krijgt.
              ...(groupFields ? { groepenkast: groupFields } : {}),
              ...(reviewReason ? { sparky_review: reviewReason } : {}),
              ...(sparkyFollowUp ? { sparky_follow_up: sparkyFollowUp } : {}),
              ...(sparkyStored ? { sparky: sparkyStored } : {}),
              ...(perilexSnapshot
                ? {
                    required_follow_up_items: followUpItems,
                    attachment_categories: attachmentCategories,
                    attachment_count: attachmentCategories.length,
                  }
                : {}),
            } as never,
            // Betekenis blijft ongewijzigd: het bedrag zoals de klant het zag.
            // Groepenkast = incl. btw, Perilex = excl. btw; de volledige
            // uitsplitsing staat in `price_snapshot.money`.
            price_total_cents:
              priceSnapshot && priceSnapshot.totalEur !== null
                ? Math.round(priceSnapshot.totalEur * 100)
                : perilexSnapshot?.amountExVatCents ?? sparky?.werkbon.getoond.prijs?.totaalCenten ?? null,
            price_snapshot: ((priceSnapshot ?? perilexSnapshot) ?? null) as never,
            catalog_version: priceSnapshot || perilexSnapshot ? priceCatalogVersionFor(bookingServiceId ?? 'groepenkast') : null,
            postal_area: postalAreaOf(data.postalCode),
            idempotency_key: idempotencyKey,
            request_hash: requestHash,
            ...(reviewReason ? { notification_status: 'spam_review' } : {}),
            ...(adVisitorHash ? { ad_visitor_hash: adVisitorHash } : {}),
            // Alleen na een geldige, gereserveerde beheerderstestlink.
            ...(formTest ? { is_test: true } : {}),
        }
        let { data: inserted, error: insertError } = await supabase
          .from('quote_requests')
          .insert(quoteRow as never)
          .select('id, created_at')
          .single()
        if (missingConsentColumn(insertError) && adVisitorHash) {
          // Omgeving zonder de voorbereide uitbreiding: de aanvraag zelf gaat
          // altijd voor, dus dan zonder vingerafdruk opslaan.
          const { ad_visitor_hash: _drop, ...rest } = quoteRow as Record<string, unknown>
          ;({ data: inserted, error: insertError } = await supabase
            .from('quote_requests')
            .insert({ ...rest, gclid: null, gbraid: null, wbraid: null, ad_consent_ad_user_data: null } as never)
            .select('id, created_at')
            .single())
        }

        if (insertError) {
          // 23505 = unieke sleutel: een gelijktijdige tweede poging met dezelfde
          // idempotentiesleutel. Geef dezelfde aanvraag terug in plaats van een
          // duplicaat aan te maken.
          if (insertError.code === '23505' && idempotencyKey) {
            const winner = (await lookup(idempotencyKey)).data
            if (winner) return retry(winner)
          }
          if (reviewReason) return reviewError()
          console.error('Failed to insert quote_request', insertError)
          if (formTest) return jsonError(503, 'Testaanvraag niet opgeslagen (testmarkering niet beschikbaar).')
          return jsonError(500, 'Failed to save request')
        }
        if (!inserted) return jsonError(500, 'Failed to save request')
        if (formTest) {
          const { bindFormTestLink } = await import('@/lib/form-test-link.server')
          await bindFormTestLink(supabase as any, formTest.linkId, inserted.id)
        }

        // De bijlagen horen bij de aanvraag: lukt het koppelen niet, dan meldt
        // de pagina géén geslaagde aanvraag. Een nieuwe poging draagt dezelfde
        // idempotentiesleutel, komt op dezelfde aanvraag uit en maakt de
        // koppeling alsnog af — nooit een dubbele aanvraag, nooit een
        // medewerker zonder bestanden.
        if (!await linkFiles(inserted.id)) return attachmentError()
        if (reviewReason) return finishReview({ ...quoteRow, id: inserted.id, email: data.email ?? null, postal_code: data.postalCode ?? null }, reviewReason)

        // -------------------------------------------------------------------
        // Opvolging via een duurzame wachtrij. De aanvraag staat al veilig
        // opgeslagen; e-mails en de interne lead worden als aparte taken
        // vastgelegd. Mislukt er één, dan herstelt de retry-hook precies die
        // taak, zonder dubbele lead of dubbele melding.
        // -------------------------------------------------------------------
        const { enqueueNotifications, runNotificationsForRequest, runBookingForwardForRequest } =
          await import("@/lib/notifications.server");
        // Testaanvraag: alleen het interne dossier (met testmarkering); geen
        // eigenaars- of klantmail.
        const channel = await forwardToBooking(inserted.id, leadImagePaths);
        if (channel !== "queued") {
          await enqueueNotifications(supabase, inserted.id, [
            { kind: "internal_lead", payload: { imagePaths: leadImagePaths } },
            ...emails,
          ]);
        }
        const runFollowUp = async () => {
          try {
            await runNotificationsForRequest(supabase, inserted.id);
          } catch {
            console.error("Notification run failed; queued for retry", inserted.id);
          }
          if (channel === "queued") {
            await runBookingForwardForRequest(supabase, inserted.id);
          }
        };
        // Nitro geeft de gebonden Cloudflare waitUntil mee op het Request-object.
        const edgeRequest = request as Request & { waitUntil?: (promise: Promise<void>) => void };
        const followUp = runFollowUp();
        if (channel === "queued" && typeof edgeRequest.waitUntil === "function") {
          try {
            edgeRequest.waitUntil(followUp);
          } catch {
            await followUp;
          }
        } else {
          await followUp;
        }

        return Response.json({ success: true, id: inserted.id })


      },
    },
  },
})
