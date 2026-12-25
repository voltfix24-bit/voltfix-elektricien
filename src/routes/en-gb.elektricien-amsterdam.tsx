import { createFileRoute } from "@tanstack/react-router";

import { eurEn, prices } from "@/lib/pricing";
import heroImg from "@/assets/voltfix-lamp-ophangen.webp.asset.json";
import { PracticeCase } from "@/components/practice-case";
import { ServicePage } from "@/components/service-page";
import { Prose } from "@/components/prose";
import { AdsHeroBlock, CallQuoteActions } from "@/components/ads-hero-block";
import { EnAreaLinks } from "@/components/en-area-links";
import {
  absoluteUrl,
  altLinks,
  breadcrumbSchema,
  faqSchema,
  ldScript,
  ogImage,
  serviceSchema,
  pageMeta,
} from "@/lib/seo";
import { priceProcessFaqs } from "@/data/service-faqs";

const nlPath = "/elektricien-amsterdam";
const enPath = "/en-gb/elektricien-amsterdam";

const faqs = [
  {
    q: "Do you need an electrician in Amsterdam?",
    a: "You need a qualified electrician in Amsterdam whenever the work touches the fixed installation: a fuse box or circuit that keeps tripping, a burning smell or scorch marks, no power, a perilex or cooker circuit for an induction hob, an EV charger, or extra sockets and lighting. Dutch rules (NEN 1010) require this work to be safe and, for a fuse box or new circuit, carried out and tested by a professional. VoltFix is available 24/7 for emergencies, is on site within 1 hour in and around Amsterdam and works in English and Dutch.",
  },
  {
    q: "How fast can an electrician reach me in Amsterdam?",
    a: "For emergencies you can reach us by phone 24/7 and we are on site within 1 hour. For planned work we usually schedule within a few working days.",
  },
  {
    q: "Do your electricians speak English?",
    a: "Yes. All our electricians speak both English and Dutch, so you can explain the job and get the whole process — quote, appointment, the work itself and the invoice — handled in English. We help expats across Amsterdam every week.",
  },
  {
    q: "Do you have an emergency electrician in Amsterdam?",
    a: "Yes, our emergency service is available 24/7, including evenings, weekends and public holidays. Call us and we'll come as quickly as possible.",
  },
  {
    q: "What does an electrician in Amsterdam cost?",
    a: "We work with transparent rates and a fixed price agreed up front. We discuss the call-out fee and hourly rate straight away, so there are no surprises.",
  },
  {
    q: "What jobs does VoltFix handle?",
    a: "From faults and short circuits to fuse box replacement, perilex connections, extra sockets, lighting and complete installations — for homes and businesses across Amsterdam.",
  },
  {
    q: "Are you certified and do you give a warranty?",
    a: "Our electricians are fully qualified and work to the NEN 1010 standard. We provide a warranty on completed work and installed materials.",
  },
  ...priceProcessFaqs.en.elektricien,
];


export const Route = createFileRoute("/en-gb/elektricien-amsterdam")({
  head: () => ({
    meta: pageMeta({
      title: "Electrician in Amsterdam | English-speaking, 24/7 | VoltFix",
      description:
        `English-speaking electrician in Amsterdam. Faults from ${eurEn(prices.emergencyFirstHour)} for the first hour, planned work ${eurEn(prices.hourly)} per hour, incl. VAT. No call-out fee. Call 24/7.`,
      path: enPath,
      ogTitle: "Electrician Amsterdam",
      ogDescription: "English-speaking electrician for faults and planned work. Clear rates incl. VAT, available by phone 24/7.",
      locale: "en",
    }),
    links: [{ rel: "canonical", href: absoluteUrl(enPath) }, ...altLinks(nlPath)],
    scripts: [
      ldScript(
        serviceSchema({
          name: "Electrician Amsterdam",
          description:
            "Local electrician in Amsterdam for emergencies, faults, fuse boxes and all electrical installations. English-speaking.",
          path: enPath,
          locale: "en",
        }),
      ),
      ldScript(faqSchema(faqs, "en", enPath)),
      ldScript(
        breadcrumbSchema([
          { name: "Home", path: enPath.replace("/elektricien-amsterdam", "") },
          { name: "Electrician Amsterdam", path: enPath },
        ]),
      ),
    ],
  }),
  component: Page,
});

function Page() {
  return (
    <ServicePage
      path={enPath}
      eyebrow="24/7 emergency service in Amsterdam"
      title="Electrician in Amsterdam — emergency or planned"
      intro="Available 24/7 for emergencies and on site within 1 hour. Planned work with a price up front."
      heroExtra={<AdsHeroBlock locale="en" />}
      heroActions={<CallQuoteActions locale="en" />}
      image={heroImg.url}
      imageAlt="VoltFix electrician at work in an Amsterdam home"
      whatsappMessage="Hi VoltFix, I'm looking for an electrician in Amsterdam."
      faqs={faqs}
    >
      <Prose>
        <p>
          Finding a good <strong>electrician in Amsterdam</strong> who responds fast, communicates
          honestly and delivers quality work — that's what VoltFix stands for. Whether it's an acute
          fault, a new fuse box or extra sockets, we help you safely and with a fixed price agreed
          up front. We work in English, so expats can rely on us too.
        </p>

        <h2>Emergency electrician in Amsterdam</h2>
        <p>
          No power or a short circuit? Our <strong>emergency electrician</strong> is available 24/7
          — including evenings, weekends and public holidays. We are on site
          within 1 hour, trace the cause and get your power safely back on.
        </p>

        <h2>What can you call us for?</h2>
        <ul>
          <li>Fixing faults, short circuits and power outages</li>
          <li>Replacing or extending your fuse box with extra circuits</li>
          <li>Connecting perilex and cooker circuits for induction or ranges</li>
          <li>Extra sockets, switches and lighting</li>
          <li>Installing and replacing RCDs</li>
          <li>Repairing earthing, also when a boiler keeps locking out</li>
          <li>Complete electrical installations for home and business</li>
        </ul>

        <PracticeCase id="wasmachine" lang="en" />

        <h2>Local and fast across Amsterdam</h2>
        <p>
          We know the city, its buildings and Amsterdam's fuse boxes — from the canal houses in the
          centre to the apartments on IJburg. That means we reach you quickly and know exactly what
          to look out for in both older and newer homes.
        </p>

        <h2>What does an electrician in Amsterdam cost?</h2>
        <ul>
          <li>
            <strong>Planned work:</strong> {eurEn(prices.hourly)} per hour, Mon–Fri 08:00–18:00
          </li>
          <li>
            <strong>Fault or emergency, Mon–Fri 08:00–18:00:</strong>{" "}
            {eurEn(prices.emergencyFirstHour)} for the first hour
          </li>
          <li>
            <strong>Evenings, nights, weekends and public holidays:</strong>{" "}
            {eurEn(prices.offHoursFirstHour)} for the first hour
          </li>
        </ul>
        <p>
          All rates include VAT, and there is no call-out fee in Amsterdam, Amstelveen, Diemen,
          Ouder-Amstel and Zaandam. After the first hour of a fault call we charge per 15 minutes.
        </p>
        <p>
          You always get a fixed price agreed up front, so you're never faced with surprises. All
          our work is carried out to the NEN 1010 standard and we provide a warranty on completed
          work and installed materials. Call us or send a WhatsApp with your question and address in
          Amsterdam, and we'll take it from there.
        </p>
      </Prose>
      <EnAreaLinks currentPath={enPath} />
    </ServicePage>
  );
}
