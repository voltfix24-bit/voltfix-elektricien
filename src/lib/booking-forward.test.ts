import fixture from './sparky/sparky-v1.fixture.json'
import { start } from './sparky/kast'
import { alsAanvraag } from './sparky/aanvraag'
import { buildSparkyFields, bookingForwardDigest, type SparkyForwardInput } from './booking-forward.server'
import { createHash, createHmac } from 'node:crypto'

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { render } from "@react-email/render";
import { createElement } from "react";
import { TEMPLATES } from "./email-templates/registry";
import type { sendTemplateEmail } from "./email-templates/send-email";
import { groupTeaser, privateDetails } from "./telegram.server";
import { perilexService } from "./booking/services/perilex";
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
import {
  enqueueNotifications,
  processDueNotifications,
  runBookingForwardForRequest,
  runNotificationsForRequest,
} from "@/lib/notifications.server";

/**
 * Doorzetten van standaard Perilex-aanvragen naar VoltFix Booking.
 *
 * Alles hier is synthetisch: de aanvragen komen uit de vastgelegde fixture
 * van het Booking-project (verzonnen persoon en adres), het geheim is een
 * testwaarde en `fetch` is vervangen. Er gaat geen verkeer naar buiten.
 */

const dispatchLead = vi.fn()
const sendEmail = vi.fn<typeof sendTemplateEmail>().mockResolvedValue({ sent: true });
let database: { from: unknown };
vi.mock("@/integrations/supabase/client.server", () => ({
  get supabaseAdmin() {
    return database;
  },
}));
vi.mock("@/lib/lead-priority.server", () => ({
  dispatchLead: (lead: unknown) => dispatchLead(lead),
}));
vi.mock("@/lib/ads-consent.server", () => ({
  visitorHashFrom: () => null,
  recordFormConsent: vi.fn(),
  missingConsentColumn: () => false,
  consentForStorage: () => null,
}));
vi.mock("@/lib/ads-outbox.server", () => ({ enqueueRequestReceived: vi.fn() }));
vi.mock("@/lib/email-templates/send-email", () => ({
  sendTemplateEmail: (...a: Parameters<typeof sendTemplateEmail>) => sendEmail(...a),
}));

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
  it.each([401, 429, 500, 502])("HTTP %i is tijdelijk", async (status) => {
    expect(await deliverBookingForward(cfg, fields, { fetchImpl: respond(status, { success: false, error: 'closed' }) as never }))
      .toEqual({ kind: 'retry', reason: `http_${status}` })
  })
  it.each([503, 400, 409, 404, 403])("HTTP %i is definitief", async (status) => {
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
  const leads: Record<string, unknown>[] = [];
  const rows = (t: string): any[] =>
    ({ notification_outbox: outbox, quote_requests: quotes, leads })[t] ?? [];
  let seq = 0
  function from(table: string) {
    return {
      insert(values: Record<string, unknown>) {
        const data = { ...values, id: "lead-1" };
        leads.push(data);
        return { select: () => ({ single: async () => ({ data, error: null }) }) };
      },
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
        const b: any = {
          order: () => ({ data: [] }),
          eq: (c: string, v: unknown) => (f.push([c, v]), b),
          maybeSingle: () => Promise.resolve({ data: res()[0] ?? null, error: null }),
          then: (ok: any) => ok({ data: res(), error: null }),
        };
        return b
      },
      update(patch: Record<string, unknown>) {
        const filters: Array<(row: Record<string, unknown>) => boolean> = [];
        const apply = () => {
          const matching = rows(table).filter((row) => filters.every((filter) => filter(row)));
          for (const row of matching) Object.assign(row, patch);
          return matching;
        };
        const b = {
          eq: (column: string, value: unknown) => {
            filters.push((row) => row[column] === value);
            return b;
          },
          is: (column: string, value: null) => b.eq(column, value),
          lte: (column: string, value: string) => {
            filters.push((row) => Date.parse(String(row[column])) <= Date.parse(value));
            return b;
          },
          select: async () => ({ data: apply().map((row) => ({ ...row })), error: null }),
          then: (resolve: (result: { error: null }) => void) => {
            apply();
            return resolve({ error: null });
          },
        };
        return b;
      },
    }
  }
  database = { from };
  return {
    outbox,
    from,
    leads,
    quotes,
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

const sparkyUrl = URL_OK.replace('/perilex', '/sparky')
const sparkyEnv = { BOOKING_SPARKY_FORWARD_ENABLED: 'true', BOOKING_SPARKY_FORWARD_URL: sparkyUrl, WEB_INTAKE_SECRET: SECRET }
function proef(): SparkyForwardInput {
  const address = { straat: 'Teststraat', plaats: 'Amsterdam', huisnummer: '1' }
  const klant = { naam: 'Proef Klant', telefoon: '06 00000000', email: 'proef@example.com', postcode: '1012JS' }
  const { opslag } = alsAanvraag({ adres: address, werkbon: {
    versie: 1, taal: 'nl', dienst: 'groepenkast', dienstVersie: 1, whatsapp: true,
    voorkeur: { soort: 'datum', datum: '2027-03-29', blok: '10-12' },
    getoond: { route: 'fotobeoordeling', prijs: null }, extras: [], eigenWoorden: '', check: null,
    antwoorden: { fasen: { soort: 'keuze', code: 'drie' } },
    groepenkastV1: { versie: 1, route: 'zelf', plan: start(),
      opmerking: 'de kast hangt achter een deur.' },
  } }, klant, 1)
  return { hostname: 'voltfix.nl', isTest: false, quoteRequestId: '00000000-0000-4000-8000-000000000001',
    idempotencyKey: 'sparky-proef-0001', name: klant.naam, phone: klant.telefoon, email: klant.email,
    postalCode: klant.postcode, sparky: opslag, address, photoCount: 1 }
}

it('geeft alleen antwoorden niet door als kastontwerp', () => {
  const i = proef()
  i.sparky.werkbon.groepenkastV1 = { versie: 1, route: 'hulp', groepen: 8,
    existing: [], now: [], later: [], opmerking: '' }
  expect(buildSparkyFields(i)).toMatchObject({ fields: { hasBoxDesign: 'false' } })
})

it('Sparky v1 komt exact overeen met Booking', async () => {
  const r = buildSparkyFields(proef())
  if (!r.ok) throw Error(r.reason)
  expect(r.fields).toEqual(fixture.fields)
  expect(await bookingForwardDigest(r.fields)).toBe(fixture.digest)
  expect(await signBookingForward(fixture.testSecret, fixture.timestamp, r.fields)).toBe(fixture.signature)
})
it('houdt eigen woorden heel en uit de werkbon, en kort te lange tekst in', () => {
  const i = proef()
  i.sparky.werkbon.antwoorden.fasen = { soort: 'keuze', code: 'drie', tekst: 'anders graag' }
  i.name = 'Jan de Vries'
  const woorden = 'Bel de buurman en/of 06-12345678, Kerkstraat 12'
  i.sparky.werkbon.eigenWoorden = woorden
  i.sparky.werkbon.groepenkastV1!.opmerking = 'x'.repeat(3000)
  const r = buildSparkyFields(i)
  if (!r.ok) throw Error(r.reason)
  expect(r.fields.summary).toEqual(fixture.fields.summary)
  expect(r.fields.customerNote).toContain('Fasen: anders graag')
  expect(r.fields.customerNote).toContain('Eigen woorden: ' + woorden)
  expect(r.fields.summary).not.toMatch(/12345678|Kerkstraat|Vries/)
  expect(r.fields.customerNote.length).toBeLessThanOrEqual(2000)
  expect(r.fields.customerNote).toContain('volledige dossier staat op de website')
})
it('onafhankelijke schakelaars en contractpaden', () => {
  expect(bookingForwardConfig(sparkyEnv).enabled).toBe(false)
  expect(bookingForwardConfig(ENV_ON, 'sparky').enabled).toBe(false)
  expect(bookingForwardConfig(sparkyEnv, 'sparky').enabled).toBe(true)
  for (const patch of [{ VOLTFIX_TEST_MODE: 'true' }, { WEB_INTAKE_SECRET: '' },
    { BOOKING_SPARKY_FORWARD_ENABLED: 'TRUE' }, ...[URL_OK, sparkyUrl + '?a', sparkyUrl.replace('https:', 'http:')].map(BOOKING_SPARKY_FORWARD_URL => ({ BOOKING_SPARKY_FORWARD_URL }))])
    expect(bookingForwardConfig({ ...sparkyEnv, ...patch }, 'sparky').enabled).toBe(false)
})

describe('wachtrij', () => {
  let fetchMock: ReturnType<typeof vi.fn>
  const ok = () => new Response(JSON.stringify({ success: true, id: 'WR-42', status: 'received', replay: false }), { status: 200 })
  const status = (code: number) => new Response(JSON.stringify({ success: false, error: 'closed' }), { status: code })
  const input = () => inputFrom('standard.nl', { quoteRequestId: QUOTE_ID })
  /** Klaarzetten, daarna de herstelhook (die verstuurt). */
  const queueAndRun = async (db: ReturnType<typeof fakeSupabase>, i = input()) => {
    const result = await queueBookingForward(db as never, i)
    if (result === "skipped")
      await enqueueNotifications(db as never, QUOTE_ID, [{ kind: "internal_lead" }]);
    await processDueNotifications(db as never);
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

  it.each([200, 400, 503])(
    "Groepenkast houdt één kanaal bij %i, ook zonder klantnotitie",
    async (code) => {
      for (const [k, v] of Object.entries(sparkyEnv)) vi.stubEnv(k, v);
      vi.stubEnv("BOOKING_SPARKY_FORWARD_ENABLED", "");
      vi.stubEnv("BOOKING_GROEPENKAST_FORWARD_ENABLED", "true");
      const db = fakeSupabase();
      const choices = {
        packageName: "Basis",
        totalPriceCents: 95000,
        options: [],
        quoteKind: "package",
      };
      Object.assign(db.quotes[0]!, {
        booking_service: "groepenkast",
        booking_route: "later",
        service_answers: { groepenkast: choices },
        job_type: "Groepenkast vervangen",
      });
      if (code !== 200) fetchMock.mockImplementation(() => status(code));
      const group = {
        photoReview: "later",
        street: "Teststraat",
        houseNumber: "1",
        city: "Teststad",
        postalCode: "1010AA",
        extraGroups: 0,
        customerNote: "",
        planning: { schemaVersion: 1, mode: "preference", kind: "asap", date: null, daypart: null },
      } as const;
      const request = {
        hostname: "voltfix.nl",
        isTest: false,
        quoteRequestId: QUOTE_ID,
        idempotencyKey: "voorbeeld001",
        name: "Sam Voorbeeld",
        phone: "0600000000",
        email: null,
        photoCount: 0,
        group,
        choices,
        locale: "nl" as const,
      };
      await Promise.all([
        queueBookingForward(db as never, request),
        queueBookingForward(db as never, request),
      ]);
      for (let n = 0; n < 9; n++) {
        db.makeDue();
        await processDueNotifications(db as never);
      }
      expect(db.leads).toHaveLength(1);
      expect(dispatchLead).toHaveBeenCalledTimes(code === 400 ? 1 : 0);
      expect(fetchMock).toHaveBeenCalledTimes(code === 503 ? 6 : 1);
      if (code === 503) expect(db.leads[0]?.description).toMatch(/^Controleer Booking/);
    },
  );
  it.each([200, 400, 502, 503, 0])('Sparky één kanaal bij %i', async (code) => {
    for (const [k,v] of Object.entries(sparkyEnv)) vi.stubEnv(k,v)
    vi.stubEnv('BOOKING_PERILEX_FORWARD_ENABLED', '')
    const db = fakeSupabase()
    const i = { ...proef(), quoteRequestId: QUOTE_ID }
    Object.assign(db.quotes[0]!, { booking_service: null, booking_route: 'fotobeoordeling',
      service_answers: { sparky: i.sparky }, job_type: 'Groepenkast vervangen' })
    if (!code) fetchMock.mockRejectedValue(Error('timeout'))
    else if (code !== 200) fetchMock.mockImplementation(() => status(code))
    expect(await queueBookingForward(db as never, i, process.env, { imagePaths: [], emails: [{ kind: 'customer_email' }] })).toBe('queued')
    i.sparky.werkbon.eigenWoorden = 'gewijzigd'
    for (let n = 0; n < 9; n++) {
      db.makeDue()
      await processDueNotifications(db as never)
    }
    expect(db.leads).toHaveLength(1)
    expect(sendEmail).toHaveBeenCalledTimes(1)
    expect(dispatchLead).toHaveBeenCalledTimes(code === 400 ? 1 : 0)
    const twijfel = !code || code >= 500
    expect(fetchMock).toHaveBeenCalledTimes(twijfel ? 6 : 1)
    if (twijfel) expect(db.forward()?.last_error).toBe('Controleer Booking')
    for (const [url, init] of fetchMock.mock.calls) {
      expect(url).toBe(sparkyUrl)
      expect(Object.fromEntries(new URLSearchParams(init.body))).toEqual({ ...fixture.fields, quoteRequestId: QUOTE_ID })
    }
  })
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
    expect(db.leads).toHaveLength(1);
    expect(dispatchLead).not.toHaveBeenCalled();
    // Na aflevering blijft alleen de Booking-referentie over, geen klantgegevens.
    expect(Object.keys(db.forward()?.payload ?? {}).sort()).toEqual(['bookingReference', 'forwardedAt', 'replay'])
    expect(db.forward()?.payload['bookingReference']).toBe('WR-42')
  })
  it('stuurt zelf geen e-mail en maakt geen tweede dossier', async () => {
    const db = fakeSupabase()
    await queueAndRun(db)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(db.leads).toHaveLength(1);
    expect(db.leads[0]?.description).toContain("Kanaal bij ontvangst: Booking");
    expect(sendEmail).not.toHaveBeenCalled()
    expect(dispatchLead).not.toHaveBeenCalled()
  })
  it.each(["nl", "en"] as const)(
    "dezelfde opgeslagen klantprijs bij e-mail en Telegram-terugval (%s)",
    async (locale) => {
      const db = fakeSupabase();
      const i = inputFrom(`standard.${locale}`, { quoteRequestId: QUOTE_ID });
      const snapshot = recalculatePerilexPrice(i.answers);
      const message = perilexService.payload(
        { ...(i.rawBooking as object), callbackRequested: true },
        locale,
      ).message;
      // Een bedrag in het vrije bericht is geen bron voor de vaste prijs.
      Object.assign(db.quotes[0]!, {
        locale,
        price_snapshot: snapshot,
        price_total_cents: snapshot.amountExVatCents,
        appointment_date: "2027-01-15",
        appointment_slot: "08:00 – 09:00",
        price_status: "fixed",
        message: message.replace(/€103[,.]31/, "€666"),
      });
      await queueBookingForward(
        db as never,
        { ...i, catalogVersion: snapshot.catalogVersion, message },
        ENV_ON,
        {
          imagePaths: [],
          emails: [{ kind: "customer_email" }, { kind: "owner_email" }],
        },
      );
      await runNotificationsForRequest(db as never, QUOTE_ID);
      expect(sendEmail).toHaveBeenCalledTimes(2);
      expect(sendEmail.mock.calls.map(([template]) => template).sort()).toEqual([
        "quote-confirmation",
        "quote-notification",
      ]);
      for (const [template, , options] of sendEmail.mock.calls) {
        const body = await render(
          createElement(TEMPLATES[template]!.component, options?.templateData),
          { plainText: true },
        );
        expect(body).toContain(locale === "nl" ? "€125 incl. btw" : "€125 incl. VAT");
        expect(body).toContain(locale === "nl" ? "Terugbelverzoek" : "Callback requested");
        expect(body).toContain("Synthetische testaanvraag");
        expect(body).not.toMatch(/€666|€103[,.]31|fixed_existing|Prijsstatus|Price status/);
      }
      fetchMock.mockResolvedValueOnce(status(503));
      await runBookingForwardForRequest(db as never, QUOTE_ID);
      db.makeDue();
      await processDueNotifications(db as never);
      expect(db.leads).toHaveLength(1);
      expect(dispatchLead).toHaveBeenCalledTimes(1);
      const lead = dispatchLead.mock.calls[0]![0];
      expect(lead).toMatchObject({
        customer_price_cents: 12500,
        price_cents: 1000,
        pricing_type: "fixed",
        price_status: "fixed",
      });
      expect(groupTeaser(lead)).toContain("Gewenst:");
      expect(groupTeaser(lead)).toContain("08:00 – 09:00 uur");
      for (const text of [groupTeaser(lead), privateDetails(lead)]) {
        expect(text).toContain("Vaste prijs klant:</b> €125,00 incl. btw");
        expect(text).toContain("lead €10,00 ex. btw");
        expect(text).not.toMatch(/666|Richtprijs|fotocontrole|Geen \(klant/);
      }
      expect(sendEmail).toHaveBeenCalledTimes(2);
    },
  );

  it("bewaart de originele prijs bij terugval van een oud dossier zonder prijsafspraak", async () => {
    const db = fakeSupabase();
    const snapshot = recalculatePerilexPrice(input().answers);
    Object.assign(db.quotes[0]!, {
      price_status: "fixed",
      price_total_cents: 12000,
      price_snapshot: {
        ...snapshot,
        amountExVatCents: 12000,
        money: {
          ...snapshot.money,
          amount_ex_vat_cents: 12000,
          amount_inc_vat_cents: 14520,
          vat_amount_cents: 2520,
        },
      },
    });
    db.leads.push({
      id: "existing",
      external_ref: `quote:${QUOTE_ID}`,
      price_cents: 2000,
      status: "new",
      claimed_by: null,
      pricing_type: "standard",
      price_status: "none",
      customer_price_cents: null,
      pricing_note: null,
      agreed_price_details: null,
    });
    fetchMock.mockResolvedValueOnce(status(503));
    await queueAndRun(db);
    expect(dispatchLead).toHaveBeenCalledTimes(1);
    expect(dispatchLead).toHaveBeenCalledWith(
      expect.objectContaining({
        id: "existing",
        customer_price_cents: 14520,
        price_status: "fixed",
        price_cents: 2000,
      }),
    );
  });

  it.each([true, false])(
    "beschermt een bestaand dossier bij terugval (geclaimd: %s)",
    async (claimed) => {
      const db = fakeSupabase();
      Object.assign(db.quotes[0]!, {
        price_status: "fixed",
        price_total_cents: 10331,
        price_snapshot: recalculatePerilexPrice(input().answers),
      });
      const lead = {
        id: "existing",
        external_ref: `quote:${QUOTE_ID}`,
        price_cents: 2000,
        status: "new",
        claimed_by: claimed ? "tech" : null,
        pricing_type: claimed ? "standard" : "fixed",
        price_status: claimed ? "none" : "fixed",
        customer_price_cents: claimed ? null : 15000,
        pricing_note: null,
        agreed_price_details: null,
      };
      db.leads.push(lead);
      fetchMock.mockResolvedValueOnce(status(503));
      await queueAndRun(db);
      expect(lead.customer_price_cents).toBe(claimed ? null : 15000);
      expect(dispatchLead).toHaveBeenCalledTimes(claimed ? 0 : 1);
    },
  );

  it("503 geeft direct één Telegram-bericht, ook bij herhaalde inzending", async () => {
    const db = fakeSupabase()
    fetchMock.mockImplementation(async () => status(503));
    await queueAndRun(db);
    expect(db.forward()).toMatchObject({
      status: "failed",
      attempts: 1,
      last_error: "booking forward: http_503",
    });
    expect(dispatchLead).toHaveBeenCalledTimes(1)
    db.makeDue();
    await queueAndRun(db);
    expect(db.leads).toHaveLength(1);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(dispatchLead).toHaveBeenCalledTimes(1);
  });
  it.each(["uit", "foto", "groepenkast"])("%s gaat direct naar Telegram", async (route) => {
    const db = fakeSupabase();
    if (route === "uit") vi.stubEnv("BOOKING_PERILEX_FORWARD_ENABLED", "false");
    if (route === "groepenkast") {
      db.quotes[0]!.booking_service = "groepenkast";
      await enqueueNotifications(db as never, QUOTE_ID, [{ kind: "internal_lead" }]);
      await processDueNotifications(db as never);
    } else
      await queueAndRun(
        db,
        route === "foto" ? inputFrom("photo.nl", { quoteRequestId: QUOTE_ID }) : input(),
      );
    expect(db.leads).toHaveLength(1);
    expect(dispatchLead).toHaveBeenCalledTimes(1);
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it("na een Telegram-storing wordt alleen Telegram opnieuw geprobeerd", async () => {
    const db = fakeSupabase();
    fetchMock.mockImplementation(async () => status(503));
    dispatchLead.mockRejectedValueOnce(new Error("offline"));
    await queueAndRun(db);
    db.makeDue();
    await processDueNotifications(db as never);
    expect(db.forward()?.status).toBe("failed");
    expect(db.leads).toHaveLength(1);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(dispatchLead).toHaveBeenCalledTimes(2);
  });
  it("tijdelijke storing behoudt de sleutel en stuurt geen Telegram", async () => {
    const db = fakeSupabase();
    fetchMock.mockImplementationOnce(async () => status(502));
    await queueAndRun(db);
    expect(db.quoteStatus()).toBe('sent')
    expect(Date.parse(db.forward()!.next_attempt_at)).toBeGreaterThan(Date.now());
    db.makeDue()
    await processDueNotifications(db as never)
    const key = (i: number) => new URLSearchParams(String((fetchMock.mock.calls[i]?.[1] as RequestInit).body)).get('idempotencyKey')
    expect(key(0)).toBe(key(1))
    expect(db.forward()?.status).toBe("sent");
    expect(dispatchLead).not.toHaveBeenCalled();
  })
  it('definitieve weigering (400) gaat direct en eenmalig naar Telegram', async () => {
    const db = fakeSupabase()
    fetchMock.mockImplementation(async () => status(400))
    await queueAndRun(db)
    db.makeDue()
    await processDueNotifications(db as never)
    expect(db.forward()).toMatchObject({ status: 'failed', attempts: 1, last_error: 'booking forward: http_400' })
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(dispatchLead).toHaveBeenCalledTimes(1)
  })
  it('eerste poging 409 blijft bij kantoor voor controle in Booking', async () => {
    const db = fakeSupabase()
    fetchMock.mockImplementation(async () => status(409))
    await queueAndRun(db)
    db.makeDue()
    await processDueNotifications(db as never)
    expect(db.forward()).toMatchObject({ status: 'failed', attempts: 1, last_error: 'Controleer Booking' })
    expect(db.leads[0]?.description).toMatch(/^Controleer Booking/)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(dispatchLead).not.toHaveBeenCalled()
  })
  it("401 gaat pas na zes pogingen naar Telegram", async () => {
    const db = fakeSupabase()
    fetchMock.mockImplementation(async () => status(401));
    await queueAndRun(db)
    for (let i = 1; i < 6; i++) {
      expect(dispatchLead).not.toHaveBeenCalled();
      db.makeDue();
      await processDueNotifications(db as never);
    }
    expect(dispatchLead).toHaveBeenCalledTimes(1);
    expect(db.forward()).toMatchObject({ status: 'failed', attempts: 6 })
    expect(fetchMock).toHaveBeenCalledTimes(6)
  })
  it("verloren antwoord wordt met dezelfde sleutel bevestigd via replay", async () => {
    const db = fakeSupabase();
    let markedBeforePost = false;
    fetchMock
      .mockImplementationOnce(async () => {
        markedBeforePost = db.forward()?.payload.possiblyStored === true;
        throw new Error("timeout");
      })
      .mockResolvedValueOnce(Response.json({ success: true, id: "WR-42", replay: true }));
    await queueAndRun(db);
    expect(markedBeforePost).toBe(true);
    db.makeDue();
    await processDueNotifications(db as never);
    const keys = fetchMock.mock.calls.map(([, init]) =>
      new URLSearchParams(init.body).get("idempotencyKey"),
    );
    expect(keys[0]).toBeTruthy();
    expect(keys).toEqual([keys[0], keys[0]]);
    expect(db.forward()).toMatchObject({ status: "sent", payload: { replay: true } });
    expect(dispatchLead).not.toHaveBeenCalled();
  });

  it.each(["uit", "503", "netwerk", "zesde poging", "onderbreking"])(
    "onzekere levering gevolgd door %s blijft bij kantoor",
    async (scenario) => {
      const db = fakeSupabase();
      fetchMock.mockImplementation(async () => {
        if (scenario === "zesde poging" && fetchMock.mock.calls.length < 6) return status(401);
        throw new Error("timeout");
      });
      await queueAndRun(db);
      if (scenario === "onderbreking") db.forward()!.attempts = 0;
      if (scenario === "uit" || scenario === "onderbreking")
        vi.stubEnv("BOOKING_PERILEX_FORWARD_ENABLED", "false");
      if (scenario === "503") fetchMock.mockResolvedValueOnce(status(503));
      for (let i = 1; i < 7; i++) {
        db.makeDue();
        await processDueNotifications(db as never);
      }
      if (scenario === "zesde poging" || scenario === "netwerk") {
        expect(fetchMock).toHaveBeenCalledTimes(6);
      }
      expect(db.forward()).toMatchObject({ status: "failed", last_error: "Controleer Booking" });
      expect(db.leads[0]?.description).toContain("Controleer Booking");
      expect(dispatchLead).not.toHaveBeenCalled();
    },
  );

  it("schakelaar uit na een eerdere poging vereist controle", async () => {
    const db = fakeSupabase();
    fetchMock.mockImplementationOnce(async () => status(429));
    await queueAndRun(db)
    vi.stubEnv('BOOKING_PERILEX_FORWARD_ENABLED', 'false')
    db.makeDue()
    await processDueNotifications(db as never)
    expect(dispatchLead).not.toHaveBeenCalled();
    expect(db.forward()).toMatchObject({ status: "failed", last_error: "Controleer Booking" });
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
  it('een storing in de wachtrij zelf gooit nooit naar de aanvraagroute', async () => {
    const broken = { from: () => { throw new Error('db down') } }
    await expect(queueBookingForward(broken as never, input())).resolves.toBe('skipped')
  })

  const prepareDirect = async () => {
    const db = fakeSupabase();
    expect(await queueBookingForward(db as never, input())).toBe("queued");
    await runNotificationsForRequest(db as never, QUOTE_ID);
    expect(db.forward()?.status).toBe("pending");
    expect(fetchMock).not.toHaveBeenCalled();
    return db;
  };

  it("levert direct af na de aanvraagopvolging en sluit de outbox-regel af", async () => {
    const db = await prepareDirect();
    await runBookingForwardForRequest(db as never, QUOTE_ID);
    expect(db.forward()).toMatchObject({
      status: "sent",
      attempts: 1,
      lease_until: null,
      payload: { bookingReference: "WR-42" },
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(db.leads).toHaveLength(1);
    expect(dispatchLead).not.toHaveBeenCalled();
  });

  it("laat een mislukte directe poging staan voor retry met dezelfde inhoud en sleutel", async () => {
    const db = await prepareDirect();
    fetchMock.mockResolvedValueOnce(status(401));
    await runBookingForwardForRequest(db as never, QUOTE_ID);
    expect(db.forward()).toMatchObject({
      status: "pending",
      lease_until: null,
      last_error: "booking forward: http_401",
      payload: { possiblyStored: false },
    });
    db.makeDue();
    await processDueNotifications(db as never);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[0]?.[1].body).toBe(fetchMock.mock.calls[1]?.[1].body);
    expect(db.forward()?.status).toBe("sent");
    expect(dispatchLead).not.toHaveBeenCalled();
  });

  it.each([503, "uitgeschakeld"])(
    "laat de Telegram-terugval bij %s aan de retry-hook",
    async (scenario) => {
      const db = await prepareDirect();
      if (scenario === 503) fetchMock.mockResolvedValueOnce(status(503));
      else vi.stubEnv("BOOKING_PERILEX_FORWARD_ENABLED", "false");
      await runBookingForwardForRequest(db as never, QUOTE_ID);
      expect(db.forward()?.status).toBe("pending");
      expect(dispatchLead).not.toHaveBeenCalled();
      db.makeDue();
      await processDueNotifications(db as never);
      expect(fetchMock).toHaveBeenCalledTimes(scenario === 503 ? 1 : 0);
      expect(dispatchLead).toHaveBeenCalledTimes(1);
      expect(db.leads[0]?.description).not.toContain("Controleer Booking");
    },
  );

  it("behandelt een directe time-out als mogelijke opslag, ook na een latere weigering", async () => {
    const db = await prepareDirect();
    fetchMock
      .mockImplementationOnce(async (_url, { signal }: RequestInit) => {
        expect(db.forward()?.payload.possiblyStored).toBe(true);
        return new Promise<Response>((_resolve, reject) => {
          signal?.addEventListener("abort", () => reject(signal.reason), { once: true });
        });
      })
      .mockResolvedValueOnce(status(503));
    await runBookingForwardForRequest(db as never, QUOTE_ID);
    expect(fetchMock.mock.calls[0]?.[1].signal.aborted).toBe(true);
    expect(db.forward()).toMatchObject({ status: "pending", payload: { possiblyStored: true } });
    db.makeDue();
    await processDueNotifications(db as never);
    expect(db.forward()).toMatchObject({ status: "failed", last_error: "Controleer Booking" });
    expect(db.leads[0]?.description).toMatch(/^Controleer Booking/);
    expect(dispatchLead).not.toHaveBeenCalled();
  });

  it("zet een directe 409 meteen op Controleer Booking", async () => {
    const db = await prepareDirect();
    fetchMock.mockResolvedValueOnce(status(409));
    await runBookingForwardForRequest(db as never, QUOTE_ID);
    expect(db.forward()).toMatchObject({ status: "failed", last_error: "Controleer Booking" });
    expect(db.leads[0]?.description).toMatch(/^Controleer Booking/);
    expect(dispatchLead).not.toHaveBeenCalled();
  });

  it.each(["directe poging", "retry"])(
    "laat alleen de eerste claimer versturen (%s)",
    async (winner) => {
      const db = await prepareDirect();
      const direct = () => runBookingForwardForRequest(db as never, QUOTE_ID);
      const retry = () => processDueNotifications(db as never);
      const first = winner === "directe poging" ? direct : retry;
      const second = winner === "directe poging" ? retry : direct;
      let finishDelivery!: (response: Response) => void;
      const delivery = new Promise<Response>((resolve) => {
        finishDelivery = resolve;
      });
      fetchMock.mockReturnValueOnce(delivery);

      const firstRun = first();
      const secondRun = second();
      try {
        await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
        expect(db.forward()?.lease_until).not.toBeNull();
        await secondRun;
        expect(fetchMock).toHaveBeenCalledTimes(1);
      } finally {
        finishDelivery(ok());
        await firstRun;
      }
      expect(db.forward()?.status).toBe("sent");
    },
  );

  it("laat de retry een achtergelaten directe lease oppakken na het verlopen", async () => {
    const db = await prepareDirect();
    const from = db.from;
    vi.spyOn(db, "from")
      .mockImplementationOnce(from)
      .mockImplementationOnce(() => {
        throw new Error("onderbroken na claim");
      });
    await runBookingForwardForRequest(db as never, QUOTE_ID);
    expect(db.forward()?.status).toBe("pending");
    expect(Date.parse(db.forward()!.lease_until!)).toBeGreaterThan(Date.now());
    await processDueNotifications(db as never);
    expect(fetchMock).not.toHaveBeenCalled();

    db.forward()!.lease_until = new Date(0).toISOString();
    await processDueNotifications(db as never);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(db.forward()?.status).toBe("sent");
  });
});
