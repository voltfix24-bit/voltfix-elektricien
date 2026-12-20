import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createFakeSupabase } from '@/test/fake-supabase'
import { bulkLeadAction, dispatchLead } from './admin.functions'

vi.mock('@tanstack/react-start', () => ({
  createServerFn: () => {
    let validate = (input: unknown) => input
    const builder = {
      middleware: () => builder,
      inputValidator: (validator: (input: unknown) => unknown) => { validate = validator; return builder },
      handler: (handler: (args: any) => Promise<unknown>) => (args: any) => handler({ ...args, data: validate(args.data) }),
    }
    return builder
  },
}))
vi.mock('@/integrations/supabase/auth-middleware', () => ({ requireSupabaseAuth: {} }))
vi.mock('@/integrations/supabase/client.server', () => ({ supabaseAdmin: { from: () => ({ insert: vi.fn() }) } }))
const sendToTelegram = vi.fn()
vi.mock('@/lib/lead-priority.server', () => ({ dispatchLead: (lead: unknown) => sendToTelegram(lead) }))

const bookingLead = { id: '87687101-b7cc-488a-9e03-1d0da8d780ec', description: 'Controleer Booking\nPerilex-aanvraag', status: 'new' }
const regularLead = { id: '87687101-b7cc-488a-9e03-1d0da8d780ed', description: 'Perilex-aanvraag', status: 'new' }
const context = {
  userId: 'admin',
  supabase: {
    ...createFakeSupabase({ leads: [bookingLead, regularLead] }),
    rpc: async () => ({ data: true, error: null }),
  },
}

beforeEach(() => {
  sendToTelegram.mockClear()
  vi.stubEnv('VOLTFIX_TEST_MODE', 'false')
})
afterEach(() => vi.unstubAllEnvs())

describe('Telegram-verzending bij Booking-controle', () => {
  it('weigert de gemarkeerde lead in bulk en verstuurt de andere lead wel', async () => {
    const result = await (bulkLeadAction as any)({
      data: { action: 'dispatch', ids: [bookingLead.id, regularLead.id] },
      context,
    })
    expect(result).toMatchObject({
      ok: [regularLead.id],
      failed: [bookingLead.id],
      reasons: { [bookingLead.id]: 'Controleer Booking en bevestig de controle in het leadvenster.' },
    })
    expect(sendToTelegram).toHaveBeenCalledExactlyOnceWith(regularLead)
  })

  it.each([{}, { confirmBookingChecked: false }])('weigert losse verzending zonder bevestiging (%j)', async (confirmation) => {
    await expect((dispatchLead as any)({
      data: { leadId: bookingLead.id, ...confirmation },
      context,
    })).rejects.toThrow('Controleer Booking')
    expect(sendToTelegram).not.toHaveBeenCalled()
  })

  it('verstuurt de gemarkeerde lead los na expliciete bevestiging', async () => {
    await expect((dispatchLead as any)({
      data: { leadId: bookingLead.id, confirmBookingChecked: true },
      context,
    })).resolves.toEqual({ ok: true })
    expect(sendToTelegram).toHaveBeenCalledExactlyOnceWith(bookingLead)
  })
})
