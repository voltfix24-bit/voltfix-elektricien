import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useRouterState } from "@tanstack/react-router";

import { whatsappHref } from "@/lib/business";
import { whatsappMessageFor } from "@/lib/whatsapp-messages";
import { useLocale } from "@/lib/i18n";
import { useTrackConversion } from "@/lib/analytics";
import { WhatsAppIcon } from "@/components/icons/whatsapp-icon";
import { getBookingActive, getBookingActiveServer, subscribeBookingActive } from "@/lib/booking-active";
import {
  getFloatClearBlocks,
  getFloatClearBlocksServer,
  subscribeFloatClear,
} from "@/lib/float-clear";

/** Ruimte rond de knop waarin hij al verdwijnt, ook voor de meebewegende balken van Safari. */
const CLEARANCE = 16;

// Floating WhatsApp CTA — rechtsonder, op alle schermen. Op mobiel zweeft hij
// boven de sticky belbalk; de belknop blijft de dominante actie. Het donkere groen
// van de andere WhatsApp-knoppen: wit op het felle merkgroen haalt maar 2:1.
export function WhatsAppFloat() {
  const locale = useLocale();
  const track = useTrackConversion();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const waMessage = whatsappMessageFor(pathname, locale);
  const bookingActive = useSyncExternalStore(subscribeBookingActive, getBookingActive, getBookingActiveServer);
  const blocks = useSyncExternalStore(subscribeFloatClear, getFloatClearBlocks, getFloatClearBlocksServer);
  const [overlapsContent, setOverlapsContent] = useState(false);
  const buttonRef = useRef<HTMLAnchorElement>(null);
  // Op de tekenpagina ligt de knop anders over het tekenvlak of "Ondertekenen".
  const hidden = bookingActive || pathname === "/ondertekenen";

  // Verdwijn (fade) wanneer de knop een aangemeld blok zou bedekken: een formulierveld, of een
  // prijskaart waarvan tekst als "Inbegrepen: ..." anders wordt afgesneden.
  useEffect(() => {
    const button = buttonRef.current;
    if (!button || blocks.length === 0 || typeof IntersectionObserver === "undefined") {
      setOverlapsContent(false);
      return;
    }
    let observer: IntersectionObserver | undefined;
    const observe = () => {
      observer?.disconnect();
      // Alleen de plek van de knop telt. offset* negeert de verschuiving tijdens het vervagen.
      const { offsetTop: top, offsetLeft: left, offsetWidth: width, offsetHeight: height } = button;
      const rootMargin = [
        top,
        window.innerWidth - left - width,
        window.innerHeight - top - height,
        left,
      ]
        .map((px) => `${-Math.max(0, Math.round(px) - CLEARANCE)}px`)
        .join(" ");
      const under = new Set<Element>();
      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) under.add(entry.target);
            else under.delete(entry.target);
          }
          setOverlapsContent(under.size > 0);
        },
        { rootMargin },
      );
      for (const block of blocks) observer.observe(block);
    };
    observe();
    window.addEventListener("resize", observe);
    return () => {
      window.removeEventListener("resize", observe);
      observer?.disconnect();
    };
  }, [blocks, hidden]);

  if (hidden) return null;

  return (
    <a
      ref={buttonRef}
      href={whatsappHref(waMessage, { campaign: pathname, content: "float-button", term: locale })}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="WhatsApp"
      aria-hidden={overlapsContent}
      tabIndex={overlapsContent ? -1 : undefined}
      className={`fixed bottom-[5.5rem] right-4 z-50 flex items-center justify-center rounded-full bg-whatsapp p-3.5 text-whatsapp-foreground shadow-lg shadow-whatsapp/30 transition-all duration-200 hover:scale-110 hover:shadow-xl lg:bottom-6 lg:right-6 ${
        overlapsContent ? "pointer-events-none translate-y-2 opacity-0" : "opacity-100"
      }`}
      data-gtm="cta-whatsapp"
      data-gtm-location="float-button"
      onClick={() => track("whatsapp", "float-button")}
    >
      <WhatsAppIcon className="h-7 w-7" ariaLabel="WhatsApp" />
    </a>
  );
}
