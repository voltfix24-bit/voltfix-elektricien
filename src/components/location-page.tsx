import { Link } from "@tanstack/react-router";
import { MapPin } from "lucide-react";

import heroImg from "@/assets/voltfix-lamp-ophangen.webp.asset.json";
import { ServicePage } from "@/components/service-page";
import { PracticeCase } from "@/components/practice-case";
import { Prose } from "@/components/prose";
import { LocationCtaBlock } from "@/components/location-cta-block";
import {
  getLocationByPath,
  siblingLocations,
  type Location,
  type LocationGuide,
} from "@/data/locations";
import { getLocale, toNlPath } from "@/lib/i18n";
import {
  absoluteUrl,
  altLinks,
  breadcrumbSchema,
  faqSchema,
  ldScript,
  locationServiceSchema,
  pageMeta,
} from "@/lib/seo";

type Props = { path: string };

/**
 * Head-metadata generator voor hyperlokale landingspagina's.
 * Gebruik in het route-bestand:
 *   head: () => locationHead("/elektricien-amstelveen")
 */
export function locationHead(path: string) {
  const location = getLocationByPath(path);
  if (!location) return { meta: [{ title: "Locatie niet gevonden" }] };
  const en = getLocale(path) === "en";
  const postcodes = location.postcodes?.length ? ` (postcodes ${location.postcodes.join(", ")})` : "";
  return {
    meta: pageMeta({
      title: location.metaTitle,
      description: location.metaDescription,
      path,
      ogTitle: location.metaTitle,
      ogDescription: location.ogDescription,
      ogType: "article",
      locale: en ? "en" : "nl",
    }),
    links: [
      { rel: "canonical", href: absoluteUrl(path) },
      { rel: "preload", as: "image", href: heroImg.url, fetchpriority: "high" },
      ...altLinks(en ? toNlPath(path) : path),
    ],
    scripts: [
      ldScript(
        locationServiceSchema({
          name: `${en ? "Electrician" : "Elektricien"} ${location.name}`,
          description: en
            ? `Local, English-speaking electrician in ${location.name} for emergencies, faults, fuse boxes, perilex and EV chargers${postcodes}.`
            : `Lokale elektricien in ${location.name} voor spoed, storingen, groepenkast, perilex en laadpaal${postcodes}.`,
          path,
          postcodes: location.postcodes,
          neighborhoods: location.neighborhoods,
          containedIn: location.region === "Amsterdam" ? "Amsterdam" : location.name,
          lang: en ? "en" : "nl",
        }),
      ),
      ldScript(faqSchema(location.faqs, en ? "en" : "nl", path)),
      ldScript(
        breadcrumbSchema([
          { name: "Home", path: en ? "/en-gb" : "/" },
          en
            ? { name: "Electrician Amsterdam", path: "/en-gb/elektricien-amsterdam" }
            : { name: `Elektricien ${location.region}`, path: "/elektricien-amsterdam" },
          { name: location.name, path },
        ]),
      ),
    ],
  };
}

/**
 * Hyperlocal landing-page template.
 * Rendert een volledige lokale SEO pagina op basis van één entry uit
 * `src/data/locations.ts`. Voegt automatisch:
 *  - H1 "Elektricien {locatie}"
 *  - Klikbaar telefoonnummer boven de vouw (via ServicePage hero)
 *  - Body met kopjes en lijstjes
 *  - Interne links naar buurten en aangrenzende locaties
 *  - FAQ + FAQPage schema (via ServicePage/head van de route)
 */
export function LocationPage({ path }: Props) {
  const location = getLocationByPath(path);
  if (!location) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center">
        <p className="text-muted-foreground">Locatie niet gevonden.</p>
      </div>
    );
  }

  const siblings = siblingLocations(path);
  const en = getLocale(path) === "en";

  return (
    <ServicePage
      path={location.path}
      eyebrow={location.eyebrow}
      title={location.h1 ?? `${en ? "Electrician" : "Elektricien"} ${location.name}`}
      intro={location.intro}
      image={heroImg.url}
      imageAlt={
        en
          ? `VoltFix electrician at work in ${location.name}`
          : `VoltFix elektricien aan het werk in ${location.name}`
      }
      whatsappMessage={location.whatsappMessage}
      faqs={location.faqs}
    >
      <Prose>
        {location.sections.map((s, i) => {
          if (s.type === "p") return <p key={i}>{s.text}</p>;
          if (s.type === "h2") return <h2 key={i}>{s.text}</h2>;
          if (s.type === "h3") return <h3 key={i}>{s.text}</h3>;
          return (
            <ul key={i}>
              {s.items.map((it) => (
                <li key={it}>{it}</li>
              ))}
            </ul>
          );
        })}

        {location.guides?.map((g) => (
          <p key={g}>
            {en ? "Read more: " : "Lees ook: "}
            <Link to={GUIDES[g][en ? "en" : "nl"].to} className={linkClass}>
              {GUIDES[g][en ? "en" : "nl"].label}
            </Link>
          </p>
        ))}

        {location.caseId && <PracticeCase id={location.caseId} lang={en ? "en" : "nl"} />}

        {en ? (
          <p>
            No power or a short circuit right now? Call our{" "}
            <Link to="/en-gb/spoed-elektricien-amsterdam" className={linkClass}>
              emergency electrician in Amsterdam
            </Link>
            , available day and night.
          </p>
        ) : (
          <p>
            Nu geen stroom of kortsluiting? Bel dan direct onze{" "}
            <Link to="/spoed-elektricien-amsterdam" className={linkClass}>
              spoed elektricien in Amsterdam
            </Link>
            , dag en nacht bereikbaar.
          </p>
        )}

        {location.neighborhoods && location.neighborhoods.length > 0 && (
          <>
            <h2>
              {en ? "Service area in" : "Werkgebied in"} {location.name}
            </h2>
            <p>
              {en ? `We work across ${location.name}, including` : `We werken in heel ${location.name}, waaronder`}{" "}
              {location.neighborhoods.map((n, i, arr) => (
                <span key={n}>
                  <strong>{n}</strong>
                  {i < arr.length - 2 ? ", " : i === arr.length - 2 ? (en ? " and " : " en ") : "."}
                </span>
              ))}
            </p>
          </>
        )}
      </Prose>

      <LocationCtaBlock
        name={location.name}
        lang={en ? "en" : "nl"}
        postcodes={location.postcodes}
        whatsappMessage={location.whatsappMessage}
        gtmLocation={`location-cta-${location.path.replace(/^\//, "")}`}
      />

      <LocalServiceLinks name={location.name} en={en} />

      {siblings.length > 0 && <SiblingLocations current={location} siblings={siblings} en={en} />}
    </ServicePage>
  );
}

const LOCAL_SERVICES: { to: string; label: (n: string) => string }[] = [
  { to: "/spoed-elektricien-amsterdam", label: (n) => `Spoed elektricien in ${n}` },
  { to: "/groepenkast-amsterdam", label: (n) => `Groepenkast vervangen in ${n}` },
  { to: "/perilex-amsterdam", label: (n) => `Perilex aansluiten in ${n}` },
  { to: "/laadpaal-amsterdam", label: (n) => `Laadpaal installeren in ${n}` },
  { to: "/stroomstoring-amsterdam", label: (n) => `Stroomstoring in ${n}` },
];

const LOCAL_SERVICES_EN: typeof LOCAL_SERVICES = [
  { to: "/en-gb/spoed-elektricien-amsterdam", label: (n) => `Emergency electrician in ${n}` },
  { to: "/en-gb/groepenkast-amsterdam", label: (n) => `Fuse box replacement in ${n}` },
  { to: "/en-gb/perilex-amsterdam", label: (n) => `Perilex connection in ${n}` },
  { to: "/en-gb/ev-charger-installation-amsterdam", label: (n) => `EV charger installation in ${n}` },
  { to: "/en-gb/stroomstoring-amsterdam", label: (n) => `Power outage in ${n}` },
];

const linkClass = "font-medium text-primary underline underline-offset-4";

const GUIDES: Record<LocationGuide, Record<"nl" | "en", { to: string; label: string }>> = {
  "oude-groepenkast": {
    nl: { to: "/oude-groepenkast-vervangen-of-uitbreiden", label: "Oude groepenkast: vervangen of uitbreiden?" },
    en: { to: "/en-gb/replace-or-extend-old-fuse-box", label: "Old fuse box: replace or extend?" },
  },
  verzwaren: {
    nl: { to: "/aansluiting-verzwaren-liander", label: "Aansluiting verzwaren bij Liander" },
    en: { to: "/en-gb/upgrade-power-connection-liander", label: "Upgrading to three-phase power with Liander" },
  },
};

function LocalServiceLinks({ name, en }: { name: string; en: boolean }) {
  return (
    <section className="border-t border-border bg-surface">
      <div className="mx-auto max-w-6xl px-4 py-12">
        <h2 className="text-2xl font-bold sm:text-3xl">{en ? "Services in" : "Diensten in"} {name}</h2>
        <p className="mt-3 max-w-2xl text-muted-foreground">
          {en
            ? `From emergencies and faults to EV chargers, fuse boxes and Perilex: VoltFix is your local electrician in ${name}.`
            : `Van spoed en storingen tot laadpaal, groepenkast en perilex — VoltFix is uw lokale elektricien voor alle elektra in ${name}.`}
        </p>
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(en ? LOCAL_SERVICES_EN : LOCAL_SERVICES).map((s) => (
            <Link
              key={s.to}
              to={s.to}
              className="group inline-flex items-center gap-3 rounded-lg border border-border bg-background px-4 py-3 text-sm font-medium transition-colors hover:border-primary/50 hover:bg-primary/5"
            >
              <MapPin className="h-4 w-4 text-primary" />
              {s.label(name)}
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}


function SiblingLocations({
  current,
  siblings,
  en,
}: {
  current: Location;
  siblings: Location[];
  en: boolean;
}) {
  const heading =
    current.region === "Amsterdam"
      ? en
        ? "Electrician in other parts of Amsterdam"
        : "Elektricien in andere wijken van Amsterdam"
      : en
        ? "Electrician in the Amsterdam region"
        : "Elektricien in de regio Amsterdam";
  return (
    <section className="border-t border-border bg-background">
      <div className="mx-auto max-w-6xl px-4 py-12">
        <h2 className="text-2xl font-bold sm:text-3xl">{heading}</h2>
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {siblings.map((s) => (
            <Link
              key={s.path}
              to={s.path}
              className="group inline-flex items-center gap-3 rounded-lg border border-border bg-surface px-4 py-3 text-sm font-medium transition-colors hover:border-primary/50 hover:bg-primary/5"
            >
              <MapPin className="h-4 w-4 text-primary" />
              {en ? "Electrician" : "Elektricien"} {s.name}
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
