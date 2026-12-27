import type { Database } from "@/integrations/supabase/types";
import { formatPerilexGross } from "@/lib/perilex-content";
import type { MoneyBreakdown } from "./money";
import type { PerilexPriceSnapshot } from "./perilex-routing";

/** Alleen de opgeslagen uitsplitsing gebruiken. Terugrekenen uit netto kan een cent afwijken. */
export function storedPerilexGross(snapshot: unknown, net: number | null): number | null {
  const money = (snapshot as { money?: MoneyBreakdown } | null)?.money;
  if (!money || money.currency !== "EUR" || net == null || !Number.isSafeInteger(net) || net <= 0)
    return null;
  const gross = money.amount_inc_vat_cents;
  return money.amount_ex_vat_cents === net &&
    Number.isSafeInteger(gross) &&
    gross >= net &&
    gross - net === money.vat_amount_cents
    ? gross
    : null;
}

type Quote = Pick<
  Database["public"]["Tables"]["quote_requests"]["Row"],
  | "booking_service"
  | "booking_route"
  | "price_status"
  | "price_total_cents"
  | "price_snapshot"
  | "message"
  | "locale"
>;

/** Dezelfde opgeslagen prijs voor e-mail en lead, ook bij herstel van een oude wachtrijtaak. */
export function perilexFollowUp(quote: Quote) {
  if (quote.booking_service !== "perilex" || quote.price_status !== "fixed") return null;
  const snapshot = quote.price_snapshot as PerilexPriceSnapshot | null;
  if (
    snapshot?.service !== "perilex" ||
    snapshot.status !== "fixed" ||
    snapshot.route !== quote.booking_route
  )
    return null;
  const gross = storedPerilexGross(snapshot, quote.price_total_cents);
  if (gross === null) return null;

  const en = quote.locale === "en";
  let work: string;
  switch (snapshot.route) {
    case "fixed_existing_standard":
      work = en
        ? "Perilex connection on a suitable existing outlet"
        : "Perilex aansluiten op een bestaande geschikte aansluiting";
      break;
    case "fixed_existing_priority":
      work = en
        ? "Perilex connection with priority, subject to availability"
        : "Perilex aansluiten met voorrang, onder voorbehoud van beschikbaarheid";
      break;
    case "site_survey":
      work = en ? "Site visit" : "Schouw op locatie";
      break;
    default:
      return null;
  }

  // Het bestaande formulier bewaart de toelichting na vier systeemregels.
  // Laat de technische codes en de door de browser opgegeven prijs weg.
  const details = (quote.message ?? "").replace(
    /^(?:Aanvraag Perilex|Perilex \/ cooker)[^\n]*\nRoute:[^\n]*\n(?:Prijsstatus|Price status):[^\n]*\n(?:Bedrag|Amount):[^\n]*(?:\n|$)/,
    "",
  );
  const description = [work, details].filter(Boolean).join("\n");
  const amount = formatPerilexGross(gross, en ? "en" : "nl");
  return { gross, description, message: `${work} · ${amount}${details ? `\n${details}` : ""}` };
}
