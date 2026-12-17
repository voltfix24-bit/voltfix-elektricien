import { markAdVisitAction } from "@/lib/ad-visit-tracker";
import { formTestActivationInlineScript } from "./form-test-link";
import { useCallback } from "react";

import { captureAdClick } from "./ad-click";
import { getVisitorConsentToken } from "./visitor-consent";
import { readConsent } from "./consent";
import { isInternalPath } from "./internal-traffic";
import { ADS_TAG_ID, adsClickEvent, adsFormEvent, fireAdsConversion, fireAdsEvent } from "./ads-events";
import { consentDefaultsInlineScript, type ConsentCategories } from "./consent";
import { getConversionContext } from "./conversion-context";
import { useLocale, usePathname } from "./i18n";


// ---------------------------------------------------------------------------
// VoltFix conversietracking
// ---------------------------------------------------------------------------
// De drie conversies (bellen, WhatsApp, offerteaanvraag) sturen een event naar
// window.dataLayer (GTM) én naar gtag (GA4 indien geladen). Bij elk event gaat
// de TAAL (nl/en) en het PAGINAPAD mee, zodat je in Analytics kunt zien welke
// taalpagina's het meeste opleveren.
//
// Activeren in Analytics:
//   - Zet VITE_GA_MEASUREMENT_ID (GA4) en/of VITE_GTM_ID (Tag Manager) in .env.
//   - Markeer de events `contact_call`, `contact_whatsapp` en `request_quote`
//     als conversie (doel). De parameters `language` en `page_path` kun je als
//     aangepaste dimensie toevoegen om per taalpagina te segmenteren.
// ---------------------------------------------------------------------------

export type ConversionType = "call" | "whatsapp" | "quote" | "schedule" | "social";

export type SocialNetwork = "instagram" | "linkedin" | "google";

export type ConsentAction =
  | "banner_view"
  | "accept_all"
  | "reject_all"
  | "save"
  | "open_settings";

export type ConsentSource =
  | "banner"
  | "banner_customize"
  | "footer"
  | "cookie_policy"
  | "privacy_policy";

type DataLayerObject = Record<string, unknown>;

declare global {
  interface Window {
    dataLayer?: DataLayerObject[];
    gtag?: (...args: unknown[]) => void;
  }
}

const GA_ID = import.meta.env.VITE_GA_MEASUREMENT_ID as string | undefined;
const GTM_ID = import.meta.env.VITE_GTM_ID as string | undefined;

/**
 * Centraal labelschema voor GA4/GTM. Alle events — ongeacht taalroute (NL of
 * /en-gb/*) — gebruiken dezelfde `event_name`, `event_category` en
 * `event_label`. Zo groepeert GA4 conversies en consent-acties altijd op
 * exact hetzelfde schema en hoef je in Analytics niet per taal te filteren.
 *
 * Convention:
 *   - event_name      snake_case, taalonafhankelijk (bv. "contact_call")
 *   - event_category  hoofdgroep in GA4 (bv. "contact", "consent", "social")
 *   - event_label     leesbaar label per actie (bv. "Phone call")
 *   - language        genormaliseerd naar "nl" / "en"
 *   - language_label  BCP-47 locale ("nl-NL" / "en-GB") voor rapporten
 */

export const EVENT_CATEGORY = {
  contact: "contact",
  consent: "consent",
  social: "social",
} as const;

export type EventCategory = (typeof EVENT_CATEGORY)[keyof typeof EVENT_CATEGORY];

export type EventSchemaEntry = {
  name: string;
  category: EventCategory;
  label: string;
};

/** GA4-/GTM-eventschema per conversietype. */
export const EVENT_SCHEMA: Record<ConversionType, EventSchemaEntry> = {
  call: { name: "contact_call", category: EVENT_CATEGORY.contact, label: "Phone call" },
  whatsapp: { name: "contact_whatsapp", category: EVENT_CATEGORY.contact, label: "WhatsApp message" },
  quote: { name: "request_quote", category: EVENT_CATEGORY.contact, label: "Quote request" },
  schedule: { name: "request_appointment", category: EVENT_CATEGORY.contact, label: "Appointment request" },
  social: { name: "social_click", category: EVENT_CATEGORY.social, label: "Social profile click" },
};

/** Legacy alias — houdt bestaande imports werkend. */
export const EVENT_NAME: Record<ConversionType, string> = {
  call: EVENT_SCHEMA.call.name,
  whatsapp: EVENT_SCHEMA.whatsapp.name,
  quote: EVENT_SCHEMA.quote.name,
  schedule: EVENT_SCHEMA.schedule.name,
  social: EVENT_SCHEMA.social.name,
};

/** GA4-/GTM-eventschema per consent-actie. */
export const CONSENT_EVENT_SCHEMA: Record<ConsentAction, EventSchemaEntry> = {
  banner_view: { name: "consent_banner_view", category: EVENT_CATEGORY.consent, label: "Cookie banner shown" },
  accept_all: { name: "consent_accept_all", category: EVENT_CATEGORY.consent, label: "Accept all cookies" },
  reject_all: { name: "consent_reject_all", category: EVENT_CATEGORY.consent, label: "Reject non-essential cookies" },
  save: { name: "consent_save", category: EVENT_CATEGORY.consent, label: "Save cookie preferences" },
  open_settings: { name: "consent_open_settings", category: EVENT_CATEGORY.consent, label: "Open cookie settings" },
};

/** Legacy alias — houdt bestaande imports werkend. */
export const CONSENT_EVENT_NAME: Record<ConsentAction, string> = {
  banner_view: CONSENT_EVENT_SCHEMA.banner_view.name,
  accept_all: CONSENT_EVENT_SCHEMA.accept_all.name,
  reject_all: CONSENT_EVENT_SCHEMA.reject_all.name,
  save: CONSENT_EVENT_SCHEMA.save.name,
  open_settings: CONSENT_EVENT_SCHEMA.open_settings.name,
};

/** Sociale netwerken → consistente labels in GA4. */
export const SOCIAL_NETWORK_LABEL: Record<SocialNetwork, string> = {
  instagram: "Instagram",
  linkedin: "LinkedIn",
  google: "Google Business Profile",
};

/** Consent-categorieën → consistente labels (taalonafhankelijk). */
export const CONSENT_CATEGORY_LABEL = {
  necessary: "necessary",
  preferences: "preferences",
  analytics: "analytics",
  marketing: "marketing",
} as const;

const LANGUAGE_LABEL: Record<"nl" | "en", string> = {
  nl: "nl-NL",
  en: "en-GB",
};

/**
 * Tijd sinds paginalading (ms), begrensd op 1s–30min. GA4 gebruikt
 * `engagement_time_msec` + `session_engaged` om te bepalen of een sessie
 * engaged is; hierdoor telt een klik-en-weg (bellen/WhatsApp) niet als bounce.
 */
function engagementParams(): DataLayerObject {
  let elapsed = 1000;
  if (typeof performance !== "undefined" && typeof performance.now === "function") {
    elapsed = Math.min(Math.max(Math.round(performance.now()), 1000), 1_800_000);
  }
  return { engagement_time_msec: elapsed, session_engaged: 1, engaged_session_event: 1 };
}

/**
 * Client-side bot-check: crawlers, headless browsers en automatiseringstools
 * sturen geen events naar GA4/GTM. De server tagt daarnaast elke hit nog eens
 * (zie bot-filter.server.ts), zodat de rapportage dubbel beschermd is.
 */
const CLIENT_BOT_UA =
  /(bot\b|spider|crawl|slurp|headless|phantomjs|puppeteer|playwright|selenium|lighthouse|pagespeed|gtmetrix|pingdom|uptimerobot|semrush|ahrefs|dataforseo|bytespider|petalbot|python-requests|curl\/|wget)/i;

export function isLikelyBot(): boolean {
  if (typeof navigator === "undefined") return false;
  if ((navigator as Navigator & { webdriver?: boolean }).webdriver === true) return true;
  const ua = navigator.userAgent || "";
  if (!ua || CLIENT_BOT_UA.test(ua)) return true;
  // Echte bezoekers hebben altijd minstens één taalvoorkeur.
  if (!navigator.languages || navigator.languages.length === 0) return true;
  return false;
}

export function pushToDataLayer(obj: DataLayerObject) {


  if (typeof window === "undefined") return;
  window.dataLayer = window.dataLayer ?? [];
  window.dataLayer.push(obj);
}

export type ConversionPayload = {
  type: ConversionType;
  /** Taal van de pagina waarop de conversie plaatsvond. */
  language: "nl" | "en";
  /** Paginapad, bv. "/perilex-amsterdam" of "/en-gb/elektricien-amsterdam". */
  pagePath: string;
  /** Plek van de CTA (hero, mobile-bar, header, cta-band, contact-form, ...). */
  location: string;
  /** Sociaal netwerk (alleen bij type=social). */
  network?: SocialNetwork;
};

/**
 * Vangnet-deduplicatie: componenten met een eigen onClick melden de conversie
 * zelf. De globale kliklistener (contact-click-fallback.ts) mag die klik niet
 * nóg een keer melden, dus onthouden we per type het moment van de laatste
 * melding. Alles binnen hetzelfde klikmoment (<1s) telt als dezelfde klik.
 */
const lastTrackedAt: Partial<Record<ConversionType, number>> = {};

function nowMs(): number {
  return typeof performance !== "undefined" && typeof performance.now === "function"
    ? performance.now()
    : Date.now();
}

/** True wanneer dit conversietype zojuist al is gemeld (zelfde klik). */
export function wasRecentlyTracked(type: ConversionType, withinMs = 1000): boolean {
  const at = lastTrackedAt[type];
  return at !== undefined && nowMs() - at < withinMs;
}

/** Alleen voor tests: maakt de dedupe-stempels leeg. */
export function __resetRecentlyTracked() {
  for (const key of Object.keys(lastTrackedAt) as ConversionType[]) delete lastTrackedAt[key];
}

/**
 * Eigen verkeer: beheer-, monteur- en testpagina's. We kijken naar het
 * meegegeven paginapad én naar de pagina waar de browser werkelijk staat, want
 * bij navigatie binnen de app kan een component nog een ouder pad meegeven.
 */
export function isInternalTraffic(pagePath?: string): boolean {
  if (pagePath && isInternalPath(pagePath)) return true;
  if (typeof window !== "undefined" && isInternalPath(window.location.pathname)) return true;
  return false;
}

export function trackConversion(p: ConversionPayload) {
  // Bots en scrapers vervuilen zowel GA4 als het eigen dashboard: negeren.
  if (isLikelyBot()) return;
  // Eigen beheerklikken zijn geen klantcontact: niets naar de tagcontainer,
  // niets naar Google Ads en niets naar de eigen registratie.
  if (isInternalTraffic(p.pagePath)) return;
  lastTrackedAt[p.type] = nowMs();
  markAdVisitAction(p.type);
  const schema = EVENT_SCHEMA[p.type];
  const networkLabel = p.network ? SOCIAL_NETWORK_LABEL[p.network] : undefined;
  const params = {
    event_category: schema.category,
    event_label: networkLabel ? `${schema.label} — ${networkLabel}` : schema.label,
    conversion_type: p.type,
    language: p.language,
    language_label: LANGUAGE_LABEL[p.language],
    page_path: p.pagePath,
    cta_location: p.location,
    // Engagement-signalen: GA4 telt de sessie hierdoor als "engaged", zodat een
    // Bel-/WhatsApp-klik niet langer als bounce wordt gerapporteerd.
    ...engagementParams(),
    ...(p.network ? { social_network: p.network, social_network_label: networkLabel } : {}),
  };

  // GTM: één event per conversie met taal/pagina als context.
  pushToDataLayer({ event: schema.name, ...params });

  // GA4 (indien gtag geladen is): specifiek interactie-event.
  // LET OP: een klik op bellen/WhatsApp/offerte is nog GEEN bevestigde lead.
  // `generate_lead` vuurt uitsluitend na een succesvolle serverresponse
  // (zie trackLeadSuccess hieronder).
  if (typeof window !== "undefined" && typeof window.gtag === "function") {
    // user_engagement met engagement_time_msec markeert de sessie expliciet als
    // engaged (voorwaarde voor GA4 om de sessie niet als bounce te tellen).
    window.gtag("event", "user_engagement", {
      ...engagementParams(),
      engagement_source: schema.name,
      cta_location: p.location,
      page_path: p.pagePath,
    });
    window.gtag("event", schema.name, params);
    // Daarnaast de eventnaam waarop de Google Ads-conversieactie is ingericht.
    const adsName = adsClickEvent(p.type);
    if (adsName) fireAdsEvent(adsName, params);
    // WhatsApp gaat daarnaast rechtstreeks naar de Google Ads-tag, zodat de
    // conversie niet afhankelijk is van de GA4-import.
    if (p.type === "whatsapp") fireAdsConversion("whatsapp", params);
  }



  // First-party logging: legt device + bron vast voor het conversiedashboard
  // (/conversie-monitor). Werkt ook zonder GA4/GTM en zonder analytics-consent,
  // omdat er geen cookies, IP-adressen of persoonsgegevens worden opgeslagen.
  logConversionFirstParty(p, schema.name);

  // Dev-zichtbaarheid: log elke conversie in de browserconsole, zodat je
  // meteen kunt zien dat een Bel/WhatsApp-klik daadwerkelijk is geregistreerd.
  if (typeof window !== "undefined" && import.meta.env.DEV) {
    // eslint-disable-next-line no-console
    console.info(`[VoltFix] ${schema.name}`, params);
  }
}

const TRACK_ENDPOINT = "/api/public/track/conversion";

/**
 * Stuurt de conversie naar onze eigen backend met sendBeacon, zodat de klik
 * ook wordt geregistreerd terwijl de browser al naar tel:/WhatsApp navigeert.
 */
/** Stabiele, unieke sleutel per gebeurtenis; de server ontdubbelt hierop. */
export function makeEventId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  return `ev-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function logConversionFirstParty(
  p: ConversionPayload,
  eventName: string,
  extra: { leadId?: string | null; eventId?: string } = {},
) {
  if (typeof window === "undefined") return;
  // Dubbele bescherming: ook wanneer een aanroeper dit rechtstreeks gebruikt
  // blijft eigen beheerverkeer buiten de klantcijfers.
  if (isInternalTraffic(p.pagePath)) return;
  const context = getConversionContext();
  // Het klik-id van Google gaat mee, zodat een bel- of WhatsApp-klik later aan
  // de juiste advertentie te koppelen is.
  // Vlak voor de klik opnieuw uit de URL en het geheugen lezen, zodat een
  // toestemming die net is gegeven het klik-id alsnog meeneemt.
  const click = captureAdClick();
  const consent = readConsent();
  const body = JSON.stringify({
    conversionType: p.type,
    eventName,
    // Dezelfde gebeurtenis die tweemaal aankomt (beacon én fallback, of een
    // herhaalde poging) telt op de server maar één keer.
    eventId: extra.eventId ?? makeEventId(),
    leadId: extra.leadId ?? null,
    language: p.language,
    pagePath: p.pagePath,
    ctaLocation: p.location,
    gclid: click.gclid,
    gbraid: click.gbraid,
    wbraid: click.wbraid,
    clickRef: click.ref,
    // Hiermee hoort deze meting bij deze bezoeker, zodat een latere intrekking
    // hem ook echt bereikt.
    visitorToken: getVisitorConsentToken(),
    consentSeq: consent?.seq ?? 0,
    consentAdUserData: consent?.ad_user_data ?? null,
    consentAdStorage: consent?.ad_storage ?? null,
    // Eigen beheer- en testpagina's tellen niet mee als klantcontact.
    isInternal: isInternalPath(p.pagePath),
    ...context,
  });

  sendTrackingBeacon(body);
}

/**
 * Verstuurt het meetbericht. Weigert `sendBeacon` (volle wachtrij) of gooit hij
 * een uitzondering, dan gaat hetzelfde bericht alsnog via een gewone verzending
 * — met dezelfde gebeurtenis-id, dus nooit dubbel geteld.
 */
export function sendTrackingBeacon(body: string): void {
  let queued = false;
  try {
    if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
      queued = navigator.sendBeacon(TRACK_ENDPOINT, new Blob([body], { type: "application/json" })) === true;
    }
  } catch {
    queued = false;
  }
  if (queued) return;
  try {
    void fetch(TRACK_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
    }).catch(() => undefined);
  } catch {
    // Tracking mag een Bel- of WhatsApp-klik nooit blokkeren.
  }
}

// ---------------------------------------------------------------------------
// Bevestigde leads (alleen ná een succesvolle serverresponse)
// ---------------------------------------------------------------------------
// Een klik op bellen/WhatsApp/offerte is een INTERACTIE. Pas wanneer de server
// een lead-ID teruggeeft is er een bevestigde conversie. Het lead-ID gaat als
// `transaction_id` mee zodat GA4/Ads dubbeltellingen kan dedupliceren.
// ---------------------------------------------------------------------------

export type LeadSuccessType = "quote" | "schedule";

export const LEAD_EVENT_NAME: Record<LeadSuccessType, string> = {
  quote: "quote_submitted",
  schedule: "schedule_request_success",
};

export type LeadSuccessPayload = {
  type: LeadSuccessType;
  /** Unieke lead-ID van de server — gebruikt als transaction_id. */
  leadId: string;
  language: "nl" | "en";
  pagePath: string;
  location: string;
  /**
   * Stuurt ook bij een afspraakaanvraag één keer `generate_lead` naar GA4.
   * Alleen de groepenkastaanvraag zet dit aan; de planner elders niet.
   */
  ga4Lead?: boolean;
};

/** Guard tegen dubbel afvuren van hetzelfde lead-ID (bv. dubbele submit). */
const firedLeadIds = new Set<string>();

/** Alleen voor tests: maakt de dedupe-guard leeg. */
export function __resetFiredLeadIds() {
  firedLeadIds.clear();
}


export function trackLeadSuccess(p: LeadSuccessPayload) {
  if (isLikelyBot()) return;
  // Een aanvraag die ik zelf in de backoffice invoer is geen websiteconversie:
  // die krijgt zijn eigen gebeurtenis op de server, niet uit mijn browser.
  if (isInternalTraffic(p.pagePath)) return;
  const eventName = LEAD_EVENT_NAME[p.type];
  const dedupeKey = `${eventName}:${p.leadId}`;
  if (firedLeadIds.has(dedupeKey)) return;
  firedLeadIds.add(dedupeKey);
  markAdVisitAction(`${p.type}_sent`);

  const params: DataLayerObject = {
    event_category: EVENT_CATEGORY.contact,
    event_label: p.type === "quote" ? "Quote submitted" : "Appointment request confirmed",
    conversion_type: p.type,
    transaction_id: p.leadId,
    lead_id: p.leadId,
    language: p.language,
    language_label: LANGUAGE_LABEL[p.language],
    page_path: p.pagePath,
    cta_location: p.location,
    ...engagementParams(),
  };

  // EXACT ÉÉN canonieke push per succes-event. Niet nogmaals via gtag met
  // dezelfde eventnaam versturen: gtag schrijft óók naar window.dataLayer,
  // waardoor GTM (en dus de Google Ads-conversietag) dubbel zou vuren.
  pushToDataLayer({ event: eventName, ...params });

  if (typeof window !== "undefined" && typeof window.gtag === "function") {
    // Alleen een verzonden offerte telt als GA4-standaard lead — één keer,
    // onder een andere eventnaam dan de canonieke custom push.
    if (p.type === "quote" || p.ga4Lead === true) {
      window.gtag("event", "generate_lead", params);
    }
    // Formulierconversie per taal voor Google Ads (NL en EN apart meetbaar).
    fireAdsEvent(adsFormEvent(p.language), params);
  }


  logConversionFirstParty(
    { type: p.type === "quote" ? "quote" : "schedule", language: p.language, pagePath: p.pagePath, location: p.location },
    eventName,
    // Het aanvraagnummer van de server gaat mee, zodat de eigen registratie en
    // de tagcontainer exact dezelfde gebeurtenis beschrijven.
    { leadId: p.leadId, eventId: `${eventName}:${p.leadId}` },
  );

  if (typeof window !== "undefined" && import.meta.env.DEV) {
    // eslint-disable-next-line no-console
    console.info(`[VoltFix] ${eventName}`, params);
  }
}

/** Hook-variant die taal + paginapad automatisch meestuurt. */
export function useTrackLeadSuccess() {
  const language = useLocale();
  const pagePath = usePathname();
  return useCallback(
    (type: LeadSuccessType, leadId: string, location: string) =>
      trackLeadSuccess({ type, leadId, language, pagePath, location }),
    [language, pagePath],
  );
}



/**
 * Hook die een tracker teruggeeft die automatisch de huidige taal + pagina
 * meestuurt. Gebruik in CTA-componenten:
 *   const track = useTrackConversion();
 *   <a onClick={() => track("call", "hero")} ... />
 */
export function useTrackConversion() {
  const language = useLocale();
  const pagePath = usePathname();
  return useCallback(
    (type: ConversionType, location: string, network?: SocialNetwork) =>
      trackConversion({ type, language, pagePath, location, network }),
    [language, pagePath],
  );
}

/**
 * Hook specifiek voor sociale-media kliks. Geeft een handler terug die
 * netwerk + locatie meestuurt, zodat je in GTM/GA4 kunt zien welke
 * Instagram/LinkedIn-link op welke pagina wordt aangeklikt.
 *
 * Voorbeeld:
 *   const trackSocial = useTrackSocialClick();
 *   <a onClick={() => trackSocial("instagram", "footer")} ... />
 */
export function useTrackSocialClick() {
  const language = useLocale();
  const pagePath = usePathname();
  return useCallback(
    (network: SocialNetwork, location: string) =>
      trackConversion({
        type: "social",
        language,
        pagePath,
        location,
        network,
      }),
    [language, pagePath],
  );
}

/**
 * Scripts voor in <head> (SSR). Laadt GA4 en/of GTM alleen als de bijbehorende
 * env-variabele is ingesteld; zonder ID blijven de dataLayer-events gewoon
 * beschikbaar voor een eventuele latere koppeling.
 */
export function getAnalyticsHeadScripts(): Array<Record<string, unknown>> {
  const scripts: Array<Record<string, unknown>> = [];

  // Consent Mode v2 defaults MUST run before any GA/GTM loader so tags respect
  // the visitor's stored choice (or default to denied in the EEA/UK).
  // Beheerderstestsessie: token uit de URL halen en de Google-tagloaders
  // blokkeren, vóórdat die kunnen starten.
  scripts.push({ children: formTestActivationInlineScript });
  scripts.push({ children: consentDefaultsInlineScript });

  // De dataLayer- en gtag-stub staat direct in de head: klikken op bellen of
  // WhatsApp kunnen daardoor meteen een event in de wachtrij zetten, ook als de
  // tag zelf nog niet geladen is. De zware loaders (gtag.js / gtm.js) worden pas
  // ná first paint opgehaald (load-event of requestIdleCallback), zodat ze de
  // eerste weergave van de pagina niet vertragen. De wachtrij wordt daarna
  // alsnog volledig verwerkt.
  if (GA_ID || GTM_ID || ADS_TAG_ID) {
    const loaders: string[] = [];
    // Eén gtag.js-bestand bedient zowel GA4 als de Google Ads-tag.
    const gtagLoaderId = GA_ID || ADS_TAG_ID;
    if (gtagLoaderId) {
      loaders.push(
        `var g=d.createElement('script');g.async=true;` +
          `g.src='https://www.googletagmanager.com/gtag/js?id=${gtagLoaderId}';` +
          `d.head.appendChild(g);`,
      );
    }
    if (GTM_ID) {
      loaders.push(
        `w.dataLayer.push({'gtm.start':new Date().getTime(),event:'gtm.js'});` +
          `var t=d.createElement('script');t.async=true;` +
          `t.src='https://www.googletagmanager.com/gtm.js?id=${GTM_ID}';` +
          `d.head.appendChild(t);`,
      );
    }

    scripts.push({
      children:
        `(function(w,d){` +
        `w.dataLayer=w.dataLayer||[];` +
        `w.gtag=w.gtag||function(){w.dataLayer.push(arguments);};` +
        (gtagLoaderId ? `w.gtag('js',new Date());` : ``) +
        (GA_ID
          ? // engagement_time_msec zorgt dat een sessie met een conversieklik
            // (bellen/WhatsApp) als "engaged" telt i.p.v. bounce.
            `w.gtag('config','${GA_ID}',{anonymize_ip:true,engagement_time_msec:1000});`
          : ``) +
        // Directe Google Ads-tag: conversies gaan rechtstreeks naar Ads en niet
        // uitsluitend via de GA4-import.
        (ADS_TAG_ID ? `w.gtag('config','${ADS_TAG_ID}');` : ``) +
        `var loaded=false;` +
        `function load(){if(loaded||w.__vfFormTest)return;loaded=true;` +
        loaders.join("") +
        `}` +
        // Fase A: de tags laden pas bij de EERSTE interactie (aanraking, scrollen
        // met wiel, klik, toets, muisbeweging) of, zonder interactie, na 3 seconden.
        // 'scroll' staat bewust NIET in de lijst: de router herstelt bij het laden
        // zelf de scrollpositie, wat direct een scroll-event zou geven. Echt
        // scrollen door een bezoeker begint altijd met touchstart of wheel.
        `var evs=['touchstart','pointerdown','mousedown','mousemove','keydown','click','wheel'];` +
        `function off(){evs.forEach(function(e){w.removeEventListener(e,onIx,{capture:true});});}` +
        `function onIx(){off();load();}` +
        `evs.forEach(function(e){w.addEventListener(e,onIx,{once:true,capture:true,passive:true});});` +
        `w.setTimeout(function(){off();load();},3000);` +
        // Conversiegarantie: klikt iemand op een bel-/WhatsApp-link vóórdat GTM
        // geladen is, dan bestaat de automatische link-klikluisteraar van GTM nog
        // niet. We zetten het klikevent dan zelf in de wachtrij met exact dezelfde
        // velden; GTM verwerkt de wachtrij zodra het laadt en de conversietrigger
        // vuurt gewoon. Is GTM al geladen, dan doen we niets (geen dubbeltelling).
        `d.addEventListener('click',function(ev){` +
        // Doorslaggevend is of GTM zélf al draait (dan luistert het zelf mee),
        // niet of we het ophalen al gestart zijn — het downloaden duurt even.
        `if(w.google_tag_manager)return;` +
        `var a=ev.target&&ev.target.closest?ev.target.closest('a[href]'):null;if(!a)return;` +
        `w.dataLayer.push({event:'gtm.linkClick','gtm.element':a,'gtm.elementUrl':a.href,` +
        `'gtm.elementId':a.id||'','gtm.elementClasses':a.className||'','gtm.elementTarget':a.target||'',` +
        `'gtm.elementText':(a.textContent||'').trim().slice(0,120),'gtm.triggers':''});` +
        `},{capture:true});` +
        `})(window,document);`,
    });
  }

  return scripts;
}

// ---------------------------------------------------------------------------
// Cookie consent tracking (Consent Mode v2)
// ---------------------------------------------------------------------------
// Elke actie op de cookie-banner of cookie-instellingen stuurt een event naar
// dataLayer (GTM) en gtag (GA4) met TAAL en PAGINAPAD als context. Zo kun je
// per taalroute (nl vs /en-gb/*) meten hoe bezoekers omgaan met consent en
// welke categorieën ze toestaan.
//
// Events (te markeren in GA4):
//   - consent_banner_view      → banner is voor het eerst getoond
//   - consent_accept_all       → "Alles accepteren" geklikt
//   - consent_reject_all       → "Alleen noodzakelijk" geklikt
//   - consent_save             → aangepaste voorkeuren opgeslagen
//   - consent_open_settings    → instellingen heropend (footer, policy, banner)
// ---------------------------------------------------------------------------

export type ConsentTrackPayload = {
  action: ConsentAction;
  language: "nl" | "en";
  pagePath: string;
  /** Waar de actie vandaan komt (banner, footer, cookie-policy, ...). */
  source: ConsentSource;
  /** Gekozen categorieën — meegestuurd bij accept_all / reject_all / save. */
  categories?: ConsentCategories;
};

function grantedCategoryList(c: ConsentCategories): string[] {
  const out: string[] = [CONSENT_CATEGORY_LABEL.necessary];
  if (c.personalization_storage === "granted") out.push(CONSENT_CATEGORY_LABEL.preferences);
  if (c.analytics_storage === "granted") out.push(CONSENT_CATEGORY_LABEL.analytics);
  if (c.ad_storage === "granted") out.push(CONSENT_CATEGORY_LABEL.marketing);
  return out;
}

export function trackConsent(p: ConsentTrackPayload) {
  if (isLikelyBot()) return;
  const schema = CONSENT_EVENT_SCHEMA[p.action];
  const params: DataLayerObject = {
    event_category: schema.category,
    event_label: schema.label,
    consent_action: p.action,
    consent_source: p.source,
    language: p.language,
    language_label: LANGUAGE_LABEL[p.language],
    page_path: p.pagePath,
  };
  if (p.categories) {
    const granted = grantedCategoryList(p.categories);
    params.granted_categories = granted;
    params.granted_categories_csv = granted.join(",") || CONSENT_CATEGORY_LABEL.necessary;
    params.analytics_storage = p.categories.analytics_storage;
    params.ad_storage = p.categories.ad_storage;
    params.ad_user_data = p.categories.ad_user_data;
    params.ad_personalization = p.categories.ad_personalization;
    params.personalization_storage = p.categories.personalization_storage;
  }

  pushToDataLayer({ event: schema.name, ...params });

  if (typeof window !== "undefined" && typeof window.gtag === "function") {
    window.gtag("event", schema.name, params);
  }

  if (typeof window !== "undefined" && import.meta.env.DEV) {
    // eslint-disable-next-line no-console
    console.info(`[VoltFix] ${schema.name}`, params);
  }
}

/**
 * Hook die een consent-tracker teruggeeft die automatisch taal + paginapad
 * meestuurt. Gebruik in de banner, footer of cookie-policy pagina:
 *   const trackC = useTrackConsent();
 *   trackC("accept_all", "banner", categories);
 */
export function useTrackConsent() {
  const language = useLocale();
  const pagePath = usePathname();
  return useCallback(
    (action: ConsentAction, source: ConsentSource, categories?: ConsentCategories) =>
      trackConsent({ action, language, pagePath, source, categories }),
    [language, pagePath],
  );
}
