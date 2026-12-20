export const BOOKING_REVIEW = 'Controleer Booking'

export function needsBookingReview(lead: { description?: string | null }) {
  return lead.description?.startsWith(BOOKING_REVIEW) === true
}
