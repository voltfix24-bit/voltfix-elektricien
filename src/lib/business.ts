// Central VoltFix business data — used across pages, CTAs and structured data.

const GOOGLE_PLACE_ID = "ChIJwXV-DD_jxUcRTe3MYP9asN0";
// Stabiele Google Maps-URL van de actieve VoltFix-vermelding (geverifieerd via
// de Business Profile API op 26-10-2026: VoltFix, Jacob van Lennepkade 142).
const GOOGLE_MAPS_PLACE_URL = "https://maps.google.com/maps?cid=15974367931170352461";

export const business = {
  name: "VoltFix",
  legalName: "VoltFix V.O.F",
  alternateName: "VoltFix",
  // Primaire domeinversie is www. Non-www (https://voltfix.nl) moet op
  // hostingniveau met een 301 naar https://www.voltfix.nl/* worden geredirect.
  domain: "www.voltfix.nl",
  url: "https://www.voltfix.nl",
  city: "Amsterdam",
  region: "Noord-Holland",
  country: "NL",
  // Volledig adres — zichtbaar in de voettekst, op de contactpagina en in het
  // privacybeleid, altijd met "(geen bezoekadres)" erbij (eigenaar, 25-12-2026).
  // Niet als bezoeklocatie in structured data zetten.
  streetAddress: "Jacob van Lennepkade 142",
  postalCode: "1053 MV",
  email: "info@voltfix.nl",
  phoneDisplay: "06 83 83 06 70",
  phoneE164: "+31683830670",
  phoneInternational: "+31 6 83 83 06 70",
  kvk: "95572589",
  btw: "NL867186549B01",

  googleBusinessProfile: "https://share.google/5j0CCSArsSiNaj4dw",
  // Volledige, stabiele Google Maps-URL van de actieve vermelding (CID uit het
  // bedrijfsprofiel). Gebruikt in schema.org sameAs — betrouwbaarder dan de
  // korte share.google-link, die alleen een redirect is.
  googleMapsPlace: GOOGLE_MAPS_PLACE_URL,
  // Directe link naar de actuele Google-beoordelingen van de actieve
  // vermelding — gebruikt naast elke weergegeven reviewscore.
  googleReviewsUrl: GOOGLE_MAPS_PLACE_URL,
  // Exact Google Places ID van de VoltFix-vermelding. Gebruikt in schema.org
  // hasMap zodat Google de pin en het profiel direct kan koppelen.
  googlePlaceId: GOOGLE_PLACE_ID,

  // Bing Places-vermelding. Vul hier de publieke URL in zodra de vermelding
  // door Bing is geverifieerd; hij wordt dan automatisch opgenomen in sameAs.
  bingPlaces: "",
  // Directe "sterren"-link uit Google Bedrijfsprofiel — opent het reviewformulier.
  googleReviewLink: "https://g.page/r/CU3tzGD_WrDdEAE/review",
  instagram: "https://www.instagram.com/voltfix_elektricien",
  linkedin: "https://www.linkedin.com/company/voltfix/",
  certifications: [
    // Lidmaatschap bevestigd door de eigenaar op 7 oktober 2026.
    "Lid van Techniek Nederland — branchevereniging installatietechniek",
    "VCA** — Veiligheid, Gezondheid & Milieu Checklist Aannemers (twee sterren)",
    "ISO 9001 — Kwaliteitsmanagementsysteem",
    "Erkend Leerbedrijf (SBB) — opleider elektrotechniek",
    "NEN 1010 — Laagspanningsinstallaties",
    "NEN 3140 — Inspectie elektrische installaties",
    "InstallQ / Sterkin gecertificeerd installateur",
    "KvK-geregistreerd",
    "BTW-plichtig ondernemer",
  ],
  // Genormaliseerde credentials — gebruikt in JSON-LD hasCredential met recognizedBy.
  credentials: [
    {
      name: "Lid van Techniek Nederland",
      abbrev: "Techniek Nederland",
      description:
        "Lidmaatschap van Techniek Nederland, de branchevereniging voor installateurs en technisch dienstverleners. Bevestigd door de eigenaar op 7 oktober 2026.",
      recognizedBy: "Techniek Nederland",
      recognizedByUrl: "https://www.technieknederland.nl/",
      url: "https://www.technieknederland.nl/",
    },
    {
      name: "VCA** (twee sterren)",
      abbrev: "VCA**",
      description:
        "Veiligheid, Gezondheid en Milieu Checklist Aannemers — bedrijfscertificaat, niveau twee sterren.",
      recognizedBy: "SSVV (Stichting Samenwerken Voor Veiligheid)",
      recognizedByUrl: "https://www.ssvv.nl/",
      url: "https://www.ssvv.nl/vca",
    },
    {
      name: "ISO 9001",
      abbrev: "ISO 9001",
      description: "Internationale norm voor kwaliteitsmanagementsystemen.",
      recognizedBy: "International Organization for Standardization (ISO)",
      recognizedByUrl: "https://www.iso.org/",
      url: "https://www.iso.org/iso-9001-quality-management.html",
    },
    {
      name: "Erkend Leerbedrijf",
      abbrev: "SBB Erkend Leerbedrijf",
      description:
        "Officieel erkend leerbedrijf voor mbo-studenten elektrotechniek; opleidingsplaats en begeleiding.",
      recognizedBy: "Samenwerkingsorganisatie Beroepsonderwijs Bedrijfsleven (SBB)",
      recognizedByUrl: "https://www.s-bb.nl/",
      url: "https://www.s-bb.nl/bedrijven/erkenning/",
    },
  ],
  // Vaste monteurs — zichtbare E-E-A-T-signalen (Person JSON-LD + byline).
  // Alleen voornamen: geen achternaam, foto, persoonlijk profiel of diploma's (besluit eigenaar, 22-12-2026).
  team: [
    {
      id: "hassan",
      name: "Hassan",
      jobTitle: "Elektricien",
      jobTitleEn: "Electrician",
      // Gestart als elektricien in september 2010 — ervaring wordt hieruit berekend.
      careerStartYear: 2010,
      get yearsExperience() {
        return new Date().getFullYear() - 2010;
      },
      bioNl:
        "Elektricien bij VoltFix, actief in de installatietechniek sinds 2010 en VCA-gecertificeerd.",
      bioEn:
        "Electrician at VoltFix, working in electrical installation since 2010 and VCA-certified.",
      knowsAbout: [
        "Elektrische installaties",
        "Groepenkast vervangen",
        "Storingsherstel",
        "NEN 1010 / NEN 3140",
        "Veiligheid",
      ],
    },
    {
      // Tweede monteur. Bewust zonder certificaat- of opleidingsclaims:
      // alleen wat verifieerbaar en feitelijk is.
      id: "nasser",
      name: "Nasser",
      jobTitle: "Elektricien",
      jobTitleEn: "Electrician",
      careerStartYear: null,
      bioNl:
        "Elektricien bij VoltFix. Voert dagelijks installatiewerk, storingen en groepenkastklussen uit in Amsterdam en directe omgeving, volgens NEN 1010.",
      bioEn:
        "Electrician at VoltFix. Carries out installation work, fault-finding and fuse box jobs across Amsterdam and the surrounding area, working to NEN 1010.",
      knowsAbout: [
        "Elektrische installaties",
        "Groepenkast vervangen",
        "Storingsherstel",
      ],
    },
  ],

  tagline: "Snel, betrouwbaar en lokaal — 24/7 spoedservice in heel Amsterdam.",

  // Openingsdatum volgens de eigenaar (25-12-2026): augustus 2011, gelijk aan het
  // Google-bedrijfsprofiel. Later van rechtsvorm gewijzigd naar V.O.F. Dit is dus NIET de registratiedatum van de
  // V.O.F. in het KvK-register. Enige bron voor "sinds …" in NL én EN.
  foundingDate: "2011-08",
  foundingYear: "2011",

  paymentAccepted: ["Cash", "Credit Card", "Invoice", "iDEAL", "Bank Transfer"],
  currenciesAccepted: "EUR",
  // Belofte voor een eerste reactie op een aanvraag (eigenaar, 24-12-2026).
  // Dit is GEEN aankomsttijd.
  replyMinutes: 15,
  // Middelpunt van Amsterdam voor het werkgebied — geen vestigingsadres.
  serviceAreaCenter: { latitude: 52.3676, longitude: 4.9041 },
  // Straal (km) van het servicegebied.
  serviceRadiusKm: 25,
  // Google Maps-URL met exact Places ID, zodat Google de pin en het profiel
  // kan koppelen aan de LocalBusiness-entiteit in schema.org.
  hasMap: `https://www.google.com/maps/place/?q=place_id:${GOOGLE_PLACE_ID}`,
  // Eigenaar bevestigt 24/7 geopend; dagdeeltarieven blijven apart gelden.
  openingHours: [
    { days: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"], opens: "00:00", closes: "23:59" },
  ],
} as const;

// Bouwt een absolute URL voor canonical/og:url op basis van de primaire (www) domeinversie.
export function absoluteUrl(path: string) {
  if (path === "/") return `${business.url}/`;
  return `${business.url}${path}`;
}

export const telHref = `tel:${business.phoneE164}`;
export const mailHref = `mailto:${business.email}`;

// De enige aankomstboodschap van de hele site (NL + EN): bij spoed
// binnen 1 uur ter plaatse in Amsterdam en omgeving (eigenaar, 25-12-2026). Altijd in deze
// bewoording, nooit in minuten of een andere termijn. Afgedwongen door
// scripts/check-response-promise.mjs.
export const arrivalByPhoneNl = "24/7 bereikbaar · bij spoed binnen 1 uur ter plaatse";
export const arrivalByPhoneEn = "Available 24/7 · on site within 1 hour in emergencies";
export const arrivalByPhoneSentenceNl =
  "Bij spoed 24/7 telefonisch bereikbaar en binnen 1 uur ter plaatse in Amsterdam en omgeving";
export const arrivalByPhoneSentenceEn =
  "Available by phone 24/7 for emergencies and on site within 1 hour in and around Amsterdam";

// WhatsApp loopt via hetzelfde nummer als bellen — één nummer voor alles.
export const whatsappNumber = "31683830670";

// Officiële WhatsApp Business "click-to-chat" endpoint. Opent WhatsApp
// (Business) op mobiel en WhatsApp Web op desktop, met vooringevuld bericht.
// Docs: https://faq.whatsapp.com/5913398998672934
//
// UTM-parameters worden ook meegegeven: WhatsApp zelf negeert ze, maar
// GTM/GA4 leggen de uitgaande klik-URL vast, zodat je in Analytics per
// bron/medium/campagne kunt zien welke WhatsApp-CTA een conversie opleverde.
export type WhatsappUtm = {
  /** utm_source, bv. "website" of "google". Default: "website". */
  source?: string;
  /** utm_medium, bv. "whatsapp". Default: "whatsapp". */
  medium?: string;
  /** utm_campaign, bv. het paginapad "/perilex-amsterdam". */
  campaign?: string;
  /** utm_content, bv. de CTA-locatie "home-hero" of "mobile-cta-bar". */
  content?: string;
  /** utm_term, bv. de taal "nl" / "en". */
  term?: string;
};

export function whatsappHref(message?: string, utm?: WhatsappUtm) {
  const params = new URLSearchParams({ phone: whatsappNumber });
  if (message) params.set("text", message);
  params.set("utm_source", utm?.source ?? "website");
  params.set("utm_medium", utm?.medium ?? "whatsapp");
  if (utm?.campaign) params.set("utm_campaign", utm.campaign);
  if (utm?.content) params.set("utm_content", utm.content);
  if (utm?.term) params.set("utm_term", utm.term);
  return `https://api.whatsapp.com/send?${params.toString()}`;
}

// ---------------------------------------------------------------------------
// Google review link met UTM-tracking
// ---------------------------------------------------------------------------
// De g.page-URL van Google negeert querystrings zelf, maar GA4/GTM leggen de
// uitgaande klik-URL vast. Zo zie je per kanaal (WhatsApp, e-mail, QR, /review
// redirect) hoeveel reviews-klikken je krijgt.

export type ReviewUtm = {
  /** utm_source, bv. "whatsapp", "email", "qr", "invoice". Default: "website". */
  source?: string;
  /** utm_medium, bv. "post-job". Default: "post-job". */
  medium?: string;
  /** utm_campaign, bv. "review-request". */
  campaign?: string;
  /** utm_content, bv. de CTA-locatie "footer" of "thank-you-page". */
  content?: string;
};

export function reviewHref(utm?: ReviewUtm) {
  const params = new URLSearchParams();
  params.set("utm_source", utm?.source ?? "website");
  params.set("utm_medium", utm?.medium ?? "post-job");
  params.set("utm_campaign", utm?.campaign ?? "review-request");
  if (utm?.content) params.set("utm_content", utm.content);
  return `${business.googleReviewLink}?${params.toString()}`;
}

// ---------------------------------------------------------------------------
// Gecodeerde Instagram / LinkedIn links met UTM-tags
// ---------------------------------------------------------------------------
// Deze helpers voegen utm-parameters toe zodat je in Google Analytics 4 en
// andere analytics-tools kunt zien welke pagina's en componenten verwijzen
// naar de sociale profielen. De 'raw' instagram/linkedin waarden in `business`
// blijven onveranderd voor schema.org sameAs.
//
// Voorbeeld:
//   socialHref("instagram", "footer", "/over-ons") ->
//     https://www.instagram.com/voltfix_elektricien?utm_source=voltfix.nl&utm_medium=social&utm_campaign=%2Fover-ons&utm_content=instagram&utm_term=footer
// ---------------------------------------------------------------------------

export type SocialUtm = {
  /** Paginapad waarop de link staat, bv. "/over-ons". */
  pagePath?: string;
  /** Component/locatie, bv. "footer", "contact", "about-social". */
  location?: string;
  /** Taal van de pagina, bv. "nl" of "en". */
  language?: string;
};

function buildSocialUrl(baseUrl: string, network: "instagram" | "linkedin", utm?: SocialUtm) {
  const params = new URLSearchParams({
    utm_source: business.domain,
    utm_medium: "social",
    utm_content: network,
  });
  if (utm?.pagePath) params.set("utm_campaign", utm.pagePath);
  if (utm?.location) params.set("utm_term", utm.location);
  if (utm?.language) params.set("utm_language", utm.language);
  return `${baseUrl}?${params.toString()}`;
}

export function instagramHref(utm?: SocialUtm) {
  return buildSocialUrl(business.instagram, "instagram", utm);
}

export function linkedinHref(utm?: SocialUtm) {
  return buildSocialUrl(business.linkedin, "linkedin", utm);
}

export const defaultWhatsappMessage =
  [
    "Hallo VoltFix 👋",
    "",
    "Ik wil graag een offerte / afspraak voor een elektra-klus in Amsterdam.",
    "",
    "• Type klus: ",
    "• Adres / wijk: ",
    "• Gewenste datum: ",
    "",
    "Alvast bedankt!",
  ].join("\n");

export const defaultWhatsappMessageEn =
  [
    "Hi VoltFix 👋",
    "",
    "I would like a quote / appointment for an electrical job in Amsterdam.",
    "",
    "• Type of job: ",
    "• Address / area: ",
    "• Preferred date: ",
    "",
    "Thanks in advance!",
  ].join("\n");

export const serviceAreas = [
  "Amsterdam Centrum",
  "Amsterdam-Zuid",
  "Amsterdam-West",
  "Amsterdam-Oost",
  "Amsterdam-Noord",
  "De Pijp",
  "Jordaan",
  "Oud-West",
  "Watergraafsmeer",
  "Bos en Lommer",
  "Amsterdam-Zuidoost",
  "IJburg",
  "Amstelveen",
  "Diemen",
  "Ouder-Amstel",
  "Zaandam",
];

export const navLinks = [
  { to: "/", label: "Home" },
  { to: "/spoed-elektricien-amsterdam", label: "Spoed" },
  { to: "/groepenkast-amsterdam", label: "Groepenkast" },
  { to: "/perilex-amsterdam", label: "Perilex" },
  { to: "/stroomstoring-amsterdam", label: "Stroomstoring" },
  { to: "/over-ons", label: "Over ons" },
  { to: "/contact", label: "Contact" },
] as const;
