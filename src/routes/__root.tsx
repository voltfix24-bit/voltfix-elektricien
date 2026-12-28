import { ratingLine } from "@/data/reviews";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
  redirect,

} from "@tanstack/react-router";
import type { ErrorComponentProps } from "@tanstack/react-router";
import { useEffect, useRef, type ReactNode } from "react";
import { Phone } from "lucide-react";
import { trackAdPageView } from "@/lib/ad-visit-tracker";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { MobileCtaBar } from "@/components/mobile-cta-bar";
import { WhatsAppFloat } from "@/components/whatsapp-float";
import { SparkyGastheer } from "@/components/sparky-site/gastheer";
import { getSparkyPlekken } from "@/lib/sparky/schakelaar.functions";
import { GlobalBookingSection } from "@/components/global-booking-section";
import { GtmNoScript } from "@/components/gtm-noscript";
import { ThemaKnop } from "@/components/thema-knop";
import { altijdLicht, themaScript } from "@/lib/thema";
import { CookieConsentBanner } from "@/components/cookie-consent-banner";
import { Toaster } from "@/components/ui/sonner";
import { localBusinessSchema, ldScript, ogImage } from "@/lib/seo";
import { counterpartPath, LANG_STORAGE_KEY, useLocale, usePathname } from "@/lib/i18n";
import { business, telHref } from "@/lib/business";
import { getAnalyticsHeadScripts } from "@/lib/analytics";
import { installContactClickFallback } from "@/lib/contact-click-fallback";
import { captureAdClick } from "@/lib/ad-click";
import { flushPendingConsent } from "@/lib/consent";
import { initTrafficContext } from "@/lib/conversion-context";

const recoveryButton =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-4 py-2 text-sm font-semibold transition-colors";
const recoveryPrimary = `${recoveryButton} bg-primary text-primary-foreground hover:bg-primary/90`;
const recoveryOutline = `${recoveryButton} border border-input bg-background text-foreground hover:bg-accent`;

function RecoveryCall({ en }: { en: boolean }) {
  return (
    <a href={telHref} className={`${recoveryOutline} whitespace-nowrap`}>
      <Phone className="h-4 w-4" aria-hidden />
      {en ? "Call" : "Bel"} {business.phoneDisplay}
    </a>
  );
}

function NotFoundComponent() {
  const en = useLocale() === "en";
  return (
    <div className="flex min-h-[60vh] items-center justify-center bg-background px-4 py-12">
      <div className="max-w-md text-center">
        <p className="text-7xl font-bold text-foreground" aria-hidden>404</p>
        <h1 className="mt-4 text-xl font-semibold text-foreground">
          {en ? "Page not found" : "Pagina niet gevonden"}
        </h1>
        <p className="mt-2 text-base text-muted-foreground">
          {en
            ? "This page does not exist or has moved. Need an electrician? Call us or go to the homepage."
            : "Deze pagina bestaat niet of is verplaatst. Een elektricien nodig? Bel ons of ga naar de homepage."}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Link to={en ? "/en-gb" : "/"} className={recoveryPrimary}>
            {en ? "Go to the homepage" : "Naar de homepage"}
          </Link>
          <RecoveryCall en={en} />
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  const en = useLocale() === "en";
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          {en ? "This page did not load" : "Deze pagina laadde niet"}
        </h1>
        <p className="mt-2 text-base text-muted-foreground">
          {en
            ? "Something went wrong. Try again, or call us if it is urgent."
            : "Er ging iets mis. Probeer het opnieuw, of bel ons als het haast heeft."}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className={recoveryPrimary}
          >
            {en ? "Try again" : "Opnieuw proberen"}
          </button>
          <RecoveryCall en={en} />
          <a href={en ? "/en-gb" : "/"} className={recoveryOutline}>
            {en ? "Go to the homepage" : "Naar de homepage"}
          </a>
        </div>
      </div>
    </main>
  );
}

export const SITE_TITLE = "Elektricien Amsterdam – 24/7 spoed | VoltFix";
export const SITE_DESCRIPTION =
  `VoltFix is je elektricien in Amsterdam: 24/7 spoed, groepenkast en perilex. Vaste prijs vooraf, ${ratingLine("nl")}. Bel of app direct.`;

// Legacy URL's (hoofdletter-varianten én oude paden): permanent 301 naar de
// huidige canonieke kleine-letter-URL. Sleutels altijd lowercase.
const LEGACY_PATH_REDIRECTS: Record<string, string> = {
  // Typefout-URL uit oude vermeldingen
  "/postocode-check": "/postcode-check",
  // Groepenkast: alle varianten in één 301-hop naar de canonieke URL
  // (voorkomt de keten hoofdletters → lowercase → route-redirect).
  "/groepenkast-vervangen-amsterdam": "/groepenkast-amsterdam",
  "/groepenkast-vervangen": "/groepenkast-amsterdam",
  "/groepenkast": "/groepenkast-amsterdam",
  "/meterkast-amsterdam": "/groepenkast-amsterdam",
  "/meterkast-vervangen-amsterdam": "/groepenkast-amsterdam",
  "/en-gb/groepenkast-vervangen-amsterdam": "/en-gb/groepenkast-amsterdam",
  "/en-gb/fuse-box-amsterdam": "/en-gb/groepenkast-amsterdam",
  "/en-gb/fuse-box-replacement-amsterdam": "/en-gb/groepenkast-amsterdam",
  // Oude Engelse paden zonder huidige route
  "/en-gb/electrician-amsterdam": "/en-gb/elektricien-amsterdam",
  "/en-gb/our-services": "/en-gb",
  // Engelse adressen die Search Console als 404 meldt
  "/en-gb/elektricien-amsterdam-centrum": "/en-gb/electrician-amsterdam-centre",
  "/en-gb/elektricien-amsterdam-ijburg": "/en-gb/electrician-amsterdam-ijburg",
  "/en-gb/elektricien-amsterdam-de-pijp": "/en-gb/electrician-amsterdam-de-pijp",
  "/en-gb/perilex-stekker": "/en-gb/perilex-plug",
  "/en-gb/blog": "/en-gb",
  "/en-gb/contact-us": "/en-gb/contact",
  "/our-services": "/",
  // Keuringpagina's verwijderd — 301 naar de algemene elektricienpagina
  "/keuring-amsterdam": "/elektricien-amsterdam",
  "/en-gb/keuring-amsterdam": "/en-gb/elektricien-amsterdam",
  "/en-gb/electrical-inspection-amsterdam": "/en-gb/elektricien-amsterdam",
  // Oude Wix-/legacy-pagina's die nog vertoningen krijgen in Google
  "/stroomstoring-in-huis-oorzaken-en-oplossingen": "/stroomstoring-amsterdam",
  "/perilex/aansluiting": "/perilex-amsterdam",
  "/perilex-inductie-kookgroep": "/perilex-amsterdam",
  "/blijf-in-contact-met-bezoekers-van-uw-site-en-stimuleer-hun-loyaliteit": "/",
  "/blog": "/",
  "/en-gb/onze-services546012d6": "/en-gb",
  "/en-gb/kopiëren-van-storingsdienst": "/en-gb/stroomstoring-amsterdam",
  "/en-gb/kopi%c3%abren-van-storingsdienst": "/en-gb/stroomstoring-amsterdam",
};


export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  // Eén keer per bezoek: waar Sparky aan staat. Uit of een fout betekent: nergens.
  loader: async () => ({ sparky: await getSparkyPlekken() }),
  staleTime: Infinity,
  beforeLoad: ({ location }) => {
    const raw = location.pathname;
    // 1. Trailing slashes weg (behalve root)
    const trimmed = raw.replace(/\/+$/, "") || "/";
    // 2. Alle URL's zijn lowercase-canoniek
    const lower = trimmed.toLowerCase();
    // 3. Expliciete legacy-paden
    const target = LEGACY_PATH_REDIRECTS[lower] ?? lower;
    if (target !== raw) {
      throw redirect({ href: `${target}${location.searchStr ?? ""}`, statusCode: 301 });
    }
    return {};
  },



  head: (ctx) => {
    // Taal van de huidige pagina bepalen, zodat de gedeelde bedrijfsgraph
    // (#business, #organization, #hassan) op /en-gb/* Engelstalig is en er
    // geen nl-NL/en-GB-signalen door elkaar lopen.
    const matches = (ctx as { matches?: { pathname?: string }[] }).matches ?? [];
    const pathname = matches[matches.length - 1]?.pathname ?? "/";
    const locale: "nl" | "en" =
      pathname === "/en-gb" || pathname.startsWith("/en-gb/") ? "en" : "nl";
    return {

    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      // Bing Webmaster Tools verification must appear early in <head>.
      { name: "msvalidate.01", content: "1D72728F74B3074F969C84E660D9D3B6" },
      { title: SITE_TITLE },
      { name: "description", content: SITE_DESCRIPTION },
      { name: "author", content: "VoltFix" },
      { property: "og:title", content: SITE_TITLE },
      { property: "og:description", content: SITE_DESCRIPTION },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: "VoltFix" },
      { property: "og:locale", content: "nl_NL" },
      { property: "og:locale:alternate", content: "en_GB" },
      { property: "og:image", content: ogImage },
      { property: "og:image:width", content: "1536" },
      { property: "og:image:height", content: "1024" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: SITE_TITLE },
      { name: "twitter:description", content: SITE_DESCRIPTION },
      { name: "twitter:image", content: ogImage },
      // Vroeg in de head: zo kleurt Safari de site niet zelf om en is het eerste beeld goed.
      { name: "color-scheme", content: "light dark" },
      { name: "theme-color", content: "#3A0CA3", media: "(prefers-color-scheme: light)" },
      { name: "theme-color", content: "#2E2366", media: "(prefers-color-scheme: dark)" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
      { rel: "icon", type: "image/png", sizes: "512x512", href: "/favicon.png" },
      { rel: "apple-touch-icon", sizes: "180x180", href: "/apple-touch-icon.png" },
      // Zelf-gehoste lettertypen: het bestand zelf wordt voorgeladen, er is
      // geen externe render-blokkerende stylesheet van Google Fonts meer.
      {
        rel: "preload",
        as: "font",
        type: "font/woff2",
        href: "/fonts/plus-jakarta-sans-latin-wght-normal.woff2",
        crossOrigin: "anonymous",
      },
      {
        rel: "preload",
        as: "font",
        type: "font/woff2",
        href: "/fonts/archivo-latin-wght-normal.woff2",
        crossOrigin: "anonymous",
      },


    ],
    scripts: [ldScript(localBusinessSchema(locale)), ...getAnalyticsHeadScripts()],
    };
  },

  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const lang = pathname === "/en-gb" || pathname.startsWith("/en-gb/") ? "en-GB" : "nl-NL";
  return (
    // Het script in <head> zet de keuze van de bezoeker al vóór React, vandaar de uitzondering.
    <html
      lang={lang}
      data-theme={altijdLicht(pathname) ? "light" : undefined}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themaScript }} />
        <HeadContent />
      </head>
      <body>
        <GtmNoScript />
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const locale = useLocale();
  const pathname = usePathname();
  // De klantaanvulling is een rustige, losse pagina: geen navigatie, geen
  // aanvraagblok, geen zwevende knoppen die de bediening kunnen bedekken.
  const isBareCustomerPage =
    pathname === '/aanvullen' ||
    pathname === '/en-gb/additional-information' ||
    pathname.startsWith('/dev-preview/');
  const isBackoffice = pathname.startsWith('/admin/') || pathname === '/auth' || isBareCustomerPage;

  useEffect(() => {
    document.documentElement.lang = locale === "en" ? "en-GB" : "nl-NL";
  }, [locale]);

  // Vangnet: bel- en WhatsApp-links zonder eigen meting worden alsnog als
  // conversie geregistreerd, zonder dubbeltelling bij knoppen die het al doen.
  useEffect(() => installContactClickFallback(), []);

  // Klik-id van een advertentie vasthouden, zodat elke aanvraag laat zien of
  // hij uit Google Ads kwam. Bij elke paginawissel opnieuw: de landingspagina
  // is niet altijd de pagina waar het formulier staat.
  useEffect(() => {
    captureAdClick();
  }, [pathname]);

  // Meteen bij het openen van de eerste pagina vastleggen waar dit bezoek
  // vandaan komt. Wie via een advertentie binnenkomt en pas na een taalwissel
  // contact opneemt, telt daardoor nog steeds als advertentiebezoek. Tegelijk
  // wordt een eerder mislukte intrekking van toestemming alsnog verstuurd.
  useEffect(() => {
    initTrafficContext();
    void flushPendingConsent();
  }, []);

  // Per advertentiebezoeker: pagina's, verblijftijd en scrollgedrag.
  useEffect(() => {
    if (!isBackoffice) trackAdPageView(pathname);
  }, [pathname, isBackoffice]);

  // Restore the visitor's saved language preference on first mount:
  // if the stored locale differs from the current URL, redirect to the
  // equivalent page in the preferred language. Runs once per full page load.
  // No equivalent page (district, signing link, backoffice) = stay here. The query and
  // hash move along: they hold the ad click and the section that was asked for.
  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(LANG_STORAGE_KEY);
      if (stored !== "nl" && stored !== "en") return;
      if (stored === locale) return;
      const target = counterpartPath(pathname);
      if (target) {
        window.location.replace(target + window.location.search + window.location.hash);
      }
    } catch {
      // ignore storage access errors (private mode, etc.)
    }
    // Intentionally empty deps — only on initial mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const mainRef = useRef<HTMLElement>(null);

  return (
    <QueryClientProvider client={queryClient}>
      <div className="flex min-h-screen flex-col">
        {isBackoffice ? (
          // Backoffice en losse klantpagina's hebben hun eigen <main>.
          <div className="flex-1">
            <Outlet />
          </div>
        ) : (
          <>
            <a
              href="#inhoud"
              onClick={(event) => {
                event.preventDefault();
                mainRef.current?.focus();
              }}
              className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[110] focus:rounded-md focus:bg-background focus:px-4 focus:py-3 focus:font-semibold focus:text-primary focus:shadow-lg focus:ring-2 focus:ring-ring"
            >
              {locale === "en" ? "Skip to content" : "Naar de inhoud"}
            </a>
            <SiteHeader />
            <main id="inhoud" ref={mainRef} tabIndex={-1} className="flex-1 scroll-mt-16 outline-none">
              {/* Required: nested routes render here. */}
              <Outlet />
              <GlobalBookingSection />
            </main>
            <SiteFooter />
          </>
        )}
      </div>
      {!isBackoffice && <MobileCtaBar />}
      {!isBackoffice && <WhatsAppFloat />}
      {!isBackoffice && <SparkyGastheer taal={locale} />}
      {!isBackoffice && <CookieConsentBanner />}
      {!isBackoffice && !altijdLicht(pathname) && <ThemaKnop />}
      <Toaster />
    </QueryClientProvider>
  );
}
