/** Soorten regels in contractor_transactions, zoals de backoffice ze noemt. */
export const TRANSACTION_LABEL: Record<string, string> = {
  review_bonus: "Reviewbonus",
  topup: "Opwaardering",
  credit: "Opwaardering",
  lead_claim: "Lead geclaimd",
  correction: "Correctie",
  booking_claim: "Klus via Booking",
  booking_refund: "Terugboeking klus via Booking",
};

type Transaction = { amount_cents: number; kind: string };

/** Een terugboeking is geen opwaardering, ook al komt er geld bij. */
export const countsAsTopup = (tx: Transaction) =>
  tx.amount_cents > 0 && tx.kind !== "booking_refund";

/** Wat een klus via Booking aan besteding toevoegt; een terugboeking gaat er weer af. */
export const bookingSpentCents = (tx: Transaction) =>
  tx.kind === "booking_claim" || tx.kind === "booking_refund" ? -tx.amount_cents : 0;
