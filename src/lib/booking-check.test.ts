import { describe, expect, it } from 'vitest'
import { needsBookingCheck } from './booking-check'

describe('needsBookingCheck', () => {
  it.each(['Controleer Booking', 'Controleer Booking\nPerilex-aanvraag'])(
    'herkent de Booking-markering vooraan in %j',
    (description) => expect(needsBookingCheck(description)).toBe(true),
  )

  it.each([undefined, null, '', 'Perilex-aanvraag\nControleer Booking'])(
    'vereist geen controle voor %j',
    (description) => expect(needsBookingCheck(description)).toBe(false),
  )
})
