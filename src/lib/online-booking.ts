/**
 * Online boeken via Booking staat open. Bewust in de code en niet in een omgevingsvariabele:
 * de publicatie nam de waarde uit `.env.production` niet over. Dichtzetten = `false`.
 */
export const onlineBookingOpen: boolean = true;
export const onlineBookingUrl = "https://booking.voltfix.nl/online-boeken";
