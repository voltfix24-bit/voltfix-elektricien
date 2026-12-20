export const BOOKING_CHECK_LABEL = 'Controleer Booking'

export function needsBookingCheck(description: string | null | undefined): boolean {
  return description?.startsWith(BOOKING_CHECK_LABEL) ?? false
}
