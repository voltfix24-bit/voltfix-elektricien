import { createFileRoute } from "@tanstack/react-router";

import { eurEn, prices } from "@/lib/pricing";
import heroImg from "@/assets/voltfix-lamp-ophangen.webp.asset.json";
import { PracticeCase } from "@/components/practice-case";
import { ServicePage } from "@/components/service-page";
import { Prose } from "@/components/prose";
import { AdsHeroBlock, CallQuoteActions } from "@/components/ads-hero-block";
import { GuideLinks } from "@/components/guide-links";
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
  {
    q: "How does the site visit work and when do I get the quote?",
    a: "We first plan a visit. The electrician looks at the fuse box, the existing wiring and the cable route, and discusses with you what needs to happen. You then get a quote with the work, the materials and a fixed price. We only plan the job after you agree.",
  },
  {
    q: "How long does it take before planned work can be done?",
    a: "That depends on the size of the job. A cooking circuit or extra circuit usually takes half a day; we also set aside half a day to replace a fuse box. For larger renovations we work in stages and agree the days in advance, so you know when someone will be in your home.",
  },
  {
    q: "Does the power have to be off all day during the work?",
    a: "No. We only switch off the circuits we are working on, and we agree in advance when the main switch has to go off. We keep that time as short as possible and plan it at a moment that suits you.",
  },
  {
    q: "What do I need to arrange with the owners' association (VvE)?",
    a: "Work in shared spaces, on the building's meter cupboard or in the riser shaft usually needs permission from the VvE. We give you a description of the work that you can submit. If you like, we arrange access to the meter room directly with the building manager.",
  },
  {
    q: "Can you work in a home while we live there?",
    a: "Yes, that is most of our work. We cover floors and furniture, work room by room and clean up every day. In listed and older buildings we cause as little damage as possible: we follow existing cable routes and use surface trunking where cutting into walls is not allowed.",
  },
  {
    q: "What happens when the job is finished?",
    a: "We test the installation and go through the work with you. You get a test report, a 12-month warranty on our work and a 2-year manufacturer warranty on installed materials.",
  },
  {
    q: "Do you also work for owners' associations, landlords and businesses in Amsterdam?",
    a: "Yes. We work for owners' associations, landlords, shops, offices and restaurants, with one regular electrician per address. The invoice is made out to the association or company.",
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

        <h2>When do you choose planned work instead of an emergency call?</h2>
        <p>
          An emergency call is for situations that cannot wait: no power, a short circuit, a burning smell
          or an RCD that keeps tripping. Anything that can wait is better as a planned job. You then pay the
          normal hourly rate instead of a fault rate, we bring the right materials in one go and we can do
          the work in one visit.
        </p>
        <ul>
          <li>Renovation, a new kitchen or a roof extension with new cables and circuits</li>
          <li>
            <a href="/en-gb/groepenkast-amsterdam">Replacing the fuse box</a> or adding extra circuits
          </li>
          <li>
            <a href="/en-gb/perilex-amsterdam">Connecting Perilex and a cooking circuit</a> for induction or
            a cooker
          </li>
          <li>
            <a href="/en-gb/ev-charger-installation-amsterdam">Installing an EV charger</a> at home or in a
            shared garage
          </li>
          <li>Installation work to NEN 1010, also before you sell or rent out your home</li>
          <li>Extra sockets, lighting, outdoor connections and dimmers</li>
        </ul>

        <h2>First contact, site visit and quote</h2>
        <p>
          It starts with a few questions: what kind of building is it, what do you want and what is in the
          meter cupboard now? A few photos of the fuse box and the place of the job are often enough. For
          larger jobs we visit you. The electrician checks the capacity of the installation, the existing
          cable route, the earthing and access to shafts and crawl spaces.
        </p>
        <p>
          You then get a quote with the work, the materials and the price. We only reserve the days after you
          agree. If something extra turns out to be needed during the work, the electrician stops and tells you
          the cost first.
        </p>

        <h2>Planning and how long it takes</h2>
        <p>
          For small jobs, such as an extra circuit, a cooking circuit or a few sockets, we plan half a day with
          an arrival hour, for example 09:00 – 10:00. We also set aside half a day to replace a fuse box; the
          power is then off for two hours at most. For a renovation we work in stages: first the cutting and
          cabling, later the finishing and testing, in line with the plasterer or kitchen fitter. You get the
          days in writing in advance.
        </p>

        <h2>Working while you live there</h2>
        <p>
          We do most jobs while you simply stay at home. We cover floors and furniture, work room by room and
          clean up at the end of every day. We plan drilling and cutting in the middle of the day, which is
          nicer for you and your neighbours. Where possible we use existing cable routes, so there is less to
          cut and repair.
        </p>

        <h3>Planned power cuts</h3>
        <p>
          Only the circuits we work on go off. To connect or replace a fuse box, the main switch has to be off
          for a short time; we agree that moment first and keep it as short as possible. Do you work from home,
          or do you have a freezer, server or medical equipment? Tell us in advance and we plan around it.
        </p>

        <h3>Permission from the owners' association (VvE)</h3>
        <p>
          Work on the meter room, the riser shaft or shared spaces usually needs permission from the VvE or
          building manager. We give you a description of the work that you can submit. If you like, we arrange
          access to the meter room, loading and unloading, and working hours directly with them.
        </p>

        <h2>Renovating older Amsterdam homes</h2>
        <p>
          In canal houses and pre-war homes we still regularly find old fuse boxes without an RCD, together with
          fragile wiring and little room for cables in historic walls. In 1930s homes in Zuid, De Pijp and West
          the problem is usually capacity: two or three circuits that have to supply a modern kitchen. In listed
          buildings we cause as little damage as possible and replace in stages, starting with the least safe
          circuits. Want to understand how an installation is built up first? Read our guide on{" "}
          <a href="/en-gb/how-to-assemble-a-fuse-box">how to assemble a fuse box</a>.
        </p>

        <h2>Three examples of planned work</h2>
        <h3>Upstairs flat — cooking circuit for induction</h3>
        <p>
          Are you replacing your gas cooker with induction? Tell us well before the kitchen is fitted. We look at
          the fuse box and the route to the kitchen, and install a separate cooking circuit with a{" "}
          <a href="/en-gb/perilex-amsterdam">Perilex connection</a>. This is often possible through existing
          conduits. If there is no free position in the box, we discuss whether you can extend it or whether
          replacing it is wiser.
        </p>
        <h3>Split building — several fuse boxes</h3>
        <p>
          In Centrum, West and Zuid many homes are split up or merged. One building then often has several fuse
          boxes and grid connections. We first find out which circuit belongs to which home. For an owners'
          association we can do the work in stages, so people can keep living there and the costs are spread.
        </p>
        <h3>Apartment — EV charger in the shared garage</h3>
        <p>
          Do you want to charge in a shared garage? We first calculate how much power is available. You use that
          to ask the owners' association for permission. Then we install an{" "}
          <a href="/en-gb/ev-charger-installation-amsterdam">EV charger</a> with its own circuit and kWh meter, so
          your use is measured separately.
        </p>

        <PracticeCase id="wasmachine" lang="en" />

        <h2>Completion, testing and warranty</h2>
        <p>
          We do all our work to the NEN 1010 standard. When we finish, we test the installation: the insulation
          resistance, the earth connection and the RCDs. We go through the result with you. You get a test
          report, a 12-month warranty on our work and a 2-year manufacturer warranty on installed materials. You
          can also use the report for your insurer or when you sell your home.
        </p>

        <h2>Local and fast across Amsterdam</h2>
        <p>
          We know the city, its buildings and Amsterdam's fuse boxes — from the canal houses in the
          centre to the apartments on IJburg. That means we reach you quickly and know exactly what
          to look out for in both older and newer homes.
        </p>
        <p>
          We work in all parts of Amsterdam (postcodes 1011 to 1109), plus{" "}
          <a href="/en-gb/electrician-amstelveen">Amstelveen</a>,{" "}
          <a href="/en-gb/electrician-diemen">Diemen</a>, Ouder-Amstel and Zaandam. We do not charge parking
          separately on top of the agreed price. Not sure whether we cover your address?{" "}
          <a href="/en-gb/contact">Contact us</a> and we will tell you straight away.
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
      <GuideLinks currentPath={enPath} />
      <EnAreaLinks currentPath={enPath} />
    </ServicePage>
  );
}
