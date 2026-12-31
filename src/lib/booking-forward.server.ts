import {
  headings,
  perilexFormRoutes,
  resolveAddress,
  type PreparedForm,
} from "./forms-forward.server";
import type { GroupBooking, GroupBookingFields } from "./groepenkast";
import type { SparkyAdres, SparkyOpslag } from './sparky/aanvraag'
import { DIENSTEN } from './sparky/diensten'
import { leesAntwoord, naamVan, ROUTE } from './sparky/werkbon'
import type { SupabaseClient } from '@supabase/supabase-js'
import { z } from 'zod'

import type { Database } from '@/integrations/supabase/types'
import type { PerilexAnswers } from '@/lib/booking/perilex-routing'
import { isProductionHost } from '@/lib/turnstile-policy'

/**
 * Doorzetten van een opgeslagen Sparky- of standaard Perilex-aanvraag naar VoltFix Booking.
 *
 * Contract: docs/RELEASE.md van het Booking-project ("Website handoff").
 * - Alleen server-naar-server, nooit vanuit de browser.
 * - Standaard Perilex gebruikt de eigen route. De overige formulieren gebruiken sparky-v1.
 * - Standaard UIT: zonder expliciete schakelaar, geldig adres en gedeeld
 *   geheim wordt er niets klaargezet en niets verstuurd.
 * - Alleen tekstvelden uit het contract; nooit bestanden, foto's, klik-id's,
 *   toestemmingsgegevens of de anti-spamtoken.
 * - Een mislukte doorzetting raakt de aanvraag van de klant nooit: het
 *   dossier en de bestaande e-mails staan er los van. Telegram is de terugval.
 * - Booking bevestigt alleen ontvangst. Dit is nooit een afspraak.
 */

export const BOOKING_FORWARD_KIND = 'booking_forward' as const
export const BOOKING_FORWARD_ROUTE = 'fixed_existing_standard' as const
const INTAKE_PATH = '/api/public/web-intake/perilex'
const DEFAULT_TIMEOUT_MS = 4000

/** Definitief mislukt: opnieuw proberen verandert de uitkomst niet. */
export class BookingForwardTerminalError extends Error {
  readonly terminal = true
}

export type BookingForwardConfig =
  | { enabled: true; url: string; secret: string }
  | { enabled: false; reason: 'switch_off' | 'test_mode' | 'secret_missing' | 'url_invalid' }

/**
 * Leest de configuratie. Alles moet kloppen, anders staat de koppeling uit:
 * - BOOKING_{PERILEX,SPARKY}_FORWARD_ENABLED is exact "true"
 * - WEB_INTAKE_SECRET heeft minimaal 32 tekens (zelfde waarde als in Booking)
 * - BOOKING_{PERILEX,SPARKY}_FORWARD_URL is een https-adres dat exact op het
 *   contractpad eindigt, zonder inloggegevens, zoekdeel of anker
 * - de backoffice-testmodus staat uit
 */
export function bookingForwardConfig(
  env: Record<string, string | undefined>,
  service: "forms" | "groepenkast" | "sparky" | "perilex" = "perilex",
): BookingForwardConfig {
  const prefix = 'BOOKING_' + service.toUpperCase() + '_FORWARD_'
  const path = service !== "perilex" ? "/api/public/web-intake/sparky" : INTAKE_PATH;
  if (env[prefix + 'ENABLED'] !== 'true') return { enabled: false, reason: 'switch_off' }
  if (env['VOLTFIX_TEST_MODE'] === 'true') return { enabled: false, reason: 'test_mode' }
  const secret = env['WEB_INTAKE_SECRET'] ?? ''
  if (secret.length < 32) return { enabled: false, reason: 'secret_missing' }
  let url: URL
  try {
    url = new URL(
      env[service !== "perilex" ? "BOOKING_SPARKY_FORWARD_URL" : prefix + "URL"] ?? "",
    );
  } catch {
    return { enabled: false, reason: 'url_invalid' }
  }
  if (url.protocol !== 'https:' || url.pathname !== path || url.search || url.hash || url.username || url.password) {
    return { enabled: false, reason: 'url_invalid' }
  }
  return { enabled: true, url: url.href, secret }
}

/* -------------------------------------------------------------------------- */
/* Velden volgens het contract                                                 */
/* -------------------------------------------------------------------------- */

// Spiegel van wat Booking accepteert. Wijkt een aanvraag hiervan af, dan wordt
// hij niet doorgezet (Booking zou hem toch weigeren) en blijft hij bij kantoor.
const planningMirror = z.object({
  schemaVersion: z.number().int().min(1).max(9).optional(),
  mode: z.literal('preference').optional(),
  kind: z.enum(['flexible', 'specific_date', 'asap']),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  daypart: z.enum(['morning', 'afternoon', 'any']).nullable().optional(),
})
const bookingMirror = z.object({
  postalCode: z.string().trim().regex(/^[1-9]\d{3}\s?[A-Za-z]{2}$/),
  houseNumber: z.string().trim().min(1).max(12),
  street: z.string().trim().min(2).max(120),
  city: z.string().trim().min(2).max(80),
  customerNote: z.string().trim().max(1000).optional(),
  callbackRequested: z.boolean().optional(),
  photoCount: z.number().int().min(0).max(20).optional(),
  planning: planningMirror.optional(),
})
const formMirror = z.object({
  name: z.string().trim().min(2).max(120),
  phone: z.string().trim().regex(/^[0-9+()\s-]{8,20}$/),
  email: z.string().trim().max(200).refine((v) => v === '' || z.string().email().safeParse(v).success),
  sourcePath: z.string().max(200),
  jobType: z.string().max(120),
  message: z.string().max(4000),
  idempotencyKey: z.string().regex(/^[A-Za-z0-9_-]{8,100}$/),
  catalogVersion: z.string().min(1).max(120),
  perilexBooking: z.string().min(2).max(8000),
})

export type BookingForwardInput = {
  /** Hostnaam waarop de aanvraag binnenkwam; alleen de live site zet door. */
  hostname: string
  /** Aanvraag via een beheerderstestlink. */
  isTest: boolean
  /** Route zoals de server hem zelf heeft berekend. */
  route: string | null
  quoteRequestId: string
  idempotencyKey: string | null
  name: string
  phone: string
  email: string | null
  postalCode: string | null
  locale: 'nl' | 'en'
  sourcePath: string | null
  jobType: string
  message: string | null
  catalogVersion: string
  /** Genormaliseerde antwoorden (alleen bekende codes). */
  answers: PerilexAnswers
  /** De ontlede `perilexBooking`-inhoud van het formulier. */
  rawBooking: unknown
}

export type BookingForwardFields =
  | { ok: true; fields: Record<string, string> }
  | { ok: false; reason: 'not_production_host' | 'test_request' | 'not_standard_route' | 'contract_mismatch' }

const str = (value: unknown): string => (typeof value === 'string' ? value : '')

/**
 * Bouwt exact de tekstvelden uit het contract, in de volgorde van het
 * websiteformulier. Onbekende sleutels uit de browser gaan nooit mee.
 */
export function buildBookingForwardFields(input: BookingForwardInput): BookingForwardFields {
  if (!isProductionHost(input.hostname)) return { ok: false, reason: 'not_production_host' }
  if (input.isTest) return { ok: false, reason: 'test_request' }
  if (input.route !== BOOKING_FORWARD_ROUTE) return { ok: false, reason: 'not_standard_route' }

  const raw = (input.rawBooking && typeof input.rawBooking === 'object' ? input.rawBooking : {}) as Record<string, unknown>
  const planningRaw = raw['planning']
  const planning =
    planningRaw && typeof planningRaw === 'object'
      ? (() => {
          const p = planningRaw as Record<string, unknown>
          return {
            schemaVersion: p['schemaVersion'],
            mode: p['mode'],
            kind: p['kind'],
            date: p['date'],
            daypart: p['daypart'],
          }
        })()
      : undefined
  const picked = {
    postalCode: str(raw['postalCode']),
    houseNumber: str(raw['houseNumber']),
    street: str(raw['street']),
    city: str(raw['city']),
    ...(typeof raw['customerNote'] === 'string' ? { customerNote: raw['customerNote'] } : {}),
    ...(typeof raw['callbackRequested'] === 'boolean' ? { callbackRequested: raw['callbackRequested'] } : {}),
    ...(typeof raw['photoCount'] === 'number' ? { photoCount: raw['photoCount'] } : {}),
    ...(planning ? { planning } : {}),
  }
  if (!bookingMirror.safeParse(picked).success) return { ok: false, reason: 'contract_mismatch' }

  const fields: Record<string, string> = {
    name: input.name,
    phone: input.phone,
    email: input.email ?? '',
    postalCode: input.postalCode ?? '',
    hp: '',
    locale: input.locale,
    sourcePath: input.sourcePath ?? '',
    jobType: input.jobType,
    bookingService: 'perilex',
    message: input.message ?? '',
    perilexBooking: JSON.stringify({ answers: input.answers, ...picked }),
    idempotencyKey: input.idempotencyKey ?? `web-${input.quoteRequestId}`,
    catalogVersion: input.catalogVersion,
  }
  if (!formMirror.safeParse(fields).success) return { ok: false, reason: 'contract_mismatch' }
  return { ok: true, fields }
}

export type SparkyForwardInput = Pick<BookingForwardInput,
  'hostname' | 'isTest' | 'quoteRequestId' | 'name' | 'phone' | 'email'
> & {
  idempotencyKey: string
  postalCode: string
  sparky: SparkyOpslag
  address: SparkyAdres
  photoCount: number
  savedText?: ReturnType<typeof sparkyForwardText>
}

type GroupInput = Omit<SparkyForwardInput, "sparky" | "address" | "savedText" | "postalCode"> & {
  group: Pick<
    GroupBooking,
    | "photoReview"
    | "planning"
    | "street"
    | "houseNumber"
    | "city"
    | "postalCode"
    | "extraGroups"
    | "customerNote"
  >;
  choices: Pick<GroupBookingFields, "packageName" | "options" | "totalPriceCents">;
  locale: "nl" | "en";
};

const groupRoute = (route: unknown) =>
  route === "survey" ? "schouw" : route === "photo" || route === "later" ? "fotobeoordeling" : null;

export function buildGroupFields(input: GroupInput): BookingForwardFields {
  if (!isProductionHost(input.hostname)) return { ok: false, reason: "not_production_host" };
  if (input.isTest) return { ok: false, reason: "test_request" };
  const {
    group: g,
    choices,
    photoCount,
    quoteRequestId,
    idempotencyKey,
    locale,
    name,
    phone,
  } = input;
  const email = input.email ?? "";
  const shownRoute = groupRoute(g.photoReview);
  const { planning, postalCode, houseNumber, street, city } = g;
  const date = planning.kind === "specific_date" ? planning.date : "";
  const cents = choices.totalPriceCents;
  if (
    !shownRoute ||
    date === null ||
    photoCount > 20 ||
    !z.string().uuid().safeParse(quoteRequestId).success ||
    !formMirror
      .pick({ name: true, phone: true, email: true, idempotencyKey: true })
      .safeParse({ name, phone, email, idempotencyKey }).success
  )
    return { ok: false, reason: "contract_mismatch" };
  const summary = [
    "Aanvraag via het groepenkastformulier",
    "Pakket: " + (choices.packageName ?? "nog te bepalen"),
    "Extra groepen: " + g.extraGroups,
    "Opties: " + (choices.options.map((o) => o.label).join(", ") || "geen"),
    "Richtprijs: " +
      (cents === null ? "nog te bepalen" : "€ " + (cents / 100).toFixed(2).replace(".", ",")),
    "Foto’s: " + photoCount,
    g.photoReview === "later" && "Foto volgt later",
    date && planning.daypart === "morning" && "Voorkeur: ochtend",
    date && planning.daypart === "afternoon" && "Voorkeur: middag",
  ]
    .filter(Boolean)
    .join("\n");
  const fields = {
    contract: "sparky-v1",
    quoteRequestId,
    idempotencyKey,
    locale,
    sparkyService: "groepenkast",
    shownRoute,
    shownPriceKind: cents === null ? "" : "richtprijs",
    shownPriceInclVatCents: String(cents ?? ""),
    urgent: "false",
    preferenceKind: date ? "datum" : planning.kind === "asap" ? "zsm" : "later",
    preferenceDate: date,
    preferenceBlock: date ? "overdag" : "",
    confirmVia: email ? "email" : "phone",
    name,
    phone,
    email,
    postalCode,
    houseNumber,
    street,
    city,
    summary: beperkt(summary),
    customerNote: beperkt(g.customerNote),
    photoCount: String(photoCount),
    hasBoxDesign: "false",
  };
  if (Object.values(fields).some((v) => v.includes("\0")))
    return { ok: false, reason: "contract_mismatch" };
  return { ok: true, fields };
}

type FormInput = Omit<GroupInput, "group" | "choices"> & { form: PreparedForm };

export async function buildFormFields(input: FormInput): Promise<BookingForwardFields> {
  const {
    hostname,
    isTest,
    form,
    name,
    phone,
    locale,
    idempotencyKey,
    quoteRequestId,
    photoCount,
  } = input;
  if (!isProductionHost(hostname)) return { ok: false, reason: "not_production_host" };
  if (isTest) return { ok: false, reason: "test_request" };
  const email = input.email ?? "";
  const mismatch = { ok: false, reason: "contract_mismatch" } as const;
  if (
    photoCount > 20 ||
    !z.string().uuid().safeParse(quoteRequestId).success ||
    !formMirror
      .pick({ name: true, phone: true, email: true, idempotencyKey: true })
      .safeParse({ name, phone, email, idempotencyKey }).success
  )
    return mismatch;
  const { postalCode, houseNumber, source, detail } = form;
  const location = form.location ?? (await resolveAddress(postalCode, houseNumber));
  if (!location) return mismatch;
  const fields = {
    ...form.fields,
    contract: "sparky-v1",
    quoteRequestId,
    idempotencyKey,
    locale,
    name,
    phone,
    email,
    confirmVia: email ? "email" : "phone",
    postalCode,
    houseNumber,
    street: location.street,
    city: location.city,
    summary: [headings[source], "Klus: " + detail, "Foto’s: " + photoCount].join("\n"),
    customerNote: beperkt(form.fields.customerNote),
    photoCount: String(photoCount),
    hasBoxDesign: "false",
  };
  return Object.values(fields).some((v) => v.includes("\0")) ? mismatch : { ok: true, fields };
}

function beperkt(tekst: string) {
  const einde = '\n(Ingekort, het volledige dossier staat op de website.)'
  return tekst.length <= 2000 ? tekst : tekst.slice(0, 2000 - einde.length).replace(/[\uD800-\uDBFF]$/, '') + einde
}

// Vries ook de vraaglabels in: die kunnen bij een latere poging gewijzigd zijn.
export function sparkyForwardText({ werkbon: w }: SparkyOpslag, photoCount: number) {
  const { getoond: { route }, groepenkastV1: kast } = w
  const def = DIENSTEN[w.dienst]
  const regels = ['Aanvraag via Sparky', 'Dienst: ' + (w.dienst === 'storing' ? 'Storing' : def.naam.nl)]
  const notities: string[] = []
  // Letterlijk wat de klant typte. Kantoor heeft de contactgegevens al en een monteur leest dit pas na het aannemen.
  function note(label: string, waarde?: string) {
    if (waarde?.trim()) notities.push(label + ': ' + waarde.replaceAll('\0', ' ').trim())
  }
  // Het merk staat achter in een vrije opmerking. Vooraan in de samenvatting valt het nooit weg.
  const merk = kast?.opmerking.match(/Merk: (?:Eaton|Hager), €\s?\d+ extra/)?.[0]
  if (merk) regels.push(merk)
  // Uitsluitend gevalideerde opties weergeven. Verwijder eigen tekst vóór het opmaken.
  for (const vraag of def.vragen) {
    let a = w.antwoorden[vraag.code]
    if (!a || a.soort === 'foto') continue
    const label = naamVan(vraag).nl
    if (a.soort === 'tekst' || a.soort === 'keuze') {
      note(label, a.tekst)
      if (a.soort === 'tekst') continue
      a = { soort: 'keuze', code: a.code }
    }
    if (a.soort === 'huis') {
      for (const plek of a.plekken) note(label, plek.anders)
      a = { ...a, plekken: a.plekken.map(p => ({ ...p, anders: '' })) }
    }
    regels.push(label + ': ' + leesAntwoord(vraag, a, 'nl'))
  }
  for (const optie of def.extras?.opties ?? [])
    if (w.extras.includes(optie.code)) regels.push('Extra: ' + optie.naam.nl)
  regels.push("Foto's en tekeningen: " + (photoCount || 'Geen'), 'Vervolg: ' + ROUTE[route])
  note('Eigen woorden', w.eigenWoorden)
  note('Opmerking', kast?.opmerking)
  if (kast) {
    const apparaten = kast.route === 'zelf' ? kast.plan.devices : [...kast.existing ?? [], ...kast.now ?? [], ...kast.later ?? []]
    for (const d of apparaten) {
      note('Apparaat', d.name)
      note('Model', d.model)
      note('Toelichting', d.detail)
      note('Laden', d.charge)
    }
  }
  return { summary: beperkt(regels.join('\n')), customerNote: beperkt(notities.join('\n')) }
}

export function buildSparkyFields(input: SparkyForwardInput): BookingForwardFields {
  if (!isProductionHost(input.hostname)) return { ok: false, reason: 'not_production_host' }
  if (input.isTest) return { ok: false, reason: 'test_request' }
  if (!bookingMirror.shape.postalCode.safeParse(input.postalCode).success || input.photoCount > 20)
    return { ok: false, reason: 'contract_mismatch' }
  const { werkbon: w, spoed } = input.sparky
  const { voorkeur: v, getoond: { prijs, route }, groepenkastV1: kast } = w
  const text = input.savedText ?? sparkyForwardText(input.sparky, input.photoCount)
  return { ok: true, fields: {
    contract: 'sparky-v1', quoteRequestId: input.quoteRequestId, idempotencyKey: input.idempotencyKey,
    locale: w.taal, sparkyService: w.dienst, shownRoute: route,
    shownPriceKind: prijs?.vorm ?? '', shownPriceInclVatCents: String(prijs?.totaalCenten ?? ''),
    urgent: String(spoed), preferenceKind: v.soort, preferenceDate: v.soort === 'datum' ? v.datum : '',
    preferenceBlock: v.soort === 'datum' ? v.blok : '',
    confirmVia: w.whatsapp ? (input.email ? 'whatsapp_email' : 'whatsapp') : (input.email ? 'email' : 'phone'),
    name: input.name, phone: input.phone, email: input.email ?? '', postalCode: input.postalCode,
    houseNumber: input.address.huisnummer, street: input.address.straat, city: input.address.plaats,
    summary: text.summary, customerNote: text.customerNote,
    photoCount: String(input.photoCount), hasBoxDesign: String(kast?.route === 'zelf' && Boolean(kast.plan)),
  } }
}

/* -------------------------------------------------------------------------- */
/* Ondertekening (HMAC volgens het contract)                                   */
/* -------------------------------------------------------------------------- */

const hex = (buf: ArrayBuffer) => Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('')

/** sha256 over alle velden, gesorteerd op naam: geen veld kan ongemerkt wijzigen. */
export async function bookingForwardDigest(fields: Record<string, string>): Promise<string> {
  const canonical = JSON.stringify(Object.keys(fields).sort().map((k) => [k, fields[k]]))
  return hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(canonical)))
}

export async function signBookingForward(secret: string, timestamp: string, fields: Record<string, string>): Promise<string> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const digest = await bookingForwardDigest(fields)
  return hex(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${timestamp}.${digest}`)))
}

/* -------------------------------------------------------------------------- */
/* Verzenden                                                                   */
/* -------------------------------------------------------------------------- */

export type BookingForwardOutcome =
  | { kind: 'stored'; reference: string; replay: boolean }
  /** Tijdelijk: later opnieuw proberen (begrensd door de wachtrij). */
  | { kind: 'retry'; reason: string }
  /** Definitief: dezelfde inhoud wordt nooit geaccepteerd. */
  | { kind: 'terminal'; reason: string }

export async function deliverBookingForward(
  config: { url: string; secret: string },
  fields: Record<string, string>,
  opts: { fetchImpl?: typeof fetch; now?: () => number; timeoutMs?: number } = {},
): Promise<BookingForwardOutcome> {
  const doFetch = opts.fetchImpl ?? fetch
  const timestamp = String((opts.now ?? Date.now)())
  const signature = await signBookingForward(config.secret, timestamp, fields)
  let res: Response
  try {
    res = await doFetch(config.url, {
      method: 'POST',
      // Nooit een doorverwijzing volgen: de ondertekende inhoud gaat alleen
      // naar het ingestelde adres.
      redirect: 'manual',
      headers: {
        'content-type': 'application/x-www-form-urlencoded;charset=UTF-8',
        'x-vf-intake-timestamp': timestamp,
        'x-vf-intake-signature': signature,
      },
      body: new URLSearchParams(fields).toString(),
      signal: AbortSignal.timeout(opts.timeoutMs ?? DEFAULT_TIMEOUT_MS),
    })
  } catch {
    return { kind: 'retry', reason: 'network' }
  }
  const status = res.status
  if (status === 200) {
    let body: unknown = null
    try {
      body = await res.json()
    } catch {
      return { kind: 'retry', reason: 'bad_response' }
    }
    const b = (body ?? {}) as { success?: unknown; id?: unknown; replay?: unknown }
    if (b.success === true && typeof b.id === 'string' && b.id.length > 0 && b.id.length <= 100) {
      return { kind: 'stored', reference: b.id, replay: b.replay === true }
    }
    return { kind: 'retry', reason: 'bad_response' }
  }
  if (status === 408 || (status > 200 && status < 300))
    return { kind: "retry", reason: "bad_response" };
  // Bij Sparky blijft iedere 5xx onzeker. Bij Perilex: 503 = ingang dicht of prijsverschil; 401 = sleutel of klok; 429/5xx = tijdelijk.
  if (status === 503 && fields.contract !== 'sparky-v1') return { kind: "terminal", reason: "http_503" };
  if (status === 401 || status === 429 || status >= 500)
    return { kind: "retry", reason: `http_${status}` };
  if (status === 0 || (status >= 300 && status < 400)) return { kind: 'terminal', reason: 'redirect' }
  // 400 = inhoud geweigerd, 409 = zelfde sleutel met andere inhoud, overig 4xx.
  return { kind: 'terminal', reason: `http_${status}` }
}

/* -------------------------------------------------------------------------- */
/* Wachtrij                                                                    */
/* -------------------------------------------------------------------------- */

/**
 * Zet de doorzetting klaar; de herstelhook verstuurt hem. Gooit nooit: de aanvraag
 * van de klant is op dit moment al opgeslagen.
 * Staat de koppeling uit, dan wordt er niets klaargezet (dus ook niets
 * achteraf verstuurd wanneer de koppeling later aangaat).
 */
export async function queueBookingForward(
  supabase: SupabaseClient<Database>,
  input: BookingForwardInput | SparkyForwardInput | GroupInput | FormInput,
  env: Record<string, string | undefined> = process.env,
  followUp?: { imagePaths: string[]; emails: Array<{ kind: "owner_email" | "customer_email" }> },
): Promise<'queued' | 'skipped'> {
  try {
    if (
      !bookingForwardConfig(
        env,
        "form" in input
          ? "forms"
          : "group" in input
            ? "groepenkast"
            : "sparky" in input
              ? "sparky"
              : "perilex",
      ).enabled
    )
      return "skipped";
    if (
      "form" in input &&
      input.form.fields.urgent === "true" &&
      env.BOOKING_FORMS_FORWARD_URGENT_ENABLED !== "true"
    )
      return "skipped";
    const built =
      "form" in input
        ? await buildFormFields(input)
        : "group" in input
          ? buildGroupFields(input)
          : "sparky" in input
            ? buildSparkyFields(input)
            : buildBookingForwardFields(input);
    if (!built.ok) {
      if (built.reason === 'contract_mismatch') console.warn('Booking forward skipped: contract mismatch', input.quoteRequestId)
      return 'skipped'
    }
    // De unieke internal_lead-rij bevriest de kanaalkeuze, ook bij gelijktijdige
    // inzendingen. Pas na dossieropslag maakt die taak booking_forward aan.
    const { enqueueNotifications } = await import('./notifications.server')
    await enqueueNotifications(supabase, input.quoteRequestId, [
      {
        kind: "internal_lead",
        payload: { bookingFields: built.fields, imagePaths: followUp?.imagePaths ?? [] },
      },
      ...(followUp?.emails ?? []),
    ]);
    return 'queued'
  } catch {
    // Nooit klantgegevens loggen.
    console.error('Booking forward could not be queued', input.quoteRequestId)
    return 'skipped'
  }
}

/** Voert één klaargezette doorzetting uit (aangeroepen door de wachtrij). */
export async function runBookingForward(
  supabase: SupabaseClient<Database>,
  quote: { id: string; service_answers?: unknown; notification_status?: string | null; booking_service?: string | null; booking_route?: string | null; is_test?: boolean | null },
  payload: Record<string, unknown>,
  deliveryToken: string,
  timeoutMs?: number,
): Promise<void> {
  // Al opgeslagen bij Booking (afsluiten van de taak mislukte eerder): klaar.
  if (typeof payload['bookingReference'] === 'string') return
  if (typeof payload.fallbackReason === "string")
    throw new BookingForwardTerminalError(payload.fallbackReason);
  if (quote.notification_status === "spam_review")
    throw new BookingForwardTerminalError("not eligible");
  if (quote.is_test) throw new BookingForwardTerminalError('test request')
  const rawFields = payload['fields']
  if (!rawFields || typeof rawFields !== 'object' || Object.values(rawFields).some((v) => typeof v !== 'string')) {
    throw new BookingForwardTerminalError('payload missing')
  }
  const fields = rawFields as Record<string, string>
  const answers = quote.service_answers as Record<string, unknown> | null
  const sparky = fields.contract === 'sparky-v1'
  const group = sparky && !!answers?.groepenkast;
  const source = answers?.website_form;
  const form =
    source === "contact" || source === "schedule" || source === "perilex" ? source : null;
  if (sparky) {
    const perilexRoute = quote.booking_route as keyof typeof perilexFormRoutes;
    const eligible = form
      ? !group &&
        !answers?.sparky &&
        fields.summary?.split("\n", 1)[0] === headings[form] &&
        (form === "perilex"
          ? quote.booking_service === "perilex" &&
            fields.sparkyService === "perilex" &&
            Object.hasOwn(perilexFormRoutes, perilexRoute) &&
            perilexFormRoutes[perilexRoute][0] === fields.shownRoute
          : !quote.booking_service &&
            !quote.booking_route &&
            (form === "schedule"
              ? fields.shownRoute === "monteur" && fields.sparkyService === "overig"
              : fields.shownRoute === "offerte_op_afstand")) &&
        (fields.urgent === "false" || fields.urgent === "true")
      : group
        ? !answers?.sparky &&
          quote.booking_service === "groepenkast" &&
          fields.sparkyService === "groepenkast" &&
          fields.shownRoute === groupRoute(quote.booking_route) &&
          fields.urgent === "false" &&
          fields.summary?.startsWith("Aanvraag via het groepenkastformulier\n")
        : answers?.sparky && fields.shownRoute === quote.booking_route;
    if (!eligible || answers?.sparky_review || fields.quoteRequestId !== quote.id)
      throw new BookingForwardTerminalError("not eligible");
  } else if (
    fields.contract !== undefined ||
    quote.booking_service !== "perilex" ||
    quote.booking_route !== BOOKING_FORWARD_ROUTE
  ) {
    throw new BookingForwardTerminalError("not eligible");
  }
  if (
    form &&
    fields.urgent === "true" &&
    process.env.BOOKING_FORMS_FORWARD_URGENT_ENABLED !== "true"
  )
    throw new BookingForwardTerminalError("forward disabled: urgent");
  const config = bookingForwardConfig(
    process.env,
    form ? "forms" : group ? "groepenkast" : sparky ? "sparky" : "perilex",
  );
  if (!config.enabled) throw new BookingForwardTerminalError(`forward disabled: ${config.reason}`)
  // Schrijf vóór de POST onder de actieve lease. Ook na een crash moet de
  // volgende worker uitgaan van mogelijke opslag. Alleen een bevestigde
  // weigering kan de onzekerheid van deze ene poging wegnemen.
  // Ook oude taken zonder markering hebben geen bewijs van niet-opslag.
  const previouslyUncertain = payload.possiblyStored !== false;
  payload.possiblyStored = true;
  const { data: marked } = await supabase
    .from("notification_outbox")
    .update({ payload: { ...payload } as never })
    .eq("quote_request_id", quote.id)
    .eq("kind", BOOKING_FORWARD_KIND)
    .eq("delivery_token", deliveryToken)
    .select("id");
  if (!marked?.length) throw new Error("booking forward: lease unavailable");

  const outcome = await deliverBookingForward(config, fields, {
    timeoutMs,
  });
  // Bij 409 heeft Booking al een aanvraag onder deze sleutel.
  if (outcome.kind !== "stored" && !(sparky && outcome.reason === "http_503") && /^http_(4(?!09)[0-9]{2}|503)$/.test(outcome.reason)) {
    payload.possiblyStored = previouslyUncertain;
  }
  if (outcome.kind === 'retry') throw new Error(`booking forward: ${outcome.reason}`)
  if (outcome.kind === 'terminal') throw new BookingForwardTerminalError(`booking forward: ${outcome.reason}`)
  // Kopie van de klantgegevens verwijderen; alleen de Booking-referentie blijft.
  const { error } = await supabase
    .from('notification_outbox')
    .update({ payload: { bookingReference: outcome.reference, replay: outcome.replay, forwardedAt: new Date().toISOString() } as never })
    .eq('quote_request_id', quote.id)
    .eq('kind', BOOKING_FORWARD_KIND)
    .eq("delivery_token", deliveryToken);
  if (error) console.error('Booking forward stored, reference not recorded', quote.id)
}
