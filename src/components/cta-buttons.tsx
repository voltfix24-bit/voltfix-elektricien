import { CalendarClock, Clock, FileText, Phone } from "lucide-react";
import { useRouterState } from "@tanstack/react-router";

import { Button } from "@/components/ui/button";
import { arrivalByPhoneEn, arrivalByPhoneNl, isArrivalByPhonePath, responsePromiseEn, responsePromiseNl, telHref, whatsappHref } from "@/lib/business";
import { whatsappMessageFor } from "@/lib/whatsapp-messages";
import { useLocale, useT } from "@/lib/i18n";
import { useTrackConversion } from "@/lib/analytics";
import { contactQuoteHref } from "@/lib/job-prefill";
import { WhatsAppIcon } from "@/components/icons/whatsapp-icon";

import { hasBookingFlow } from "@/lib/booking-paths";



type Props = {
  message?: string;
  className?: string;
  size?: "default" | "lg" | "xl";
  /** Where the CTA lives, used for GTM event context (e.g. "hero", "cta-band"). */
  location?: string;
  /** Use on blue brand surfaces (hero / CTA band) so the Offerte button stays legible. */
  onBrand?: boolean;
};

// The three primary conversion actions: Bel direct (red), WhatsApp (green), Offerte.
// Each action carries data-gtm + a gtm-* class so Google Tag Manager can
// track clicks without further code changes.
export function CtaButtons({ message, className, size = "lg", location = "page", onBrand }: Props) {
  const t = useT();
  const locale = useLocale();
  const track = useTrackConversion();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  // Fallback: route-specific message when no explicit prop is passed.
  const fallbackMessage = whatsappMessageFor(pathname, locale);
  // Home- en spoedpagina's tonen geen aankomstbelofte in minuten.
  const promise = isArrivalByPhonePath(pathname)
    ? locale === "en"
      ? arrivalByPhoneEn
      : arrivalByPhoneNl
    : locale === "en"
      ? responsePromiseEn
      : responsePromiseNl;
  const hasBooking = hasBookingFlow(pathname);
  // Op de spoedpagina's is "offerte" te traag geformuleerd voor spoedintentie.
  const isEmergencyPage = pathname.includes("spoed-elektricien-amsterdam");
  const quoteLabel = isEmergencyPage
    ? locale === "en"
      ? "Get help now"
      : "Direct hulp aanvragen"
    : t.requestQuote;
  // Audit deel 2: de belofte stond twee keer naast elkaar (onder Bel én onder
  // WhatsApp). Nu één keer, onder het hele knoppenblok.
  const badgeClass = onBrand
    ? "inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 t-meta font-medium text-white ring-1 ring-white/25 backdrop-blur"
    : "inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 t-meta font-medium text-emerald-800 ring-1 ring-emerald-200";
  return (
    <div className={`flex flex-col gap-3 ${className ?? ""}`}>
      <div className="flex flex-wrap gap-3">
        <Button asChild variant="call" size={size} className="order-1 w-full sm:w-auto">
          <a
            href={telHref}
            className="gtm-cta-call"
            data-gtm="cta-call"
            data-gtm-location={location}
            onClick={() => track("call", location)}
          >
            <Phone /> {t.callDirect}
          </a>
        </Button>
        <Button asChild variant="whatsapp" size={size} className="order-2 w-full sm:w-auto">
          <a
            href={whatsappHref(message ?? fallbackMessage, { campaign: pathname, content: location, term: locale })}
            target="_blank"
            rel="noopener noreferrer"
            className="gtm-cta-whatsapp"
            data-gtm="cta-whatsapp"
            data-gtm-location={location}
            onClick={() => track("whatsapp", location)}
          >
            <WhatsAppIcon className="h-5 w-5" ariaLabel="WhatsApp" /> {t.whatsapp}
          </a>
        </Button>

        <Button asChild variant={onBrand ? "outlineBrand" : "outlineLight"} size={size} className="order-3 w-full sm:w-auto">
          {hasBooking ? (
            <a
              href="#installatiemoment"
              className="gtm-cta-schedule"
              data-gtm="cta-schedule"
              data-gtm-location={location}
              onClick={() => track("schedule", location)}
            >
              <CalendarClock /> {locale === "en" ? "Book installation" : "Plan afspraak"}
            </a>
          ) : (
            <a
              href={contactQuoteHref(t.contactTo, pathname)}
              className="gtm-cta-quote"
              data-gtm="cta-quote"
              data-gtm-location={location}
              onClick={() => track("quote", location)}
            >
              <FileText /> {quoteLabel}
            </a>
          )}
        </Button>
      </div>
      <span className={badgeClass + " self-center sm:self-start"} aria-label={promise}>
        <Clock className="h-3 w-3" aria-hidden /> {promise}
      </span>
    </div>
  );
}

