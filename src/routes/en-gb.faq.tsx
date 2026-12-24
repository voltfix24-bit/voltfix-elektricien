import { createFileRoute } from "@tanstack/react-router";

import { CtaBand } from "@/components/cta-band";
import { ServiceFaq, type Faq } from "@/components/service-faq";
import { RatesTable } from "@/components/rates-table";
import { TechnicianByline } from "@/components/technician-byline";
import { business } from "@/lib/business";
import { prices, warranties, eurEn, perHourEn } from "@/lib/pricing";
import { absoluteUrl, altLinks, breadcrumbSchema, faqSchema, ldScript, pageMeta } from "@/lib/seo";
import { perilexConsumerAmount } from "@/lib/perilex-content";

const nlPath = "/veelgestelde-vragen";
const enPath = "/en-gb/faq";

export const faqsEn: Faq[] = [
  {
    q: "How much does an electrician in Amsterdam cost?",
    a: `During office hours we charge ${perHourEn(prices.hourly)} incl. VAT (Mon–Fri 08:00–18:00), call-out included in Amsterdam, Amstelveen, Diemen, Ouder-Amstel and Zaandam. A fault call is ${eurEn(prices.emergencyFirstHour)} for the first hour all-in. In the evening, at night, at weekends and on public holidays it is ${eurEn(prices.offHoursFirstHour)} for the first hour. After that we bill per 15 minutes.`,
  },
  {
    q: "What does an emergency electrician cost at night or at the weekend?",
    a: `Outside office hours — evening, night, weekend and public holidays — the start rate is ${eurEn(prices.offHoursFirstHour)} for the first hour all-in. For an emergency during office hours you simply pay the normal fault rate of ${eurEn(prices.emergencyFirstHour)}, with no surcharge.`,
  },
  {
    q: "How quickly can VoltFix be on site?",
    a: "For emergencies you can reach us by phone 24/7 across Amsterdam. Call for short circuits, power cuts or a fuse box that will not switch back on, and we tell you the next available arrival time on the call.",
  },
  {
    q: "What warranty does VoltFix provide?",
    a: `${warranties.en.sentence} ${warranties.en.startNote}`,
  },
  {
    q: "Which certifications do you hold?",
    a: "Our electrician Hassan has worked in electrical installation since 2010 and is VCA-certified. VoltFix works to NEN 1010 and NEN 3140 and is a registered, recognised training company.",
  },
  {
    q: "What does replacing a fuse box cost?",
    a: `All-in packages from ${eurEn(prices.groepenkastFrom)} for single-phase basic with 6–8 circuits. Three-phase basic with 6–8 circuits costs ${eurEn(prices.groepenkast3Phase)}; three-phase extended with 10–12 circuits ${eurEn(prices.groepenkast3PhaseExtended)}. Materials, installation and 21% VAT included. We confirm the final fixed price after a photo review or site inspection.`,
  },
  {
    q: "What does connecting a perilex or cooker circuit cost?",
    a: `Connecting a Perilex plug to an appliance costs ${perilexConsumerAmount("existing_connection_standard", "en")} when a suitable socket and working circuit already exist. A new cable, circuit, socket or consumer-unit change is assessed and quoted first.`,
  },
  {
    q: "Can you install an EV charger?",
    a: `Yes. A 1-phase wallbox installation starts from ${eurEn(prices.laadpaal1PhaseFrom)} and 3-phase from ${eurEn(prices.laadpaal3PhaseFrom)}, including a NEN 1010 installation certificate. If there is no free circuit, an extra circuit is added from ${eurEn(prices.laadpaalExtraGroupFrom)}.`,
  },
  {
    q: "My RCD keeps tripping — what now?",
    a: "We test the installation circuit by circuit with professional measuring equipment. Common causes are moisture, a faulty appliance or outdated wiring. We fix the cause and then check the whole installation.",
  },
  {
    q: "Which areas do you cover?",
    a: "All of Amsterdam (Centre, Zuid, West, Oost, Noord, De Pijp, Jordaan, Watergraafsmeer, Zuidoost, IJburg) and the surrounding region: Amstelveen, Diemen, Ouder-Amstel and Zaandam.",
  },
  {
    q: "Do you speak English?",
    a: "Yes — our engineers help expats in English, by phone, WhatsApp and on site.",
  },
  {
    q: "Do I get a price up front?",
    a: "Yes. Fixed services get a fixed price up front. If a job runs over or extra materials are needed, the engineer stops and tells you the extra cost first — only then do we continue.",
  },
  {
    q: "How do I book an appointment?",
    a: `Call ${business.phoneDisplay}, send a WhatsApp message or request a quote through the contact form. For appointments within 48 hours, calling or WhatsApp is fastest.`,
  },
];

export const Route = createFileRoute("/en-gb/faq")({
  head: () => ({
    meta: pageMeta({
      title: "FAQ | Electrician Amsterdam — VoltFix",
      description:
        "Answers on rates, emergencies, warranty and certification. €90/hour office hours, €145 first hour evenings and weekends, 24/7 English-speaking.",
      path: enPath,
      locale: "en",
    }),
    links: [{ rel: "canonical", href: absoluteUrl(enPath) }, ...altLinks(nlPath)],
    scripts: [
      ldScript(faqSchema(faqsEn, "en", enPath)),
      ldScript(
        breadcrumbSchema([
          { name: "Home", path: "/en-gb" },
          { name: "FAQ", path: enPath },
        ]),
      ),
    ],
  }),
  component: Page,
});

function Page() {
  return (
    <>
      <section className="border-b border-border bg-primary text-primary-foreground">
        <div className="mx-auto max-w-3xl px-4 py-14 text-center">
          <h1 className="text-3xl font-bold text-balance text-white sm:text-4xl">
            Frequently asked questions about electricians in Amsterdam
          </h1>
          <p className="mt-4 text-lg text-white/85">
            Clear answers on rates, emergency call-outs, warranty and how we work — no small print.
          </p>
        </div>
      </section>

      <ServiceFaq faqs={faqsEn} title="All answers in one place" />

      <RatesTable />

      <TechnicianByline />

      <CtaBand
        title="Question not answered?"
        text="Call or WhatsApp us — you speak to an experienced electrician straight away."
        location="faq-hub"
      />
    </>
  );
}
