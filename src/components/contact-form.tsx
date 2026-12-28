import { appendFormTest } from "@/lib/form-test-link";
import { cloneElement, isValidElement, useEffect, useMemo, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Camera, Check, Loader2, MapPin, Phone, Send, Star, X } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { business, telHref, whatsappHref } from "@/lib/business";
import { appendAdClick } from "@/lib/ad-click";
import { keepFloatClear } from "@/lib/float-clear";
import { aggregateRating, ratingScore } from "@/data/reviews";
import { useFormStrings, useLocale, usePathname } from "@/lib/i18n";
import { whatsappMessageFor } from "@/lib/whatsapp-messages";
import { useTrackLeadSuccess } from "@/lib/analytics";
import { resolvePrefilledKlus } from "@/lib/job-prefill";
import { useTurnstileToken } from "@/lib/booking/use-turnstile-token";
import { isBlockedPhoneRegion } from "@/lib/phone-region";
import {
  classifyThrown,
  postBookingForm,
  SUBMIT_TIMEOUT_MS,
  submitFailureMessage,
  UPLOAD_TIMEOUT_MS,
} from "@/lib/booking/submit-feedback";
import {
  contactAddressKey,
  contactAddressLine,
  type FoundAddress,
  isAddressAnswer,
  fullPostcode,
  houseNumberPattern,
} from "@/lib/contact-address";
import { cn } from "@/lib/utils";

import { WhatsAppIcon } from "@/components/icons/whatsapp-icon";

/** Zoekt straat en plaats op; `null` als het adres niet bestaat. */
async function lookupAddress(
  key: string,
  postcode: string,
  houseNumber: string,
  signal: AbortSignal,
): Promise<FoundAddress | null> {
  const url = `https://api.pdok.nl/bzk/locatieserver/search/v3_1/free?fq=type:adres&rows=1&q=${encodeURIComponent(
    `postcode:${postcode} and huisnummer:${parseInt(houseNumber, 10)}`,
  )}`;
  const res = await fetch(url, { signal });
  if (!res.ok) return null;
  const json = (await res.json()) as {
    response?: {
      docs?: Array<{
        straatnaam?: string;
        woonplaatsnaam?: string;
        postcode?: string;
        huisnummer?: number;
      }>;
    };
  };
  const doc = json.response?.docs?.[0];
  if (!doc?.straatnaam || !doc?.woonplaatsnaam) return null;
  if (!isAddressAnswer(doc, postcode, houseNumber)) return null;
  return { key, street: doc.straatnaam, city: doc.woonplaatsnaam };
}

const MAX_FILES = 3;
const MAX_BYTES = 20 * 1024 * 1024;
const ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"];

type LocalStrings = {
  attachments: string;
  attachHint: string;
  chooseFiles: string;
  submitting: string;
  successTitle: string;
  successBody: string;
  errorTitle: string;
  tooMany: string;
  tooBig: (name: string) => string;
  wrongType: (name: string) => string;
  waLabel: string;
  houseNumber: string;
  houseNumberPh: string;
  addressLookup: string;
  addressFound: string;
  addressNotFound: string;
  errHouseNumber: string;
  headerTitle: string;
  headerSubtitle: string;
  reviewsLabel: string;
  availableNow: string;
  locationGroup: string;
  locationHint: string;
  emailLabel: string;
  successBodyNoEmail: string;
  emergencyLabel: string;
  reassurance: string;
  errPhoneRegion: string;
  errMessageRequired: string;
  messageHint: string;
  meterPhoto: string;
  meterPhotoHint: string;
  remove: string;
};

// 16 px voorkomt dat Safari op de iPhone inzoomt; 44 px hoog is prettig te raken.
const fieldClass = "h-11 text-base md:text-base";

// Het bestandsveld zelf is onzichtbaar maar wel met het toetsenbord te bereiken;
// de rand van het vak laat dan zien waar je staat.
const uploadClass =
  "group relative flex cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-input bg-background px-3 py-4 text-sm text-muted-foreground transition focus-within:border-primary focus-within:ring-2 focus-within:ring-ring hover:border-primary hover:bg-muted/40";

const isMeterCabinetJob = (value: string) =>
  /groepenkast|fuse box|verzwaring|upgrade|laadpaal|ev charger|laadpunt/i.test(value);

const LOCAL_NL: LocalStrings = {
  attachments: "Foto's toevoegen (optioneel)",
  attachHint:
    "Max 3 foto's, 20 MB per stuk — JPG, PNG, HEIC of WebP. Foto van je groepenkast meesturen helpt ons sneller een vaste prijs geven.",
  chooseFiles: "Foto's kiezen of maken",
  submitting: "Bezig met versturen…",
  successTitle: "Aanvraag verstuurd!",
  successBody:
    "Bedankt! Een van onze gecertificeerde monteurs neemt zo snel mogelijk contact met u op.",

  errorTitle: "Er ging iets mis",
  tooMany: "Maximaal 3 foto's per aanvraag.",
  tooBig: (n) => `${n} is groter dan 20 MB.`,
  wrongType: (n) => `${n} is geen ondersteunde afbeelding.`,
  waLabel: "Liever direct WhatsApp?",
  houseNumber: "Huisnummer",
  houseNumberPh: "bijv. 142",
  addressLookup: "Adres opzoeken…",
  addressFound: "Adres gevonden",
  addressNotFound: "Geen adres gevonden — controleer postcode en huisnummer.",
  errHouseNumber: "Vul een geldig huisnummer in.",
  headerTitle: "Direct een offerte",
  headerSubtitle: "Reactie binnen 15 minuten",
  reviewsLabel: "reviews",
  availableNow: "Nu beschikbaar voor klussen in Amsterdam",
  locationGroup: "Locatie",
  locationHint: "Vul uw postcode en huisnummer in zodat we een monteur in de buurt kunnen inplannen.",
  emailLabel: "E-mail (optioneel)",
  successBodyNoEmail:
    "Bedankt! Een van onze gecertificeerde monteurs neemt zo snel mogelijk contact met u op.",
  emergencyLabel: "Spoedgeval? Bel direct:",
  reassurance: "Gratis & vrijblijvend • Reactie binnen 15 minuten",
  errPhoneRegion: "Dit telefoonnummer wordt niet geaccepteerd.",
  errMessageRequired: "Beschrijf kort wat er moet gebeuren (minimaal 5 tekens).",
  messageHint: "Een paar woorden is genoeg (minimaal 5 tekens).",
  meterPhoto: "Foto van je meterkast (optioneel)",
  meterPhotoHint:
    "Handig voor ons — dan weten we vooraf of er ruimte is en welke onderdelen we meenemen.",
  remove: "Verwijderen",
};

const LOCAL_EN: LocalStrings = {
  attachments: "Add photos (optional)",
  attachHint:
    "Max 3 photos, 20 MB each — JPG, PNG, HEIC or WebP. Adding a photo of your fuse box helps us give you a fixed price faster.",
  chooseFiles: "Choose or take photos",
  submitting: "Sending…",
  successTitle: "Request sent!",
  successBody: "Thank you! One of our certified electricians will contact you as soon as possible.",

  errorTitle: "Something went wrong",
  tooMany: "Maximum 3 photos per request.",
  tooBig: (n) => `${n} exceeds 20 MB.`,
  wrongType: (n) => `${n} is not a supported image.`,
  waLabel: "Prefer WhatsApp instead?",
  houseNumber: "House number",
  houseNumberPh: "e.g. 142",
  addressLookup: "Looking up address…",
  addressFound: "Address found",
  addressNotFound: "No address found — please check the postcode and house number.",
  errHouseNumber: "Please enter a valid house number.",
  headerTitle: "Get a quote now",
  headerSubtitle: "We reply within 15 minutes",
  reviewsLabel: "reviews",
  availableNow: "Available now for jobs in Amsterdam",
  locationGroup: "Location",
  locationHint: "Add your postcode and house number so we can schedule an electrician nearby.",
  emailLabel: "Email (optional)",
  successBodyNoEmail:
    "Thank you! One of our certified electricians will contact you as soon as possible.",
  emergencyLabel: "Emergency? Call directly:",
  reassurance: "Free & no obligation • Reply within 15 minutes",
  errPhoneRegion: "This phone number is not accepted.",
  errMessageRequired: "Please describe briefly what needs doing (at least 5 characters).",
  messageHint: "A few words is enough (at least 5 characters).",
  meterPhoto: "Photo of your fuse box (optional)",
  meterPhotoHint: "This tells us beforehand whether there is room and which parts to bring.",
  remove: "Remove",
};

export function ContactForm() {
  const f = useFormStrings();
  const locale = useLocale();
  const l = locale === "en" ? LOCAL_EN : LOCAL_NL;
  const trackLead = useTrackLeadSuccess();
  const [files, setFiles] = useState<File[]>([]);
  const [meterCabinetPhoto, setMeterCabinetPhoto] = useState<File | null>(null);
  const [state, setState] = useState<"idle" | "sending" | "success" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [address, setAddress] = useState<FoundAddress | null>(null);
  const [addrStatus, setAddrStatus] = useState<"idle" | "loading" | "found" | "notfound">("idle");
  const [sentWithEmail, setSentWithEmail] = useState(false);
  const pathname = usePathname();
  const waRouteFallback = whatsappMessageFor(pathname, locale);
  // Onzichtbare Turnstile-widget: zelfde afhandeling als de andere formulieren.
  const turnstileRef = useRef<HTMLDivElement | null>(null);
  const requestSecurityToken = useTurnstileToken(turnstileRef);
  const successRef = useRef<HTMLDivElement | null>(null);
  // Herhaalsleutel: dezelfde aanvraag (dubbelklik, netwerkfout, opnieuw
  // proberen) houdt dezelfde sleutel; pas na succes of bij gewijzigde
  // gegevens (409) krijgt een nieuwe aanvraag een nieuwe sleutel.
  const idempotencyKeyRef = useRef("");
  // Adresregel van de vorige poging. Komt het gevonden adres pas daarna binnen, dan mag
  // dat dezelfde aanvraag niet veranderen: de server zou er een tweede van maken.
  const sentAddressRef = useRef<{ typed: string; line: string } | null>(null);

  // De bevestiging is veel korter dan het formulier: zonder dit blijft de klant
  // ver onder de bevestiging staan.
  useEffect(() => {
    if (state === "success") successRef.current?.focus();
  }, [state]);

  const schema = useMemo(
    () =>
      z.object({
        naam: z.string().trim().min(2, f.errName).max(80),
        telefoon: z
          .string()
          .trim()
          .min(8, f.errPhone)
          .max(20)
          .regex(/^[0-9+()\s-]+$/, f.errPhoneChars)
          // Blokkeert Zuidoost-Aziatische nummers (India, Bangladesh, etc.).
          .refine((v) => !isBlockedPhoneRegion(v), l.errPhoneRegion),
        email: z
          .string()
          .trim()
          .max(120)
          .optional()
          .refine((v) => !v || z.string().email().safeParse(v).success, f.errEmail),
        postcode: z
          .string()
          .trim()
          .min(4, f.errPostcodeFormat)
          .max(10)
          .refine((v) => fullPostcode.test(v), f.errPostcodeFormat),
        huisnummer: z
          .string()
          .trim()
          .max(18, l.errHouseNumber)
          .refine((v) => houseNumberPattern.test(v), l.errHouseNumber),
        klus: z.string().min(1, f.errJob),
        bericht: z.string().trim().min(5, l.errMessageRequired).max(1000),
        hp: z.string().max(0).optional(),
      }),
    [f, l],
  );

  type FormValues = z.infer<typeof schema>;

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { klus: "", hp: "" },
  });

  // Prefill "Soort klus" from ?klus=… or same-origin referrer, once on mount.
  useEffect(() => {
    const prefill = resolvePrefilledKlus(locale);
    if (prefill && f.jobTypes.includes(prefill)) {
      setValue("klus", prefill, { shouldValidate: false, shouldDirty: false });
    }
    // Only run once per locale — user selection wins afterwards.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locale]);

  const postcodeVal = watch("postcode");
  const huisnummerVal = watch("huisnummer");
  const naamVal = watch("naam");
  const telefoonVal = watch("telefoon");
  const klusVal = watch("klus");
  const berichtVal = watch("bericht");

  // WhatsApp-fallback: bouw een bericht uit de reeds ingevulde velden, zodat de
  // knop nooit een lege chat opent. Zonder invoer volgt de route-specifieke tekst.
  const waFallbackMessage = useMemo(() => {
    const addressLine = contactAddressLine(address, postcodeVal, huisnummerVal);
    const filled = [
      naamVal && `👤 ${naamVal}`,
      telefoonVal && `📞 ${telefoonVal}`,
      klusVal && `🔧 ${klusVal}`,
      addressLine && `📍 ${addressLine}`,
      berichtVal && `📝 ${berichtVal}`,
    ].filter(Boolean) as string[];
    if (filled.length === 0) return waRouteFallback;
    const intro =
      locale === "en"
        ? "Hi VoltFix 👋, I'd like a quote:"
        : "Hallo VoltFix 👋, ik wil graag een offerte:";
    return [intro, "", ...filled].join("\n");
  }, [
    address,
    postcodeVal,
    huisnummerVal,
    naamVal,
    telefoonVal,
    klusVal,
    berichtVal,
    locale,
    waRouteFallback,
  ]);

  useEffect(() => {
    // Een vorig resultaat hoort niet bij de nieuwe invoer.
    setAddress(null);
    const key = contactAddressKey(postcodeVal, huisnummerVal);
    if (!key) {
      setAddrStatus("idle");
      return;
    }
    const [pc, hn] = key.split("|");
    const controller = new AbortController();
    setAddrStatus("loading");
    const timer = setTimeout(async () => {
      try {
        const found = await lookupAddress(key, pc, hn, controller.signal);
        if (controller.signal.aborted) return;
        if (found) {
          setAddress(found);
          setAddrStatus("found");
        } else {
          setAddress(null);
          setAddrStatus("notfound");
        }
      } catch {
        if (!controller.signal.aborted) {
          setAddress(null);
          setAddrStatus("notfound");
        }
      }
    }, 400);
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [postcodeVal, huisnummerVal]);

  function onFilesPicked(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = Array.from(e.target.files ?? []);
    const merged = [...files];
    for (const file of picked) {
      if (merged.length >= MAX_FILES) {
        toast.error(l.tooMany);
        break;
      }
      if (!ALLOWED.includes(file.type) && !/\.(heic|heif)$/i.test(file.name)) {
        toast.error(l.wrongType(file.name));
        continue;
      }
      if (file.size > MAX_BYTES) {
        toast.error(l.tooBig(file.name));
        continue;
      }
      merged.push(file);
    }
    setFiles(merged.slice(0, MAX_FILES));
    // reset input so the same file can be re-added if removed
    e.target.value = "";
  }

  function removeFile(idx: number) {
    setFiles((prev) => prev.filter((_, i) => i !== idx));
  }

  async function onSubmit(values: FormValues) {
    if (!idempotencyKeyRef.current)
      idempotencyKeyRef.current = crypto.randomUUID().replace(/-/g, "");
    const idempotencyKey = idempotencyKeyRef.current;
    setState("sending");
    setErrorMsg(null);
    // Geen conversiemeting vóór de POST — pas meten na een bevestigde lead-ID.

    const fd = new FormData();
    fd.set("name", values.naam);
    fd.set("phone", values.telefoon);
    fd.set("email", values.email ?? "");
    fd.set("postalCode", values.postcode ?? "");
    fd.set("jobType", values.klus);
    fd.set("houseNumber", values.huisnummer ?? "");
    const typed = `${values.postcode}|${values.huisnummer ?? ""}`;
    const addressLine =
      sentAddressRef.current?.typed === typed
        ? sentAddressRef.current.line
        : contactAddressLine(address, values.postcode, values.huisnummer);
    sentAddressRef.current = { typed, line: addressLine };
    const messageWithAddress = [
      addressLine ? `Adres: ${addressLine}` : null,
      values.bericht || null,
    ]
      .filter(Boolean)
      .join("\n\n");
    fd.set("message", messageWithAddress);

    fd.set("locale", locale);
    fd.set("sourcePath", typeof window !== "undefined" ? window.location.pathname : "/contact");
    fd.set("hp", values.hp ?? "");
    for (const file of files) fd.append("attachments", file, file.name);
    if (meterCabinetPhoto) fd.set("meterCabinetPhoto", meterCabinetPhoto, meterCabinetPhoto.name);
    // Klik-id van de advertentie, zodat de backoffice advertentieleads herkent.
    fd.set("idempotencyKey", idempotencyKey);
    appendAdClick(fd);
    appendFormTest(fd);

    try {
      const turnstileToken = await requestSecurityToken();
      if (turnstileToken) fd.set("turnstileToken", turnstileToken);
      const data = await postBookingForm<{ success?: boolean; id?: string | number }>(
        "/api/public/quote-request",
        fd,
        {
          timeoutMs: files.length || meterCabinetPhoto ? UPLOAD_TIMEOUT_MS : SUBMIT_TIMEOUT_MS,
          onRejected: (status) => {
            if (status !== 409) return;
            idempotencyKeyRef.current = "";
            sentAddressRef.current = null;
          },
        },
      );
      // Bevestigde lead: één keer quote_submitted + één keer generate_lead,
      // gededupliceerd op het lead-ID van de server (transaction_id).
      if (data.id) trackLead("quote", String(data.id), "contact-form");
      setSentWithEmail(Boolean(values.email));
      setState("success");
      toast.success(l.successTitle);
      idempotencyKeyRef.current = "";
      sentAddressRef.current = null;
      reset();
      setFiles([]);
      setMeterCabinetPhoto(null);
    } catch (err) {
      console.error("Quote submission failed", err);
      setState("error");
      // Nooit de kale browser- of serverfout tonen.
      setErrorMsg(submitFailureMessage(classifyThrown(err), locale));
      toast.error(l.errorTitle);
    }
  }

  // Buiten het formulier: zo blijft de controle bestaan voor een tweede aanvraag.
  const securityCheck = (
    <div key="security-check" ref={turnstileRef} className="hidden" aria-hidden="true" />
  );

  if (state === "success") {
    return (
      <>
        {securityCheck}
        <div
          ref={successRef}
          tabIndex={-1}
          role="status"
          className="scroll-mt-28 rounded-xl border border-border bg-card p-8 text-center shadow-[var(--shadow-elegant)] outline-none"
        >
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-green-100 text-green-700">
            ✓
          </div>
          <h3 className="text-xl font-bold">{l.successTitle}</h3>
          <p className="mt-2 text-muted-foreground">
            {sentWithEmail ? l.successBody : l.successBodyNoEmail}
          </p>
          <Button type="button" variant="outline" className="mt-6" onClick={() => setState("idle")}>
            {locale === "en" ? "Send another" : "Nog een aanvraag versturen"}
          </Button>
        </div>
      </>
    );
  }

  return (
    <>
      {securityCheck}
      <div
        ref={keepFloatClear}
        className="overflow-hidden rounded-3xl border border-border bg-card shadow-[var(--shadow-elegant)]"
      >
        {/* Header met trust-signals */}
        <div className="bg-primary p-6 text-primary-foreground">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h2 className="text-2xl font-bold leading-tight">{l.headerTitle}</h2>
              <p className="mt-1 text-sm font-medium text-accent">{l.headerSubtitle}</p>
            </div>
            <a
              href={business.googleReviewsUrl}
              target="_blank"
              rel="noopener nofollow"
              aria-label={
                locale === "en"
                  ? `View our ${ratingScore("en")} rating and ${aggregateRating.reviewCount} reviews on Google`
                  : `Bekijk onze ${ratingScore("nl")} beoordeling en ${aggregateRating.reviewCount} reviews op Google`
              }
              className="shrink-0 rounded-xl border border-white/20 bg-white/10 p-2 text-center backdrop-blur-md transition hover:bg-white/15"
            >
              <div className="text-lg font-bold leading-none text-accent">
                {ratingScore(locale)}
              </div>
              <div className="my-1 flex justify-center gap-0.5" aria-hidden="true">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} className="h-2.5 w-2.5 fill-current text-accent" />
                ))}
              </div>
              <div className="t-meta uppercase tracking-wider opacity-80">
                {aggregateRating.reviewCount} {l.reviewsLabel}
              </div>
            </a>
          </div>
          <div className="mt-4 flex items-center gap-2 t-meta opacity-90">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green-400 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-green-400" />
            </span>
            {l.availableNow}
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5 p-6" noValidate>
          {/* honeypot */}
          <input
            type="text"
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            className="absolute left-[-9999px] h-0 w-0 opacity-0"
            {...register("hp")}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={f.name} htmlFor="cf-naam" error={errors.naam?.message}>
              <Input
                id="cf-naam"
                placeholder={f.namePh}
                autoComplete="name"
                className={fieldClass}
                {...register("naam")}
              />
            </Field>
            <Field label={f.phone} htmlFor="cf-telefoon" error={errors.telefoon?.message}>
              <Input
                id="cf-telefoon"
                type="tel"
                autoComplete="tel"
                placeholder="06 ..."
                className={fieldClass}
                {...register("telefoon")}
              />
            </Field>
          </div>

          <Field label={l.emailLabel} htmlFor="cf-email" error={errors.email?.message}>
            <Input
              id="cf-email"
              type="email"
              autoComplete="email"
              placeholder={f.emailPh}
              className={fieldClass}
              {...register("email")}
            />
          </Field>

          {/* Adres-groep (PDOK) */}
          <div className="rounded-2xl border border-border bg-muted/40 p-4">
            <Label className="mb-1 block t-meta font-bold uppercase tracking-widest text-muted-foreground">
              {l.locationGroup}
            </Label>
            <p className="mb-3 t-meta text-muted-foreground">{l.locationHint}</p>

            <div className="grid gap-3 sm:grid-cols-[1fr_140px]">
              <Field label={f.postcode} htmlFor="cf-postcode" error={errors.postcode?.message}>
                <Input
                  id="cf-postcode"
                  placeholder={f.postcodePh}
                  autoComplete="postal-code"
                  className={cn(fieldClass, "bg-background")}
                  {...register("postcode")}
                />
              </Field>
              <Field
                label={l.houseNumber}
                htmlFor="cf-huisnummer"
                error={errors.huisnummer?.message}
              >
                <Input
                  id="cf-huisnummer"
                  placeholder={l.houseNumberPh}
                  // Geen "address-line1": dan zet de telefoon hier de hele straatregel neer.
                  autoComplete="off"
                  className={cn(fieldClass, "bg-background")}
                  {...register("huisnummer")}
                />
              </Field>
            </div>

            {addrStatus !== "idle" && (
              <div
                className={`mt-3 flex items-start gap-2 rounded-md border px-3 py-2 text-sm ${
                  addrStatus === "found"
                    ? "border-green-200 bg-green-50 text-green-800"
                    : addrStatus === "notfound"
                      ? "border-amber-200 bg-amber-50 text-amber-800"
                      : "border-border bg-background text-muted-foreground"
                }`}
              >
                {addrStatus === "loading" && (
                  <Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin" />
                )}
                {addrStatus === "found" && (
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-green-700" />
                )}
                {addrStatus === "notfound" && (
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                )}
                <div className="min-w-0 leading-tight">
                  {addrStatus === "loading" && <span>{l.addressLookup}</span>}
                  {addrStatus === "found" && address && (
                    <>
                      <div className="font-medium">{l.addressFound}</div>
                      <div className="break-words">
                        {contactAddressLine(address, postcodeVal, huisnummerVal)}
                      </div>
                    </>
                  )}
                  {addrStatus === "notfound" && <span>{l.addressNotFound}</span>}
                </div>
              </div>
            )}
          </div>

          <Field label={f.job} htmlFor="cf-klus" error={errors.klus?.message}>
            <select
              id="cf-klus"
              autoComplete="off"
              {...register("klus")}
              className={cn(
                fieldClass,
                "flex w-full rounded-md border border-input bg-background px-3 py-1 shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring",
              )}
            >
              <option value="">{f.jobChoose}</option>
              {f.jobTypes.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
          </Field>

          <Field
            label={f.message}
            htmlFor="cf-bericht"
            hint={l.messageHint}
            error={errors.bericht?.message}
          >
            <Textarea
              id="cf-bericht"
              rows={3}
              placeholder={f.messagePh}
              className="text-base md:text-base"
              {...register("bericht")}
            />
          </Field>

          {isMeterCabinetJob(klusVal ?? "") && (
            <div className="space-y-2">
              <Label htmlFor="cf-meter-cabinet" className="text-sm font-medium">
                {l.meterPhoto}
              </Label>
              <p className="t-meta text-muted-foreground">{l.meterPhotoHint}</p>
              <label className={uploadClass}>
                <Camera className="h-4 w-4 shrink-0 group-hover:text-primary" />
                <span className="min-w-0 break-words">
                  {meterCabinetPhoto ? meterCabinetPhoto.name : l.chooseFiles}
                </span>
                <input
                  id="cf-meter-cabinet"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif"
                  className="sr-only"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    event.target.value = "";
                    if (!file) return;
                    if (
                      (!ALLOWED.includes(file.type) && !/\.(heic|heif)$/i.test(file.name)) ||
                      file.size > MAX_BYTES
                    ) {
                      toast.error(
                        file.size > MAX_BYTES ? l.tooBig(file.name) : l.wrongType(file.name),
                      );
                      return;
                    }
                    setMeterCabinetPhoto(file);
                  }}
                />
              </label>
              {meterCabinetPhoto && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setMeterCabinetPhoto(null)}
                >
                  <X className="size-4" /> {l.remove}
                </Button>
              )}
            </div>
          )}

          {!isMeterCabinetJob(klusVal ?? "") && (
            <div className="space-y-2">
              <Label htmlFor="cf-attachments" className="text-sm font-medium">
                {l.attachments}
              </Label>
              <label className={uploadClass}>
                <Camera className="h-4 w-4 shrink-0 group-hover:text-primary" />
                <span>{l.chooseFiles}</span>
                <input
                  id="cf-attachments"
                  name="attachments"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif"
                  multiple
                  onChange={onFilesPicked}
                  className="sr-only"
                />
              </label>
              <p className="t-meta text-muted-foreground">{l.attachHint}</p>

              {files.length > 0 && (
                <ul className="mt-2 space-y-1.5">
                  {files.map((file, i) => (
                    <li
                      key={i}
                      className="flex items-center justify-between rounded-md border border-border bg-muted/30 py-0.5 pl-3 pr-1 text-sm"
                    >
                      <span className="min-w-0 truncate">
                        📎 {file.name}{" "}
                        <span className="text-muted-foreground">
                          ({(file.size / (1024 * 1024)).toFixed(1)} MB)
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() => removeFile(i)}
                        className="ml-2 inline-flex size-11 shrink-0 items-center justify-center rounded text-muted-foreground hover:text-destructive-ink"
                        aria-label={`${l.remove}: ${file.name}`}
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <div className="space-y-2 pt-1">
            <Button
              type="submit"
              size="xl"
              className="gtm-form-submit w-full rounded-2xl bg-primary text-primary-foreground shadow-lg shadow-primary/20 transition-all hover:bg-primary/90 active:scale-[0.98]"
              data-gtm="form-submit"
              data-gtm-location="contact-form"
              disabled={isSubmitting || state === "sending"}
            >
              <Send /> {state === "sending" ? l.submitting : f.submit}
            </Button>
            {state === "error" && errorMsg && (
              <p role="alert" className="text-center text-sm text-destructive-ink">
                <strong>{l.errorTitle}.</strong> {errorMsg}
              </p>
            )}
            <p className="text-center t-meta text-muted-foreground">{l.reassurance}</p>
            <p className="text-center t-meta leading-relaxed text-muted-foreground">
              {locale === "en" ? (
                <>
                  We use your data only to handle this request. See our{" "}
                  <a
                    href="/en-gb/privacy-policy"
                    className="underline underline-offset-2 hover:text-foreground"
                  >
                    privacy policy
                  </a>
                  .
                </>
              ) : (
                <>
                  We gebruiken je gegevens uitsluitend om deze aanvraag te behandelen. Zie ons{" "}
                  <a
                    href="/privacybeleid"
                    className="underline underline-offset-2 hover:text-foreground"
                  >
                    privacybeleid
                  </a>
                  .
                </>
              )}
            </p>
          </div>

          <div className="flex items-center gap-3 pt-1">
            <div className="h-px flex-1 bg-border" />
            <span className="t-meta font-bold uppercase tracking-widest text-muted-foreground">
              {l.waLabel}
            </span>
            <div className="h-px flex-1 bg-border" />
          </div>

          <a
            href={whatsappHref(waFallbackMessage, {
              campaign: pathname,
              content: "contact-form-fallback",
              medium: "whatsapp",
            })}
            target="_blank"
            rel="noopener noreferrer"
            className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-whatsapp py-3 font-bold text-whatsapp transition-colors hover:bg-whatsapp/5"
            data-gtm="contact_whatsapp"
            data-gtm-location="contact-form-fallback"
          >
            <WhatsAppIcon className="h-5 w-5" ariaLabel="WhatsApp" />
            WhatsApp
          </a>

          {/* Spoedstrip */}
          <a
            href={telHref}
            className="mt-1 flex items-center justify-center gap-2 rounded-xl bg-destructive/10 py-2.5 t-meta font-bold uppercase tracking-wide text-destructive-ink transition-colors hover:bg-destructive/15"
            data-gtm="contact_call_emergency"
            data-gtm-location="contact-form-emergency"
          >
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-destructive opacity-75" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-destructive" />
            </span>
            <Phone className="h-3.5 w-3.5 shrink-0" />
            <span>
              {l.emergencyLabel} <span className="whitespace-nowrap">{business.phoneDisplay}</span>
            </span>
          </a>
        </form>
      </div>
    </>
  );
}

function Field({
  label,
  htmlFor,
  hint,
  error,
  children,
}: {
  label?: string;
  htmlFor?: string;
  /** Wat er vooraf bekend moet zijn. Maakt plaats voor de fout, zodat er nooit twee zinnen staan. */
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  const errorId = error && htmlFor ? `${htmlFor}-error` : undefined;
  const hintId = hint && !error && htmlFor ? `${htmlFor}-hint` : undefined;
  return (
    <div className="min-w-0 space-y-1.5">
      {label && (
        <Label htmlFor={htmlFor} className="text-sm font-medium">
          {label}
        </Label>
      )}
      {/* Het veld zelf wijst naar zijn fout, zodat een schermlezer die voorleest. */}
      {isValidElement<React.AriaAttributes>(children)
        ? cloneElement(children, {
            "aria-invalid": error ? true : undefined,
            "aria-describedby": errorId ?? hintId,
          })
        : children}
      {hint && !error && (
        <p id={hintId} className="t-meta text-muted-foreground">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="t-meta text-destructive-ink">
          {error}
        </p>
      )}
    </div>
  );
}
