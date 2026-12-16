import { createHash, createHmac } from 'node:crypto'

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import recorded from '@/lib/booking/fixtures/booking-website-payload.recorded.json'
import {
  BOOKING_FORWARD_KIND,
  bookingForwardConfig,
  buildBookingForwardFields,
  deliverBookingForward,
  queueBookingForward,
  signBookingForward,
  type BookingForwardInput,
} from '@/lib/booking-forward.server'
import { normalisePerilexAnswers, recalculatePerilexPrice } from '@/lib/booking/perilex-routing'
import { processDueNotifications } from '@/lib/notifications.server'

/**
 * Doorzetten van standaard Perilex-aanvragen naar VoltFix Booking.
 *
 * Alles hier is synthetisch: de aanvragen komen uit de vastgelegde fixture
 * van het Booking-project (verzonnen persoon en adres), het geheim is een
 * testwaarde en `fetch` is vervangen. Er gaat geen verkeer naar buiten.
 */

const dispatchLead = vi.fn()
const sendEmail = vi.fn(async () => ({ sent: true }))
vi.mock('@/lib/leads-intake.server', () => ({ createAndDispatchLead: (...a: unknown[]) => dispatchLead(...a) }))
vi.mock('@/lib/email-templates/send-email', () => ({ sendTemplateEmail: (...a: unknown[]) => sendEmail(...(a as [])) }))

const SECRET = 'synthetic-test-secret-0123456789-abcdef' // geen echt geheim
const URL_OK = 'https://booking.example.test/api/public/web-intake/perilex'
const ENV_ON = {
  BOOKING_PERILEX_FORWARD_ENABLED: 'true',
  BOOKING_PERILEX_FORWARD_URL: URL_OK,
  WEB_INTAKE_SECRET: SECRET,
}
const CONTRACT_FIELDS = [
  'name', 'phone', 'email', 'postalCode', 'hp', 'locale', 'sourcePath', 'jobType',
  'bookingService', 'message', 'perilexBooking', 'idempotencyKey', 'catalogVersion',
]

type Variant = keyof typeof recorded.submissions
function recordedFields(variant: Variant, key = 'idem-key-0001'): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [name, value] of recorded.submissions[variant].fields) {
    if (name !== undefined && value !== undefined) out[name] = value === '{idempotencyKey}' ? key : value
  }
  return out
}
/** Zelfde stappen als de aanvraagroute: antwoorden normaliseren, route server-side afleiden. */
function inputFrom(variant: Variant, over: Partial<BookingForwardInput> = {}): BookingForwardInput {
  const f = recordedFields(variant)
  const rawBooking = JSON.parse(f['perilexBooking'] ?? '{}') as { answers?: unknown }
  const answers = normalisePerilexAnswers(rawBooking.answers as never)
  return {
    hostname: 'www.voltfix.nl',
    isTest: false,
    route: recalculatePerilexPrice(answers).route,
    quoteRequestId: '11111111-2222-4333-8444-555555555555',
    idempotencyKey: f['idempotencyKey'] ?? null,
    name: f['name'] ?? '',
    phone: f['phone'] ?? '',
    email: f['email'] ?? null,
    postalCode: f['postalCode'] ?? null,
    locale: f['locale'] === 'en' ? 'en' : 'nl',
    sourcePath: f['sourcePath'] ?? null,
    jobType: f['jobType'] ?? '',
    message: f['message'] ?? null,
    catalogVersion: f['catalogVersion'] ?? '',
    answers,
    rawBooking,
    ...over,
  }
}

/** Referentie: de controle zoals Booking hem uitvoert (docs/RELEASE.md, stap 2-3). */
function bookingSideSignature(secret: string, ts: string, fields: Record<string, string>): string {
  const canonical = JSON.stringify(Object.keys(fields).sort().map((k) => [k, fields[k]]))
  const digest = createHash('sha256').update(canonical, 'utf8').digest('hex')
  return createHmac('sha256', Buffer.from(secret, 'utf8')).update(`${ts}.${digest}`).digest('hex')
}

describe('configuratie: standaard uit en fail-closed', () => {
  it('staat uit zonder instellingen', () => {
    expect(bookingForwardConfig({})).toEqual({ enabled: false, reason: 'switch_off' })
  })
  it('staat uit zolang de schakelaar niet exact "true" is, ook met adres en geheim', () => {
    for (const v of [undefined, '', '1', 'TRUE', 'yes', 'false', ' true']) {
      expect(bookingForwardConfig({ ...ENV_ON, BOOKING_PERILEX_FORWARD_ENABLED: v }).enabled).toBe(false)
    }
  })
  it('staat uit bij een ontbrekend of te kort geheim', () => {
    expect(bookingForwardConfig({ ...ENV_ON, WEB_INTAKE_SECRET: undefined })).toEqual({ enabled: false, reason: 'secret_missing' })
    expect(bookingForwardConfig({ ...ENV_ON, WEB_INTAKE_SECRET: 'x'.repeat(31) })).toEqual({ enabled: false, reason: 'secret_missing' })
  })
  it('accepteert alleen een https-adres dat exact op het contractpad eindigt', () => {
    for (const url of [
      undefined,
      'not a url',
      'http://booking.example.test/api/public/web-intake/perilex',
      'https://booking.example.test/api/public/web-intake/other',
      'https://booking.example.test/api/public/web-intake/perilex/',
      'https://booking.example.test/api/public/web-intake/perilex?x=1',
      'https://user:pw@booking.example.test/api/public/web-intake/perilex',
    ]) {
      expect(bookingForwardConfig({ ...ENV_ON, BOOKING_PERILEX_FORWARD_URL: url })).toEqual({ enabled: false, reason: 'url_invalid' })
    }
  })
  it('staat uit in de backoffice-testmodus', () => {
    expect(bookingForwardConfig({ ...ENV_ON, VOLTFIX_TEST_MODE: 'true' })).toEqual({ enabled: false, reason: 'test_mode' })
  })
  it('staat aan wanneer alles klopt', () => {
    expect(bookingForwardConfig(ENV_ON)).toEqual({ enabled: true, url: URL_OK, secret: SECRET })
  })
})

describe('velden: exact het contract, alleen de standaardroute', () => {
  it.each(['standard.nl', 'standard.en'] as const)('%s levert dezelfde velden als de vastgelegde websiteverzending', (variant) => {
    const built = buildBookingForwardFields(inputFrom(variant))
    expect(built.ok).toBe(true)
    if (!built.ok) return
    const { turnstileToken: _never, ...expected } = recordedFields(variant)
    expect(built.fields).toEqual(expected)
    expect(Object.keys(built.fields)).toEqual(CONTRACT_FIELDS)
  })
  it.each(['photo.nl', 'photo.en', 'new.nl', 'new.en'] as const)('%s (geen standaardroute) wordt niet doorgezet', (variant) => {
    expect(buildBookingForwardFields(inputFrom(variant))).toEqual({ ok: false, reason: 'not_standard_route' })
  })
  it('zet niets door vanaf een preview- of ontwikkeladres', () => {
    for (const hostname of ['localhost', 'id-preview--x.lovable.app', 'voltfix-amsterdam-web.lovable.app', '']) {
      expect(buildBookingForwardFields(inputFrom('standard.nl', { hostname }))).toEqual({ ok: false, reason: 'not_production_host' })
    }
  })
  it('zet een testaanvraag nooit door', () => {
    expect(buildBookingForwardFields(inputFrom('standard.nl', { isTest: true }))).toEqual({ ok: false, reason: 'test_request' })
  })
  it('neemt geen onbekende of privévelden uit de browser over', () => {
    const base = inputFrom('standard.nl')
    const built = buildBookingForwardFields({
      ...base,
      rawBooking: {
        ...(base.rawBooking as object),
        gclid: 'click-id', attachments: ['foto.jpg'], attachmentDraftId: 'draft', turnstileToken: 'token', price: 1,
        planning: { kind: 'flexible', date: null, daypart: null, schemaVersion: 1, mode: 'preference', extra: 'x' },
      },
    })
    expect(built.ok).toBe(true)
    if (!built.ok) return
    const sent = JSON.stringify(built.fields)
    for (const word of ['gclid', 'click-id', 'attachments', 'foto.jpg', 'attachmentDraftId', 'turnstileToken', 'extra', '"price"']) {
      expect(sent).not.toContain(word)
    }
    expect(Object.keys(JSON.parse(built.fields['perilexBooking'] ?? '{}'))).toEqual([
      'answers', 'postalCode', 'houseNumber', 'street', 'city', 'customerNote', 'callbackRequested', 'photoCount', 'planning',
    ])
  })
  it('zet een aanvraag die Booking zou weigeren niet door (blijft bij kantoor)', () => {
    const base = inputFrom('standard.nl')
    const raw = base.rawBooking as Record<string, unknown>
    expect(buildBookingForwardFields({ ...base, rawBooking: { ...raw, houseNumber: '1234567890123' } })).toEqual({ ok: false, reason: 'contract_mismatch' })
    expect(buildBookingForwardFields({ ...base, rawBooking: { ...raw, postalCode: '1011' } })).toEqual({ ok: false, reason: 'contract_mismatch' })
    expect(buildBookingForwardFields({ ...base, rawBooking: null })).toEqual({ ok: false, reason: 'contract_mismatch' })
  })
  it('gebruikt een vaste sleutel per aanvraag wanneer de browser er geen meestuurde', () => {
    const built = buildBookingForwardFields(inputFrom('standard.nl', { idempotencyKey: null }))
    expect(built.ok && built.fields['idempotencyKey']).toBe('web-11111111-2222-4333-8444-555555555555')
  })
})

describe('ondertekening en verzending', () => {
  const fields = recordedFields('standard.nl')
  it('levert dezelfde handtekening als de controle aan de Booking-kant', async () => {
    const ts = '1797400000000'
    expect(await signBookingForward(SECRET, ts, fields)).toBe(bookingSideSignature(SECRET, ts, fields))
    expect(await signBookingForward(SECRET, ts, { ...fields, phone: '+31 20 555 01 01' })).not.toBe(bookingSideSignature(SECRET, ts, fields))
  })

  function respond(status: number, body?: unknown) {
    return vi.fn(async (_url: RequestInfo | URL, _init?: RequestInit) => new Response(body === undefined ? null : JSON.stringify(body), { status }))
  }
  const cfg = { url: URL_OK, secret: SECRET }

  it('stuurt alleen naar het ingestelde adres, ondertekend, zonder doorverwijzing te volgen', async () => {
    const fetchImpl = respond(200, { success: true, id: 'WR-1', status: 'received', replay: false })
    const outcome = await deliverBookingForward(cfg, fields, { fetchImpl: fetchImpl as never, now: () => 1797400000000 })
    expect(outcome).toEqual({ kind: 'stored', reference: 'WR-1', replay: false })
    expect(fetchImpl).toHaveBeenCalledTimes(1)
    const [url, init] = fetchImpl.mock.calls[0] ?? []
    expect(url).toBe(URL_OK)
    expect(init?.method).toBe('POST')
    expect(init?.redirect).toBe('manual')
    const headers = init?.headers as Record<string, string>
    expect(Object.keys(headers).sort()).toEqual(['content-type', 'x-vf-intake-signature', 'x-vf-intake-timestamp'])
    const received = Object.fromEntries(new URLSearchParams(String(init?.body)))
    expect(received).toEqual(fields)
    expect(headers['x-vf-intake-signature']).toBe(bookingSideSignature(SECRET, '1797400000000', received))
    expect(String(init?.body)).not.toContain(SECRET)
  })
  it('herkent een herhaling', async () => {
    expect(await deliverBookingForward(cfg, fields, { fetchImpl: respond(200, { success: true, id: 'WR-1', replay: true }) as never }))
      .toEqual({ kind: 'stored', reference: 'WR-1', replay: true })
  })
  it.each([503, 401, 429, 500, 502])('HTTP %i is tijdelijk', async (status) => {
    expect(await deliverBookingForward(cfg, fields, { fetchImpl: respond(status, { success: false, error: 'closed' }) as never }))
      .toEqual({ kind: 'retry', reason: `http_${status}` })
  })
  it.each([400, 409, 404, 403])('HTTP %i is definitief', async (status) => {
    expect(await deliverBookingForward(cfg, fields, { fetchImpl: respond(status, { success: false }) as never }))
      .toEqual({ kind: 'terminal', reason: `http_${status}` })
  })
  it('volgt nooit een doorverwijzing', async () => {
    const fetchImpl = vi.fn(async () => new Response(null, { status: 302, headers: { location: 'https://elsewhere.example.test/' } }))
    expect(await deliverBookingForward(cfg, fields, { fetchImpl: fetchImpl as never })).toEqual({ kind: 'terminal', reason: 'redirect' })
    expect(fetchImpl).toHaveBeenCalledTimes(1)
  })
  it('een netwerkfout of onbegrijpelijk antwoord is tijdelijk, nooit "opgeslagen"', async () => {
    expect(await deliverBookingForward(cfg, fields, { fetchImpl: (async () => { throw new Error('down') }) as never })).toEqual({ kind: 'retry', reason: 'network' })
    expect(await deliverBookingForward(cfg, fields, { fetchImpl: respond(200, { success: false }) as never })).toEqual({ kind: 'retry', reason: 'bad_response' })
    expect(await deliverBookingForward(cfg, fields, { fetchImpl: (async () => new Response('<html>', { status: 200 })) as never })).toEqual({ kind: 'retry', reason: 'bad_response' })
  })
})

/* -------------------------------------------------------------------------- */
/* Wachtrij: default-off, één keer, herstelbaar, bestaande opvolging intact     */
/* -------------------------------------------------------------------------- */

type Row = {
  id: string; quote_request_id: string; kind: string; status: string; attempts: number; last_error: string | null
  next_attempt_at: string; lease_until: string | null; delivery_token: string | null; sent_at: string | null
  payload: Record<string, unknown>
}
const QUOTE_ID = '11111111-2222-4333-8444-555555555555'

function fakeSupabase() {
  const outbox: Row[] = []
  const quotes = [{
    id: QUOTE_ID, name: 'Test Klant (synthetisch)', phone: '+31 20 555 01 00', email: 'perilex-klant@example.test',
    postal_code: '1000 AA', job_type: 'Perilex / kookaansluiting', message: 'x', locale: 'nl', attachment_paths: [],
    booking_service: 'perilex', booking_route: 'fixed_existing_standard', is_test: false, created_at: new Date().toISOString(),
  }]
  const rows = (t: string): any[] => (t === 'notification_outbox' ? outbox : quotes)
  let seq = 0
  function from(table: string) {
    return {
      upsert(list: any[]) {
        for (const r of list) {
          if (outbox.some((o) => o.quote_request_id === r.quote_request_id && o.kind === r.kind)) continue
          outbox.push({
            id: `${r.quote_request_id}:${r.kind}`, quote_request_id: r.quote_request_id, kind: r.kind, status: 'pending', attempts: 0,
            last_error: null, next_attempt_at: new Date(0).toISOString(), lease_until: null, delivery_token: null, sent_at: null, payload: r.payload ?? {},
          })
        }
        return Promise.resolve({ error: null })
      },
      select() {
        const f: Array<[string, unknown]> = []
        const res = () => rows(table).filter((r) => f.every(([c, v]) => r[c] === v))
        const b: any = { eq: (c: string, v: unknown) => (f.push([c, v]), b), maybeSingle: () => Promise.resolve({ data: res()[0] ?? null, error: null }), then: (ok: any) => ok({ data: res(), error: null }) }
        return b
      },
      update(patch: Record<string, unknown>) {
        const f: Array<[string, unknown]> = []
        const apply = () => { const m = rows(table).filter((r) => f.every(([c, v]) => r[c] === v)); for (const r of m) Object.assign(r, patch); return m }
        const b: any = { eq: (c: string, v: unknown) => (f.push([c, v]), b), select: () => Promise.resolve({ data: apply().map((r) => ({ ...r })), error: null }), then: (ok: any) => { apply(); return ok({ error: null }) } }
        return b
      },
    }
  }
  return {
    outbox, from,
    storage: { from: () => ({ createSignedUrl: async () => ({ data: null }) }) },
    rpc(_fn: string, args: { _limit: number; _quote_request_id?: string }) {
      const now = Date.now()
      const due = outbox.filter((r) => r.status === 'pending' && Date.parse(r.next_attempt_at) <= now && (!r.lease_until || Date.parse(r.lease_until) <= now)
        && (!args._quote_request_id || r.quote_request_id === args._quote_request_id)).slice(0, args._limit)
      for (const r of due) { r.lease_until = new Date(now + 300_000).toISOString(); r.delivery_token = `t${++seq}` }
      return Promise.resolve({ data: due.map((r) => ({ ...r })), error: null })
    },
    /** Maakt de taak direct weer opvraagbaar (alsof de wachttijd voorbij is). */
    makeDue() { for (const r of outbox) r.next_attempt_at = new Date(0).toISOString() },
    forward: () => outbox.find((r) => r.kind === BOOKING_FORWARD_KIND),
    quoteStatus: () => (quotes[0] as { notification_status?: string } | undefined)?.notification_status,
  }
}

describe('wachtrij', () => {
  let fetchMock: ReturnType<typeof vi.fn>
  const ok = () => new Response(JSON.stringify({ success: true, id: 'WR-42', status: 'received', replay: false }), { status: 200 })
  const status = (code: number) => new Response(JSON.stringify({ success: false, error: 'closed' }), { status: code })
  const input = () => inputFrom('standard.nl', { quoteRequestId: QUOTE_ID })
  /** Klaarzetten, daarna de herstelhook (die verstuurt). */
  const queueAndRun = async (db: ReturnType<typeof fakeSupabase>, i = input()) => {
    const result = await queueBookingForward(db as never, i)
    await processDueNotifications(db as never)
    return result
  }

  beforeEach(() => {
    dispatchLead.mockClear(); sendEmail.mockClear()
    fetchMock = vi.fn(async () => ok())
    vi.stubGlobal('fetch', fetchMock)
    for (const [k, v] of Object.entries(ENV_ON)) vi.stubEnv(k, v)
    vi.stubEnv('VOLTFIX_TEST_MODE', '')
  })
  afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs() })

  it('standaard uit: niets klaargezet, niets verstuurd', async () => {
    vi.stubEnv('BOOKING_PERILEX_FORWARD_ENABLED', '')
    const db = fakeSupabase()
    expect(await queueBookingForward(db as never, input())).toBe('skipped')
    expect(db.outbox).toHaveLength(0)
    expect(fetchMock).not.toHaveBeenCalled()
  })
  it('niet-standaardroute, previewadres en testaanvraag: niets klaargezet, niets verstuurd', async () => {
    const db = fakeSupabase()
    await queueBookingForward(db as never, inputFrom('photo.nl', { quoteRequestId: QUOTE_ID }))
    await queueBookingForward(db as never, { ...input(), hostname: 'id-preview--x.lovable.app' })
    await queueBookingForward(db as never, { ...input(), isTest: true })
    expect(db.outbox).toHaveLength(0)
    expect(fetchMock).not.toHaveBeenCalled()
  })
  it('aan: precies één verzending; een herhaalde inzending stuurt niet opnieuw', async () => {
    const db = fakeSupabase()
    expect(await queueBookingForward(db as never, input())).toBe('queued')
    // Klaarzetten verstuurt zelf niets: de klant wacht nooit op Booking.
    expect(fetchMock).not.toHaveBeenCalled()
    expect(await queueAndRun(db)).toBe('queued')
    await processDueNotifications(db as never)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(db.forward()?.status).toBe('sent')
    // Na aflevering blijft alleen de Booking-referentie over, geen klantgegevens.
    expect(Object.keys(db.forward()?.payload ?? {}).sort()).toEqual(['bookingReference', 'forwardedAt', 'replay'])
    expect(db.forward()?.payload['bookingReference']).toBe('WR-42')
  })
  it('stuurt zelf geen e-mail en maakt geen tweede dossier', async () => {
    const db = fakeSupabase()
    await queueAndRun(db)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(sendEmail).not.toHaveBeenCalled()
    expect(dispatchLead).not.toHaveBeenCalled()
  })
  it('Booking dicht (503): aanvraag en bestaande opvolging blijven intact; later opnieuw met dezelfde sleutel', async () => {
    const db = fakeSupabase()
    await db.from('notification_outbox').upsert([{ quote_request_id: QUOTE_ID, kind: 'internal_lead' }, { quote_request_id: QUOTE_ID, kind: 'customer_email' }])
    await processDueNotifications(db as never)
    expect(dispatchLead).toHaveBeenCalledTimes(1)
    expect(sendEmail).toHaveBeenCalledTimes(1)

    fetchMock.mockImplementationOnce(async () => status(503))
    expect(await queueAndRun(db)).toBe('queued')
    expect(db.forward()).toMatchObject({ status: 'pending', attempts: 1, last_error: 'booking forward: http_503' })
    // De status van de aanvraag zelf blijft "afgeleverd": Booking telt niet mee.
    expect(db.quoteStatus()).toBe('sent')
    expect(Date.parse(db.forward()?.next_attempt_at ?? '')).toBeGreaterThan(Date.now())
    expect(db.outbox.filter((r) => r.kind !== BOOKING_FORWARD_KIND).every((r) => r.status === 'sent')).toBe(true)

    db.makeDue()
    await processDueNotifications(db as never)
    expect(db.forward()?.status).toBe('sent')
    expect(fetchMock).toHaveBeenCalledTimes(2)
    const key = (i: number) => new URLSearchParams(String((fetchMock.mock.calls[i]?.[1] as RequestInit).body)).get('idempotencyKey')
    expect(key(0)).toBe(key(1))
    // Geen extra e-mail en geen tweede dossier door het opnieuw proberen.
    expect(dispatchLead).toHaveBeenCalledTimes(1)
    expect(sendEmail).toHaveBeenCalledTimes(1)
  })
  it('definitieve weigering (400/409): direct afgesloten, niet herhaald', async () => {
    for (const code of [400, 409]) {
      const db = fakeSupabase()
      fetchMock.mockClear()
      fetchMock.mockImplementation(async () => status(code))
      await queueAndRun(db)
      db.makeDue()
      await processDueNotifications(db as never)
      expect(db.forward()).toMatchObject({ status: 'failed', attempts: 1 })
      expect(fetchMock).toHaveBeenCalledTimes(1)
    }
  })
  it('blijft Booking dicht, dan stopt het na zes pogingen', async () => {
    const db = fakeSupabase()
    fetchMock.mockImplementation(async () => status(503))
    await queueAndRun(db)
    for (let i = 0; i < 10; i++) { db.makeDue(); await processDueNotifications(db as never) }
    expect(db.forward()).toMatchObject({ status: 'failed', attempts: 6 })
    expect(fetchMock).toHaveBeenCalledTimes(6)
  })
  it('schakelaar uitgezet na klaarzetten: wachtende taak wordt afgesloten zonder verzending', async () => {
    const db = fakeSupabase()
    fetchMock.mockImplementationOnce(async () => status(503))
    await queueAndRun(db)
    vi.stubEnv('BOOKING_PERILEX_FORWARD_ENABLED', 'false')
    db.makeDue()
    await processDueNotifications(db as never)
    expect(db.forward()).toMatchObject({ status: 'failed', last_error: 'forward disabled: switch_off' })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
  it('een storing in de wachtrij zelf gooit nooit naar de aanvraagroute', async () => {
    const broken = { from: () => { throw new Error('db down') } }
    await expect(queueBookingForward(broken as never, input())).resolves.toBe('skipped')
  })
})
