import { fullPostcode } from "@/lib/contact-address";
import { appendFormTest } from "@/lib/form-test-link";
import { useEffect, useMemo, useRef, useState } from "react";
import { CalendarClock, CalendarPlus, CheckCircle2, Phone, Sparkles, Zap } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  amsterdamNow,
  buildDayOption,
  canStillRequest,
  closedDayParts,
  generateDayOptions,
  openSlots,
  parseKey,
  SURCHARGE_FROM_HOUR,
  type DayOption,
  type Lang,
  type SlotOption,
} from "@/lib/schedule";
import { business, telHref } from "@/lib/business";
import { cn } from "@/lib/utils";
import { appendAdClick } from "@/lib/ad-click";
import { WhatsAppIcon } from "@/components/icons/whatsapp-icon";
import { trackConversion as trackConversionEvent, trackLeadSuccess } from "@/lib/analytics";
import {
  classifyThrown,
  postBookingForm,
  SUBMIT_TIMEOUT_MS,
  submitFailureMessage,
  UPLOAD_TIMEOUT_MS,
} from "@/lib/booking/submit-feedback";
import { useTurnstileToken } from "@/lib/booking/use-turnstile-token";
import { isBlockedPhoneRegion } from "@/lib/phone-region";
import { eurEn, eurNl, prices } from "@/lib/pricing";





interface Props {
  location?: string;
  lang?: Lang;
}

type Step = "pick" | "contact" | "done";

// 16 px voorkomt dat Safari op de iPhone inzoomt zodra je een veld aantikt.
const inputClass = "h-11 w-full rounded-lg border border-input bg-background px-3 text-base";

const COPY = {
  nl: {
    title: "Vraag een tijd aan",
    subtitle: "Geef je voorkeur door — we bevestigen de definitieve tijd persoonlijk",
    chosenDate: "Gekozen datum",
    timesLabel: "Voorkeurstijd (aankomst in dit uur)",
    pickOther: "Andere datum kiezen…",
    pickOtherActive: "Andere datum kiezen",
    eveningSurcharge: `avondtoeslag ${eurNl(prices.eveningSurcharge)}`,
    eveningShort: `+ ${eurNl(prices.eveningSurcharge)}`,
    eveningNote: `+ ${eurNl(prices.eveningSurcharge)} = avondtoeslag vanaf ${SURCHARGE_FROM_HOUR}:00 uur.`,
    partOver: {
      morning: "De ochtend is voorbij.",
      afternoon: "De middag is voorbij.",
      evening: "De avond is voorbij.",
    },
    partClosed: {
      morning: "Voor vanochtend kun je geen tijd meer aanvragen.",
      afternoon: "Voor vanmiddag kun je geen tijd meer aanvragen.",
      evening: "Voor vanavond kun je geen tijd meer aanvragen.",
    },
    choiceLapsed:
      "De tijd die je koos kan niet meer. Kies een nieuwe voorkeurstijd; je gegevens blijven staan.",
    ctaContinue: "Verder — vul je gegevens in",
    ctaPickFirst: "Kies eerst een voorkeurstijd",
    change: "wijzig",
    name: "Naam",
    phone: "Telefoon",
    email: "E-mail (optioneel — voor bevestiging)",
    postcode: "Postcode",
    address: "Straat + huisnr",
    notes: "Opmerking (optioneel) — bijv. type kookplaat",
    consent: "Ik ga akkoord dat VoltFix mijn gegevens gebruikt om contact op te nemen over deze afspraak.",
    consentRequired: "Bevestig eerst de toestemming om verder te gaan.",
    phoneRegionError: "Dit telefoonnummer wordt niet geaccepteerd.",
    postcodeError: "Vul je volledige postcode in, bijvoorbeeld 1012 AB.",
    addressError: "Vul je straat en huisnummer in, bijvoorbeeld Damrak 12.",
    reserve: "Verstuur voorkeur",
    reserving: "Bezig met versturen…",
    reserveNote: "Geen betaling nodig · we bevestigen zsm per WhatsApp of telefoon",
    orDivider: "of stuur direct met je voorkeur",
    whatsapp: "Stuur via WhatsApp",
    call: "Bel direct",
    preferenceNote:
      "Tijdvakken zijn voorkeuren, geen agenda: je afspraak is pas definitief na onze bevestiging.",
    persistTitle: "Lukt versturen nog steeds niet?",
    persistText:
      "Er is niets automatisch verstuurd. Je kunt je voorkeur zelf via WhatsApp sturen; je gegevens blijven hier staan.",
    persistWhatsapp: "Open WhatsApp met mijn voorkeur",
    waIntro: "Hoi VoltFix, ik wil graag een afspraak inplannen",

    urgentTitle: "Snelle hulp nodig?",
    urgentText:
      "Voor afspraken binnen 48 uur is bellen of WhatsApp sneller. We kunnen je meteen inplannen of direct langskomen.",
    urgentCall: "Bel sneller",
    urgentWhatsApp: "WhatsApp sneller",
    stillBook: "Toch online boeken",

    doneTitle: "Voorkeur ontvangen — we bevestigen zsm",
    doneYou: "je",
    donePrefix: (name: string, phone: string) => (
      <>
        We bellen of appen {name} op <strong>{phone}</strong> om je installatie op{" "}
      </>
    ),
    doneSuffix: "definitief in te plannen.",
    photosLabel: "Foto's toevoegen (optioneel)",
    photosHint: "Max 3 foto's · JPG of PNG · 5 MB per foto",
    photosTypeError: "Alleen JPG- of PNG-foto's zijn toegestaan.",
    photosSizeError: (n: string) => `${n} is groter dan 5 MB.`,
    doneCertified:

      "Bedankt! Een van onze gecertificeerde monteurs neemt zo snel mogelijk contact met u op.",
    spamError:
      "Uw bericht lijkt op een commerciële aanvraag. Bel ons gerust als het om een echte klus gaat.",
    doneFallback: "Nog niets ontvangen? Bel direct — dan lossen we het meteen op.",

    locale: "nl-NL" as const,
  },
  en: {
    title: "Request a time",
    subtitle: "Send us your preference — we confirm the final time personally",
    chosenDate: "Chosen date",
    timesLabel: "Preferred time (arrival within this hour)",
    pickOther: "Pick another date…",
    pickOtherActive: "Pick another date",
    eveningSurcharge: `evening surcharge ${eurEn(prices.eveningSurcharge)}`,
    eveningShort: `+ ${eurEn(prices.eveningSurcharge)}`,
    eveningNote: `+ ${eurEn(prices.eveningSurcharge)} = evening surcharge from ${SURCHARGE_FROM_HOUR}:00.`,
    partOver: {
      morning: "The morning has passed.",
      afternoon: "The afternoon has passed.",
      evening: "The evening has passed.",
    },
    partClosed: {
      morning: "You can no longer request a time for this morning.",
      afternoon: "You can no longer request a time for this afternoon.",
      evening: "You can no longer request a time for this evening.",
    },
    choiceLapsed:
      "The time you picked is no longer possible. Pick a new preferred time; your details are kept.",
    ctaContinue: "Continue — enter your details",
    ctaPickFirst: "Pick a preferred time first",
    change: "change",
    name: "Name",
    phone: "Phone",
    email: "Email (optional — for confirmation)",
    postcode: "Postcode",
    address: "Street + number",
    notes: "Note (optional) — e.g. type of hob",
    consent: "I agree that VoltFix may use my details to contact me about this appointment.",
    consentRequired: "Please confirm consent to continue.",
    phoneRegionError: "This phone number is not accepted.",
    postcodeError: "Please enter your full postcode, for example 1012 AB.",
    addressError: "Please enter your street and house number, for example Damrak 12.",

    reserve: "Send preference",
    reserving: "Sending…",
    reserveNote: "No payment needed · we confirm asap by WhatsApp or phone",
    orDivider: "or send your preference directly",
    whatsapp: "Send via WhatsApp",
    call: "Call now",
    preferenceNote:
      "Time slots are preferences, not a live calendar: your appointment is only final once we confirm it.",
    persistTitle: "Still unable to send?",
    persistText:
      "Nothing has been sent automatically. You can send your preference yourself via WhatsApp; your details stay here.",
    persistWhatsapp: "Open WhatsApp with my preference",
    waIntro: "Hi VoltFix, I'd like to book an appointment",

    urgentTitle: "Need fast help?",
    urgentText:
      "For appointments within 48 hours, calling or WhatsApp is faster. We can schedule you immediately or come right over.",
    urgentCall: "Call faster",
    urgentWhatsApp: "WhatsApp faster",
    stillBook: "Book online anyway",

    doneTitle: "Preference received — we confirm asap",
    doneYou: "you",
    donePrefix: (name: string, phone: string) => (
      <>
        We'll call or WhatsApp {name} on <strong>{phone}</strong> to finalise your installation on{" "}
      </>
    ),
    doneSuffix: "",
    photosLabel: "Add photos (optional)",
    photosHint: "Max 3 photos · JPG or PNG · 5 MB each",
    photosTypeError: "Only JPG or PNG photos are allowed.",
    photosSizeError: (n: string) => `${n} is larger than 5 MB.`,
    doneCertified:

      "Thank you! One of our certified electricians will contact you as soon as possible.",
    spamError:
      "Your message looks like a commercial enquiry. Please call us if this is a real job request.",
    doneFallback: "Nothing received? Call directly — we'll sort it right away.",

    locale: "en-GB" as const,
  },
} as const;


function waHref(message: string) {
  const digits = business.phoneE164.replace(/\D/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

function isWithin48Hours(day: DayOption, slot: SlotOption, now: Date): boolean {
  const startHour = Number(slot.id.split(":")[0] ?? 0);
  const selected = parseKey(day.key);
  selected.setHours(startHour, 0, 0, 0);
  const diffHours = (selected.getTime() - now.getTime()) / 36e5;
  return diffHours > 0 && diffHours <= 48;
}

function buildScheduleMessage(

  t: (typeof COPY)[Lang],
  location: string,
  day: DayOption,
  slot: SlotOption,
  form: { name: string; phone: string; email: string; postcode: string; address: string; notes: string },
) {
  const lines = [
    `${t.waIntro} (${location}).`,
    ``,
    `📅 ${day.label} ${day.dateLabel} · ${slot.label} (${slot.time})`,
  ];
  if (form.name) lines.push(`👤 ${form.name}`);
  if (form.phone) lines.push(`📞 ${form.phone}`);
  if (form.email) lines.push(`✉️ ${form.email}`);
  const addr = [form.address, form.postcode].filter(Boolean).join(", ");

  if (addr) lines.push(`📍 ${addr}`);
  if (form.notes) lines.push(``, form.notes);
  return lines.join("\n");
}

function UrgentBanner({
  t,
  scheduleMessage,
  onStillBook,
  trackConversion,
}: {
  t: (typeof COPY)[Lang];
  scheduleMessage: string;
  /** Weglaten in de gegevensstap: daar staan de velden er al onder. */
  onStillBook?: () => void;
  trackConversion: (kind: "whatsapp" | "call") => void;
}) {

  return (
    <div className="rounded-xl border-2 border-butter bg-butter/10 p-4 shadow-sm">
      <div className="flex items-start gap-3">
        <span className="inline-flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-butter text-butter-foreground">
          <Zap className="h-4 w-4" />
        </span>
        <div className="flex-1">
          <h4 className="font-bold text-foreground">{t.urgentTitle}</h4>
          <p className="mt-1 text-sm text-muted-foreground">{t.urgentText}</p>

          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <a
              href={waHref(scheduleMessage)}
              target="_blank"
              rel="noreferrer"
              onClick={() => trackConversion("whatsapp")}
              data-conversion="whatsapp"
              data-source="schedule_picker_urgent"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-whatsapp px-4 text-sm font-bold text-whatsapp-foreground shadow-sm transition hover:brightness-90"
            >
              <WhatsAppIcon className="h-4 w-4" ariaLabel="WhatsApp" /> {t.urgentWhatsApp}
            </a>
            <a
              href={telHref}
              onClick={() => trackConversion("call")}
              data-conversion="call"
              data-source="schedule_picker_urgent"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border-2 border-primary bg-background px-4 text-sm font-bold text-primary shadow-sm transition hover:bg-primary/5"
            >
              <Phone className="h-4 w-4" /> {t.urgentCall}
            </a>
          </div>

          {onStillBook && (
            <button
              type="button"
              onClick={onStillBook}
              className="mt-1 inline-flex min-h-11 items-center t-meta font-semibold text-primary underline underline-offset-2 transition hover:text-primary/80"
            >
              {t.stillBook}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * De klok van Amsterdam per uur, want per heel uur vallen er vandaag tijden af. Ook bij terugkeer
 * naar de pagina: een telefoon zet timers in de achtergrond stil.
 */
function useAmsterdamHour(): [Date, (now: Date) => void] {
  const [now, setNow] = useState(() => amsterdamNow());
  useEffect(() => {
    const refresh = () => {
      const fresh = amsterdamNow();
      setNow((shown) =>
        shown.toDateString() === fresh.toDateString() && shown.getHours() === fresh.getHours()
          ? shown
          : fresh,
      );
    };
    const timer = window.setInterval(refresh, 30_000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);
  return [now, setNow];
}

export function SchedulePicker({ location = "perilex", lang = "nl" }: Props) {
  const t = COPY[lang];
  const [now, setNow] = useAmsterdamHour();
  const quickDays = useMemo(() => generateDayOptions(now, lang), [now, lang]);

  const [customDate, setCustomDate] = useState<Date | undefined>();
  const [calendarOpen, setCalendarOpen] = useState(false);

  const quickKeys = useMemo(() => new Set(quickDays.map((d) => d.key)), [quickDays]);
  const customDay = useMemo<DayOption | null>(() => {
    if (!customDate) return null;
    const day = buildDayOption(customDate, now, lang);
    if (quickKeys.has(day.key) || day.key < (quickDays[0]?.key ?? "")) return null;
    return day;
  }, [customDate, quickDays, quickKeys, now, lang]);

  const days = useMemo<DayOption[]>(
    () => (customDay ? [...quickDays, customDay] : quickDays),
    [quickDays, customDay],
  );

  // Open standaard op de eerste dag met minstens drie tijden: één losse tijd aan
  // het eind van vandaag leest als "geen tijd voor mij".
  const defaultDayKey =
    (quickDays.find((d) => openSlots(d).length >= 3) ?? quickDays[0])?.key ?? "";
  const [dayKey, setDayKey] = useState<string>(defaultDayKey);
  const [slotId, setSlotId] = useState<SlotOption["id"] | null>(null);
  const [step, setStep] = useState<Step>("pick");
  const [choiceLapsed, setChoiceLapsed] = useState(false);
  // De bevestiging toont wat er verstuurd is, ook als de klok daarna doorloopt.
  const [sent, setSent] = useState<{ day: DayOption; slot: SlotOption } | null>(null);
  const [form, setForm] = useState({ name: "", phone: "", email: "", postcode: "", address: "", notes: "" });
  const [consent, setConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Max 3 foto's, JPG/PNG, 5 MB per stuk.
  const [photos, setPhotos] = useState<File[]>([]);

  function pickPhotos(files: File[]) {
    const allowed = ["image/jpeg", "image/png"];
    const valid: File[] = [];
    for (const f of files.slice(0, 3)) {
      if (!allowed.includes(f.type)) {
        setError(t.photosTypeError);
        continue;
      }
      if (f.size > 5 * 1024 * 1024) {
        setError(t.photosSizeError(f.name));
        continue;
      }
      valid.push(f);
    }
    setPhotos(valid);
  }

  const turnstileRef = useRef<HTMLDivElement | null>(null);
  // Onzichtbare beveiligingscontrole (anti-spam) met begrensde wachttijd.
  const requestSecurityToken = useTurnstileToken(turnstileRef);
  // Dubbelklik-slot: de knopstatus alleen is te laat voor twee snelle klikken.
  const sendingRef = useRef(false);
  const [failures, setFailures] = useState(0);
  // Zelfde aanvraag = zelfde herhaalsleutel; nieuwe aanvraag = nieuwe sleutel.
  const idempotencyKeyRef = useRef("");

  // Elke stap is veel korter of langer dan de vorige. Zonder dit staat de klant na
  // "Verder" en na het versturen ver onder de keuze of de bevestiging.
  const sectionRef = useRef<HTMLElement | null>(null);
  const shownStep = useRef<Step>("pick");
  useEffect(() => {
    if (shownStep.current === step) return;
    shownStep.current = step;
    sectionRef.current?.scrollIntoView({ block: "start" });
    sectionRef.current?.focus({ preventScroll: true });
  }, [step]);

  // De gekozen dag kan om middernacht of na de laatste tijd uit de lijst vallen.
  const activeDay: DayOption | undefined =
    days.find((d) => d.key === dayKey) ?? days.find((d) => d.key === defaultDayKey);
  const freeSlots = openSlots(activeDay);
  const activeSlot =
    activeDay?.key === dayKey ? freeSlots.find((s) => s.id === slotId) : undefined;
  const closedParts = activeDay
    ? closedDayParts(activeDay, now).map(({ part, over }) =>
        over ? t.partOver[part] : t.partClosed[part],
      )
    : [];

  // Loopt de gekozen tijd af terwijl de pagina openstaat, dan vragen we opnieuw om een
  // voorkeur. Wat de klant al heeft ingevuld blijft staan.
  const choiceGone = slotId !== null && !activeSlot;
  useEffect(() => {
    if (!choiceGone || submitting || step === "done") return;
    setSlotId(null);
    setChoiceLapsed(true);
    setStep("pick");
  }, [choiceGone, submitting, step]);

  const minCalendarDate = quickDays[0] ? parseKey(quickDays[0].key) : new Date();
  const maxCalendarDate = new Date();
  maxCalendarDate.setDate(maxCalendarDate.getDate() + 60);

  const scheduleMessage =
    activeDay && activeSlot
      ? buildScheduleMessage(t, location, activeDay, activeSlot, form)
      : "";

  const urgent = Boolean(activeDay && activeSlot && isWithin48Hours(activeDay, activeSlot, now));

  function trackConversion(kind: "whatsapp" | "call") {
    // Centrale trackingfunctie i.p.v. losse dataLayer-pushes: klikken blijven
    // interactie-events (geen generate_lead).
    trackConversionEvent({
      type: kind,
      language: lang,
      pagePath: typeof window !== "undefined" ? window.location.pathname : "/",
      location: `schedule-picker-${location}`,
    });
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!activeDay || !activeSlot || submitting || sendingRef.current) return;
    // Net over het hele uur heen: de keuze valt af voordat er iets verstuurd wordt.
    const pressedAt = amsterdamNow();
    if (!canStillRequest(activeDay.key, activeSlot.id, pressedAt)) {
      setNow(pressedAt);
      return;
    }
    if (!consent) {
      setError(t.consentRequired);
      return;
    }
    if (isBlockedPhoneRegion(form.phone)) {
      setError(t.phoneRegionError);
      return;
    }
    if (!fullPostcode.test(form.postcode.trim())) {
      setError(t.postcodeError);
      return;
    }
    // Een straat zonder nummer is geen adres; de server zoekt met postcode en huisnummer.
    if (!/\p{L}{2}\D*[1-9]/u.test(form.address)) {
      setError(t.addressError);
      return;
    }
    // Tekstuele spamcontrole gebeurt bewust alleen server-side (stille blokkade),
    // zodat spammers niet kunnen zien welke woorden geweigerd worden.

    if (!idempotencyKeyRef.current) idempotencyKeyRef.current = crypto.randomUUID().replace(/-/g, "");
    const idempotencyKey = idempotencyKeyRef.current;
    sendingRef.current = true;
    setSubmitting(true);
    setError(null);
    // Geen conversie-events vóór de POST.

    // Submit to existing quote endpoint so the customer + owner both get an email.
    try {
      // Vers token van de beveiligingscontrole; zonder token wordt niets verstuurd.
      const turnstileToken = await requestSecurityToken();
      // Die controle kan tientallen seconden duren: de tijd kan intussen vervallen zijn.
      const sendingAt = amsterdamNow();
      if (!canStillRequest(activeDay.key, activeSlot.id, sendingAt)) {
        setNow(sendingAt);
        return;
      }
      const fd = new FormData();
      if (turnstileToken) fd.append("turnstileToken", turnstileToken);
      fd.append("name", form.name);
      fd.append("phone", form.phone);
      // Alleen een echt e-mailadres meesturen — nooit een placeholder.
      fd.append("email", form.email.trim());
      fd.append("postalCode", form.postcode);
      fd.append("addressLine", form.address);
      fd.append("jobType", `Afspraak · ${location}`);

      const messageBody = [
        `📅 Ingeplande voorkeur: ${activeDay.label} ${activeDay.dateLabel} · ${activeSlot.label} (${activeSlot.time})`,
        `📍 ${form.address}, ${form.postcode}`,
        form.notes ? `\n${form.notes}` : "",
      ]
        .filter(Boolean)
        .join("\n");
      fd.append("message", messageBody);
      fd.append("locale", lang);
      fd.append("appointmentDate", `${activeDay.label} ${activeDay.dateLabel} (${activeDay.key})`);
      fd.append("appointmentSlot", `${activeSlot.label}`);
      fd.append(
        "appointmentNote",
        [activeSlot.time, form.notes.trim()].filter(Boolean).join(" · "),
      );
      if (typeof window !== "undefined") fd.append("sourcePath", window.location.pathname);
      for (const photo of photos) fd.append("attachments", photo);
      fd.append("idempotencyKey", idempotencyKey);
      appendAdClick(fd);
      appendFormTest(fd);

      // Alleen een uitdrukkelijke bevestiging van de server telt als geslaagd.
      const data = await postBookingForm<{ success?: boolean; id?: string }>("/api/public/quote-request", fd, {
        timeoutMs: photos.length ? UPLOAD_TIMEOUT_MS : SUBMIT_TIMEOUT_MS,
        onRejected: (status) => {
          if (status === 409) idempotencyKeyRef.current = "";
        },
      });
      // Bevestigde boeking: één keer schedule_request_success met server-lead-ID.
      if (data.id) {
        trackLeadSuccess({
          type: "schedule",
          leadId: String(data.id),
          language: lang,
          pagePath: typeof window !== "undefined" ? window.location.pathname : "/",
          location: `schedule-picker-${location}`,
        });
      }
      idempotencyKeyRef.current = "";
      setFailures(0);
      setSent({ day: activeDay, slot: activeSlot });
      setStep("done");
    } catch (err) {
      const failure = classifyThrown(err);
      console.error("Schedule submit failed", failure.kind, failure.status);
      // Invoer en gekozen voorkeur blijven staan; opnieuw versturen kan direct.
      setError(submitFailureMessage(failure, lang));
      setFailures((count) => count + 1);
    } finally {
      sendingRef.current = false;
      setSubmitting(false);
    }
  }


  if (step === "done" && sent) {
    const doneWa = buildScheduleMessage(t, location, sent.day, sent.slot, form);
    return (
      <section
        ref={sectionRef}
        tabIndex={-1}
        role="status"
        className="scroll-mt-24 rounded-2xl border-2 border-primary/20 bg-primary/5 p-6 shadow-sm outline-none sm:p-8"
      >
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-primary" />
          <div className="w-full">
            <h3 className="text-xl font-bold text-foreground">{t.doneTitle}</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              {t.donePrefix(form.name || t.doneYou, form.phone)}
              <strong>
                {sent.day.label.toLowerCase()} {sent.day.dateLabel} · {sent.slot.label} ({sent.slot.time})
              </strong>{" "}
              {t.doneSuffix}
            </p>
            <p className="mt-3 text-sm font-medium text-foreground">{t.doneCertified}</p>
            <p className="mt-2 t-meta text-muted-foreground">{t.doneFallback}</p>


            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              <a
                href={waHref(doneWa)}
                target="_blank"
                rel="noreferrer"
                onClick={() => trackConversion("whatsapp")}
                data-conversion="whatsapp"
                data-source="schedule_picker_done"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-whatsapp px-4 text-sm font-bold text-whatsapp-foreground shadow-sm transition hover:brightness-90"
              >
                <WhatsAppIcon className="h-4 w-4" ariaLabel="WhatsApp" /> {t.whatsapp}
              </a>
              <a
                href={telHref}
                onClick={() => trackConversion("call")}
                data-conversion="call"
                data-source="schedule_picker_done"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border-2 border-primary bg-background px-4 text-sm font-bold text-primary shadow-sm transition hover:bg-primary/5"
              >
                <Phone className="h-4 w-4" /> {t.call} · {business.phoneDisplay}
              </a>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      ref={sectionRef}
      tabIndex={-1}
      aria-label={t.title}
      className="scroll-mt-24 rounded-2xl border border-border bg-background p-5 shadow-sm outline-none sm:p-7"
    >
      {/* Onzichtbare Turnstile-widget (anti-spam) */}
      <div ref={turnstileRef} className="hidden" aria-hidden="true" />
      <div className="mb-4 flex items-center gap-2">
        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-butter text-butter-foreground">
          <CalendarClock className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <h3 className="text-lg font-bold leading-tight text-foreground sm:text-xl">{t.title}</h3>
          <p className="t-meta text-muted-foreground">{t.subtitle}</p>
        </div>
      </div>

      {step === "pick" && (
        <>
          {choiceLapsed && !slotId && (
            <p role="status" className="mb-3 text-sm font-semibold text-foreground">
              {t.choiceLapsed}
            </p>
          )}
          {/* Dagkeuze */}
          {/* Op een smalle telefoon onder elkaar: "Overmorgen" past daar niet in een kolom. */}
          <div
            className={cn(
              "grid gap-2",
              days.length >= 4
                ? "min-[375px]:grid-cols-2 sm:grid-cols-4"
                : "min-[375px]:grid-cols-3",
            )}
          >
            {days.map((d) => {
              const active = d.key === activeDay?.key;
              const isCustom = customDay?.key === d.key;
              return (
                <button
                  key={d.key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setDayKey(d.key);
                    setSlotId(null);
                  }}
                  className={cn(
                    "flex min-h-11 items-center justify-between gap-1 rounded-xl border-2 px-3 py-2 text-center transition min-[375px]:flex-col min-[375px]:justify-center min-[375px]:px-1 min-[375px]:py-3",
                    active
                      ? "border-primary bg-primary/5 text-primary"
                      : "border-input bg-background text-foreground hover:border-primary",
                  )}
                >
                  <span className="text-[13px] font-bold leading-tight">
                    {isCustom ? t.chosenDate : d.label}
                  </span>
                  <span className="whitespace-nowrap text-sm font-semibold leading-tight">
                    {d.dayName} {d.dateLabel}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Andere datum trigger */}
          <div className="mt-2">
            <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-dashed border-primary/60 bg-primary/5 px-4 py-1.5 t-meta font-semibold text-primary transition hover:bg-primary/10"
                >
                  <CalendarPlus className="h-3.5 w-3.5" />
                  {customDay ? t.pickOtherActive : t.pickOther}
                </button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={customDate}
                  onSelect={(d) => {
                    if (!d) return;
                    setCustomDate(d);
                    setDayKey(buildDayOption(d, now, lang).key);
                    setSlotId(null);
                    setCalendarOpen(false);
                  }}
                  disabled={{ before: minCalendarDate, after: maxCalendarDate }}
                  weekStartsOn={1}
                  initialFocus
                  className={cn("p-3 pointer-events-auto")}
                />
              </PopoverContent>
            </Popover>
          </div>

          {/* Slotkeuze — 1-uurs aankomstslots die vandaag nog kunnen, en alle tijden daarna */}
          <p id="schedule-times" className="mt-4 t-meta text-muted-foreground">
            {t.timesLabel}
          </p>
          <div
            role="group"
            aria-labelledby="schedule-times"
            className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4"
          >
            {freeSlots.map((s) => {
              const active = s.id === slotId;
              return (
                <button
                  key={s.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    if (activeDay) setDayKey(activeDay.key);
                    setSlotId(s.id);
                    setChoiceLapsed(false);
                  }}
                  className={cn(
                    "relative flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl border-2 px-1.5 py-2 text-center transition",
                    active
                      ? "border-primary bg-primary/5"
                      : "border-input bg-background hover:border-primary",
                  )}
                >
                  <span className="whitespace-nowrap text-[13px] font-bold min-[375px]:text-sm">
                    {s.label.replace(" – ", "–")}
                  </span>
                  {s.surcharge && (
                    <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-butter/70 px-2 py-0.5 t-meta font-bold text-butter-foreground">
                      <Sparkles className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span aria-hidden="true">{t.eveningShort}</span>
                      <span className="sr-only">{t.eveningSurcharge}</span>
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          {freeSlots.some((s) => s.surcharge) && (
            <p className="mt-2 t-meta text-muted-foreground">{t.eveningNote}</p>
          )}
          {closedParts.length > 0 && (
            <p className="mt-2 t-meta text-muted-foreground">{closedParts.join(" ")}</p>
          )}
          <p data-testid="schedule-preference-note" className="mt-2 t-meta text-muted-foreground">
            {t.preferenceNote}
          </p>

          {!slotId && (
            <p id="schedule-pick-first" className="mt-5 text-sm font-semibold text-foreground">
              {t.ctaPickFirst}
            </p>
          )}
          <button
            type="button"
            disabled={!slotId}
            aria-describedby={slotId ? undefined : "schedule-pick-first"}
            onClick={() => setStep("contact")}
            className={cn(
              "inline-flex h-12 w-full items-center justify-center rounded-xl px-5 text-sm font-bold shadow-sm transition",
              slotId
                ? "mt-5 bg-primary text-primary-foreground hover:bg-primary/90"
                : "mt-2 cursor-not-allowed bg-muted text-foreground/70",
            )}
          >
            {t.ctaContinue}
          </button>

          {/* Snelle route tonen bij keuzes binnen 48 uur */}
          {urgent && activeDay && activeSlot && (
            <div className="mt-3">
              <UrgentBanner
                t={t}
                scheduleMessage={scheduleMessage}
                onStillBook={() => setStep("contact")}
                trackConversion={trackConversion}
              />
            </div>
          )}

          {/* Direct WhatsApp/Bel shortcut zodra een slot is gekozen (niet-urgent) */}
          {activeDay && activeSlot && !urgent && (
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <a
                href={waHref(scheduleMessage)}
                target="_blank"
                rel="noreferrer"
                onClick={() => trackConversion("whatsapp")}
                data-conversion="whatsapp"
                data-source="schedule_picker_pick"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border-2 border-whatsapp bg-background px-4 text-sm font-bold text-whatsapp transition hover:bg-whatsapp/10"
              >
                <WhatsAppIcon className="h-4 w-4" ariaLabel="WhatsApp" /> {t.whatsapp}
              </a>
              <a
                href={telHref}
                onClick={() => trackConversion("call")}
                data-conversion="call"
                data-source="schedule_picker_pick"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border-2 border-primary bg-background px-4 text-sm font-bold text-primary transition hover:bg-primary/5"
              >
                <Phone className="h-4 w-4" /> {t.call}
              </a>
            </div>
          )}
        </>
      )}


      {step === "contact" && activeDay && activeSlot && (
        <form onSubmit={submit} className="grid gap-3">
          {urgent && (
            <UrgentBanner
              t={t}
              scheduleMessage={scheduleMessage}
              trackConversion={trackConversion}
            />
          )}

          <div className="rounded-lg border border-border bg-muted/30 p-3 text-sm">
            <div className="font-semibold text-foreground">
              {activeDay.label} {activeDay.dateLabel} · {activeSlot.label} ({activeSlot.time})
            </div>
            <p className="mt-1 t-meta text-muted-foreground">{t.preferenceNote}</p>
            <button
              type="button"
              onClick={() => setStep("pick")}
              className="inline-flex min-h-11 items-center t-meta font-medium text-primary underline underline-offset-2"
            >
              {t.change}
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label htmlFor="sp-name" className="t-meta font-medium text-muted-foreground">
                {t.name}
              </label>
              <input
                id="sp-name"
                name="name"
                autoComplete="name"
                required
                placeholder={t.name}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className={inputClass}
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="sp-phone" className="t-meta font-medium text-muted-foreground">
                {t.phone}
              </label>
              <input
                id="sp-phone"
                name="tel"
                autoComplete="tel"
                required
                type="tel"
                placeholder={t.phone}
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className={inputClass}
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="sp-postcode" className="t-meta font-medium text-muted-foreground">
                {t.postcode}
              </label>
              <input
                id="sp-postcode"
                name="postal-code"
                autoComplete="postal-code"
                required
                placeholder={t.postcode}
                value={form.postcode}
                onChange={(e) => setForm({ ...form, postcode: e.target.value })}
                className={inputClass}
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="sp-address" className="t-meta font-medium text-muted-foreground">
                {t.address}
              </label>
              <input
                id="sp-address"
                name="street-address"
                autoComplete="street-address"
                required
                placeholder={t.address}
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>
          <div className="space-y-1">
            <label htmlFor="sp-email" className="t-meta font-medium text-muted-foreground">
              {t.email}
            </label>
            <input
              id="sp-email"
              name="email"
              autoComplete="email"
              type="email"
              placeholder={t.email}
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className={inputClass}
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="sp-notes" className="t-meta font-medium text-muted-foreground">
              {t.notes}
            </label>
            <textarea
              id="sp-notes"
              name="notes"
              rows={2}
              placeholder={t.notes}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="w-full rounded-lg border border-input bg-background p-3 text-base"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="sp-photos" className="t-meta font-medium text-muted-foreground">
              {t.photosLabel}
            </label>
            <input
              id="sp-photos"
              type="file"
              accept="image/jpeg,image/png"
              multiple
              onChange={(e) => pickPhotos(Array.from(e.target.files ?? []))}
              className="w-full rounded-lg border border-input bg-background p-2 t-meta"
            />
            <p className="t-meta text-muted-foreground">{t.photosHint}</p>
            {photos.length > 0 && (
              <p className="t-meta text-foreground">
                {photos.map((p) => p.name).join(", ")}
              </p>
            )}
          </div>




          <label className="flex min-h-11 items-start gap-3 py-1 t-meta text-muted-foreground">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="mt-0.5 h-5 w-5 shrink-0 rounded border-input accent-primary"
              required
            />
            <span>{t.consent}</span>
          </label>


          <button
            type="submit"
            disabled={submitting}
            className={cn(
              "mt-1 inline-flex h-12 w-full items-center justify-center rounded-xl px-5 text-sm font-bold shadow-sm transition",
              submitting
                ? "cursor-wait bg-muted text-foreground/70"
                : "bg-primary text-primary-foreground hover:bg-primary/90",
            )}
          >
            {submitting ? t.reserving : t.reserve}
          </button>
          <p className="text-center t-meta text-muted-foreground">{t.reserveNote}</p>

          {error && (
            <p
              role="alert"
              className="rounded-lg border border-destructive/40 bg-destructive/5 p-2 text-center t-meta text-destructive-ink"
            >
              {error}
            </p>
          )}

          {/* Blijvende fout: de bestaande WhatsApp-route aanbieden. De klant
              verstuurt zelf; er gaat niets automatisch weg. */}
          {error && failures >= 2 && (
            <div
              data-testid="schedule-persistent-failure"
              className="rounded-lg border border-border bg-muted/40 p-3 text-sm"
            >
              <p className="font-semibold text-foreground">{t.persistTitle}</p>
              <p className="mt-1 t-meta text-muted-foreground">{t.persistText}</p>
              <a
                href={waHref(scheduleMessage)}
                target="_blank"
                rel="noreferrer"
                onClick={() => trackConversion("whatsapp")}
                data-conversion="whatsapp"
                data-source="schedule_picker_contact"
                className="mt-2 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border-2 border-whatsapp bg-background px-4 py-2 text-sm font-bold text-whatsapp transition hover:bg-whatsapp/10"
              >
                <WhatsAppIcon className="h-4 w-4" ariaLabel="WhatsApp" /> {t.persistWhatsapp}
              </a>
            </div>
          )}

          <div className="mt-1 flex items-center gap-2 t-meta uppercase tracking-wide text-muted-foreground">
            <span className="h-px flex-1 bg-border" />
            {t.orDivider}
            <span className="h-px flex-1 bg-border" />
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            <a
              href={waHref(scheduleMessage)}
              target="_blank"
              rel="noreferrer"
              onClick={() => trackConversion("whatsapp")}
              data-conversion="whatsapp"
              data-source="schedule_picker_contact"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-whatsapp px-4 text-sm font-bold text-whatsapp-foreground shadow-sm transition hover:brightness-90"
            >
              <WhatsAppIcon className="h-4 w-4" ariaLabel="WhatsApp" /> {t.whatsapp}
            </a>
            <a
              href={telHref}
              onClick={() => trackConversion("call")}
              data-conversion="call"
              data-source="schedule_picker_contact"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border-2 border-primary bg-background px-4 text-sm font-bold text-primary shadow-sm transition hover:bg-primary/5"
            >
              <Phone className="h-4 w-4" /> {t.call} · {business.phoneDisplay}
            </a>
          </div>
        </form>
      )}
    </section>
  );
}
