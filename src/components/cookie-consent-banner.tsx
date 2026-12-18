import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ACCEPT_ALL,
  CONSENT_OPEN_EVENT,
  REJECT_ALL,
  readConsent,
  saveConsent,
  type ConsentCategories,
} from "@/lib/consent";
import { useTrackConsent } from "@/lib/analytics";
import { useLocale } from "@/lib/i18n";
import { setCookieBannerOpen } from "@/lib/cookie-banner-open";

type Copy = {
  title: string;
  body: string;
  /** Compacte variant voor mobiel — zelfde strekking, minder schermruimte. */
  bodyShort: string;
  policyLabel: string;
  policyTo: "/cookiebeleid" | "/en-gb/cookie-policy";
  privacyLabel: string;
  privacyTo: "/privacybeleid" | "/en-gb/privacy-policy";
  acceptAll: string;
  rejectAll: string;
  customize: string;
  save: string;
  necessary: string;
  necessaryDesc: string;
  preferences: string;
  preferencesDesc: string;
  statistics: string;
  statisticsDesc: string;
  marketing: string;
  marketingDesc: string;
  alwaysOn: string;
};

const NL: Copy = {
  title: "Cookies op VoltFix",
  body:
    "We gebruiken noodzakelijke cookies om de website te laten werken. Met jouw toestemming plaatsen we ook voorkeuren-, statistieken- en marketingcookies. Je keuze kun je altijd aanpassen via 'Cookie-instellingen' onderaan de pagina.",
  bodyShort:
    "Noodzakelijke cookies zijn altijd aan. Met jouw toestemming ook voorkeuren, statistieken en marketing.",
  policyLabel: "cookiebeleid",
  policyTo: "/cookiebeleid",
  privacyLabel: "privacybeleid",
  privacyTo: "/privacybeleid",
  acceptAll: "Alles accepteren",
  rejectAll: "Alleen noodzakelijk",
  customize: "Instellingen",
  save: "Voorkeuren opslaan",
  necessary: "Noodzakelijk",
  necessaryDesc: "Nodig voor de basiswerking van de website (beveiliging, sessie, formulieren).",
  preferences: "Voorkeuren",
  preferencesDesc:
    "Onthoudt keuzes zoals taal (NL/EN) en jouw wijk zodat de site persoonlijker aanvoelt.",
  statistics: "Statistieken",
  statisticsDesc:
    "Google Analytics 4 — geanonimiseerd meten hoe bezoekers de site gebruiken zodat we hem kunnen verbeteren.",
  marketing: "Marketing",
  marketingDesc:
    "Google Ads — conversiemeting en remarketing zodat advertenties relevanter zijn.",
  alwaysOn: "Altijd aan",
};

const EN: Copy = {
  title: "Cookies on VoltFix",
  body:
    "We use necessary cookies to make the site work. With your consent we also use preferences, statistics and marketing cookies. You can change your choice at any time via 'Cookie settings' in the footer.",
  bodyShort:
    "Necessary cookies are always on. With your consent also preferences, statistics and marketing.",
  policyLabel: "cookie policy",
  policyTo: "/en-gb/cookie-policy",
  privacyLabel: "privacy policy",
  privacyTo: "/en-gb/privacy-policy",
  acceptAll: "Accept all",
  rejectAll: "Only necessary",
  customize: "Settings",
  save: "Save preferences",
  necessary: "Necessary",
  necessaryDesc: "Required for basic operation of the website (security, session, forms).",
  preferences: "Preferences",
  preferencesDesc:
    "Remembers choices such as language (NL/EN) and your area so the site feels more personal.",
  statistics: "Statistics",
  statisticsDesc:
    "Google Analytics 4 — anonymously measuring how visitors use the site so we can improve it.",
  marketing: "Marketing",
  marketingDesc:
    "Google Ads — conversion measurement and remarketing to keep ads relevant.",
  alwaysOn: "Always on",
};

export function CookieConsentBanner() {
  const locale = useLocale();
  const t = locale === "en" ? EN : NL;
  const trackC = useTrackConsent();

  const [open, setOpen] = useState(false);
  const [showPrefs, setShowPrefs] = useState(false);
  const [choice, setChoice] = useState<ConsentCategories>(REJECT_ALL);

  useEffect(() => {
    const hydrate = (): ConsentCategories | null => {
      const s = readConsent();
      if (!s) return null;
      return {
        analytics_storage: s.analytics_storage,
        ad_storage: s.ad_storage,
        ad_user_data: s.ad_user_data,
        ad_personalization: s.ad_personalization,
        personalization_storage: s.personalization_storage,
      };
    };
    // First visit: show banner. Otherwise stay hidden until reopened.
    const stored = hydrate();
    if (!stored) {
      setOpen(true);
      trackC("banner_view", "banner");
    } else {
      setChoice(stored);
    }
    const reopen = () => {
      const s = hydrate();
      if (s) setChoice(s);
      setShowPrefs(true);
      setOpen(true);
    };
    window.addEventListener(CONSENT_OPEN_EVENT, reopen);
    return () => window.removeEventListener(CONSENT_OPEN_EVENT, reopen);
  }, [trackC]);

  // Sitebrede sticky CTA verbergen zolang de banner zichtbaar is.
  useEffect(() => {
    setCookieBannerOpen(open);
    return () => setCookieBannerOpen(false);
  }, [open]);

  if (!open) return null;

  const commit = (
    c: ConsentCategories,
    action: "accept_all" | "reject_all" | "save",
  ) => {
    saveConsent(c);
    setChoice(c);
    setOpen(false);
    setShowPrefs(false);
    trackC(action, showPrefs ? "banner_customize" : "banner", c);
  };

  const choiceBtn =
    "inline-flex min-h-11 min-w-0 items-center justify-center rounded-lg border-2 border-primary bg-primary px-3 py-2 text-center text-sm font-bold text-primary-foreground shadow-sm transition hover:brightness-110 lg:min-w-44 lg:px-5";
  const outlineBtn =
    "inline-flex min-h-11 min-w-0 items-center justify-center rounded-lg border-2 border-primary bg-background px-3 py-2 text-center text-sm font-semibold text-primary transition-colors hover:bg-accent lg:px-5";
  const openSettings = () => {
    setShowPrefs(true);
    trackC("open_settings", "banner_customize");
  };

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-labelledby="cookie-consent-title"
      // Compacte balk onderaan. Mobiel staat hij direct boven de vaste
      // bel-/actiebalk (hoogte via --mobile-cta-h), die zichtbaar blijft.
      // Desktop: ruimte rechts voor de zwevende WhatsApp-knop.
      className="fixed inset-x-0 bottom-[var(--mobile-cta-h,0px)] z-[60] lg:bottom-0"
    >
      <div className="border-t border-border bg-background shadow-[0_-8px_24px_-14px_rgba(0,0,0,0.3)]">
        <div className="mx-auto max-w-7xl px-3 py-2.5 lg:px-6 lg:py-3 lg:pr-28">
          <h2 id="cookie-consent-title" className="sr-only">
            {t.title}
          </h2>
          <div className="lg:flex lg:items-center lg:gap-6">
            <p className="min-w-0 flex-1 t-meta leading-snug text-muted-foreground">
              {t.bodyShort}{" "}
              <Link to={t.policyTo} className="font-medium text-primary underline underline-offset-2">
                {t.policyLabel}
              </Link>{" "}
              ·{" "}
              <Link to={t.privacyTo} className="font-medium text-primary underline underline-offset-2">
                {t.privacyLabel}
              </Link>
              {!showPrefs ? (
                <span className="lg:hidden">
                  {" "}
                  ·{" "}
                  <button
                    type="button"
                    onClick={openSettings}
                    className="font-medium text-primary underline underline-offset-2"
                    data-conversion="consent"
                    data-consent-action="customize"
                  >
                    {t.customize}
                  </button>
                </span>
              ) : null}
            </p>

            {!showPrefs ? (
              <div className="mt-2 grid grid-cols-2 gap-2 lg:mt-0 lg:flex lg:shrink-0">
                <button
                  type="button"
                  onClick={openSettings}
                  className={outlineBtn.replace("inline-flex ", "hidden lg:inline-flex ")}
                  data-conversion="consent"
                  data-consent-action="customize"
                >
                  {t.customize}
                </button>
                <button
                  type="button"
                  onClick={() => commit(REJECT_ALL, "reject_all")}
                  className={choiceBtn}
                  data-conversion="consent"
                  data-consent-action="reject_all"
                >
                  {t.rejectAll}
                </button>
                <button
                  type="button"
                  onClick={() => commit(ACCEPT_ALL, "accept_all")}
                  className={choiceBtn}
                  data-conversion="consent"
                  data-consent-action="accept_all"
                >
                  {t.acceptAll}
                </button>
              </div>
            ) : null}
          </div>

          {showPrefs ? (
            <>
              <div className="mt-2 grid max-h-[45vh] gap-2 overflow-y-auto pr-1 lg:mt-3 lg:grid-cols-2">
                <PrefRow title={t.necessary} desc={t.necessaryDesc} checked disabled pill={t.alwaysOn} />
                <PrefRow
                  title={t.preferences}
                  desc={t.preferencesDesc}
                  checked={choice.personalization_storage === "granted"}
                  onChange={(v) =>
                    setChoice((c) => ({
                      ...c,
                      personalization_storage: v ? "granted" : "denied",
                    }))
                  }
                />
                <PrefRow
                  title={t.statistics}
                  desc={t.statisticsDesc}
                  checked={choice.analytics_storage === "granted"}
                  onChange={(v) =>
                    setChoice((c) => ({ ...c, analytics_storage: v ? "granted" : "denied" }))
                  }
                />
                <PrefRow
                  title={t.marketing}
                  desc={t.marketingDesc}
                  checked={choice.ad_storage === "granted"}
                  onChange={(v) =>
                    setChoice((c) => ({
                      ...c,
                      ad_storage: v ? "granted" : "denied",
                      ad_user_data: v ? "granted" : "denied",
                      ad_personalization: v ? "granted" : "denied",
                    }))
                  }
                />
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2 lg:flex lg:justify-end">
                <button
                  type="button"
                  onClick={() => commit(choice, "save")}
                  className={`${outlineBtn} col-span-2`}
                  data-conversion="consent"
                  data-consent-action="save"
                >
                  {t.save}
                </button>
                <button
                  type="button"
                  onClick={() => commit(REJECT_ALL, "reject_all")}
                  className={choiceBtn}
                  data-conversion="consent"
                  data-consent-action="reject_all"
                >
                  {t.rejectAll}
                </button>
                <button
                  type="button"
                  onClick={() => commit(ACCEPT_ALL, "accept_all")}
                  className={choiceBtn}
                  data-conversion="consent"
                  data-consent-action="accept_all"
                >
                  {t.acceptAll}
                </button>
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function PrefRow(props: {
  title: string;
  desc: string;
  checked: boolean;
  disabled?: boolean;
  onChange?: (v: boolean) => void;
  pill?: string;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-border bg-muted/30 p-3">
      <input
        type="checkbox"
        className="mt-1 h-4 w-4 accent-primary"
        checked={props.checked}
        disabled={props.disabled}
        onChange={(e) => props.onChange?.(e.currentTarget.checked)}
      />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-foreground">{props.title}</span>
          {props.pill ? (
            <span className="rounded-full bg-muted px-2 py-0.5 t-meta font-medium uppercase tracking-wide text-muted-foreground">
              {props.pill}
            </span>
          ) : null}
        </div>
        <p className="mt-0.5 t-meta leading-relaxed text-muted-foreground">{props.desc}</p>
      </div>
    </label>
  );
}
