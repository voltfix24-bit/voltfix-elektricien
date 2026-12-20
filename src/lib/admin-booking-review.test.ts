import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createFakeSupabase, type FakeDb } from '@/test/fake-supabase'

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

import { bulkLeadAction, dispatchLead, updateLead } from './admin.functions'
import { needsBookingReview } from './booking-review'

const dispatch = vi.hoisted(() => vi.fn())
vi.mock('@/lib/lead-priority.server', () => ({ dispatchLead: dispatch }))

const id = '87687101-b7cc-488a-9e03-1d0da8d780ec'
const lead = { id, status: 'new', description: 'Controleer Booking\nKanaal bij ontvangst: Booking' }
const db: FakeDb = { leads: [lead] }
const context = { userId: 'admin', supabase: { ...createFakeSupabase(db), rpc: async () => ({ data: true }) } }

beforeEach(() => {
  vi.stubEnv('VOLTFIX_TEST_MODE', 'false')
  dispatch.mockClear()
})

describe('Controleer Booking', () => {
  it('herkent de lijstmarkering en blokkeert ook een bulkverzoek met bevestigingsveld', async () => {
    expect(needsBookingReview(lead)).toBe(true)
    expect(needsBookingReview({ description: 'Kanaal bij ontvangst: Booking' })).toBe(false)
    const result = await (bulkLeadAction as any)({ context, data: { action: 'dispatch', ids: [id], bookingChecked: true } })
    expect(result.failed).toEqual([id])
    expect(result.reasons[id]).toContain('Controleer Booking')
    expect(dispatch).not.toHaveBeenCalled()
  })

  it('laat de controle niet verdwijnen bij het wijzigen van de omschrijving', async () => {
    const data = { leadId: id, changes: { description: 'Nieuwe tekst' } }
    await expect((updateLead as any)({ context, data })).rejects.toThrow('Controleer Booking')
  })

  it('verstuurt alleen na afzonderlijke bevestiging', async () => {
    const send = (bookingChecked?: boolean) => (dispatchLead as any)({ context, data: { leadId: id, bookingChecked } })
    await expect(send()).rejects.toThrow('Controleer Booking')
    await expect(send(false)).rejects.toThrow('Controleer Booking')
    expect(dispatch).not.toHaveBeenCalled()
    await send(true)
    expect(dispatch).toHaveBeenCalledTimes(1)
  })
})
