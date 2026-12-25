import { createFileRoute, Link } from "@tanstack/react-router";

import monteurImg from "@/assets/voltfix-monteur.webp.asset.json";
import { PracticeCase } from "@/components/practice-case";
import { emergencyCheckFaqs } from "@/components/emergency-flowchart";
import { AdsTrustList } from "@/components/ads-hero-block";
import { EmergencyLandingPage } from "@/components/emergency-landing-page";
import { EnAreaLinks } from "@/components/en-area-links";
import { Prose } from "@/components/prose";
import { business } from "@/lib/business";
import { eurEn, prices } from "@/lib/pricing";
import {
  absoluteUrl,
  altLinks,
  breadcrumbSchema,
  faqSchema,
  ldScript,
  pageMeta,
  ratesSchema,
  serviceSchema,
  warrantySchema,
} from "@/lib/seo";

const nlPath = "/spoed-elektricien-amsterdam";
const enPath = "/en-gb/spoed-elektricien-amsterdam";

const faqs = [
  {
    q: "How fast can an emergency electrician reach me in Amsterdam?",
    a: "In an emergency we are on site within 1 hour in and around Amsterdam, 24 hours a day, 7 days a week. Call us and you speak directly to the electrician.",
  },
  {
    q: "Can I call an emergency electrician at night or at weekends?",
    a: `Yes. You can reach us by phone 24 hours a day, 7 days a week, including nights, weekends and public holidays. Call ${business.phoneDisplay} and speak directly to an electrician, not a call centre. We are on site within 1 hour.`,
  },
  {
    q: "What should I do with a short circuit or tripped circuit?",
    a: "Do you see smoke or sparks from the fuse box, or smell burning? Keep your distance and do not touch the fuse box or main switch. In case of fire or immediate danger: move to a safe place and call 112 immediately. Is there urgent, unsafe damage to the meter or mains connection, but no fire or immediate danger to life? Call Liander on 0800 9009. If the situation is safe, do not touch exposed wires, unplug suspect appliances and call VoltFix so we can trace the fault.",
  },
  {
    q: "What does an emergency electrician in Amsterdam cost?",
    a: `On weekdays during the day, the first hour costs ${eurEn(prices.emergencyFirstHour)} incl. VAT. In the evening, at night, at weekends and on public holidays it is ${eurEn(prices.offHoursFirstHour)} incl. VAT. Included: call-out, diagnosis and the first hour of work. After the first hour we charge per 15 minutes. Extra time or materials only after we have discussed it and you agree.`,
  },
  {
    q: "Will I face extra costs if the fault takes longer?",
    a: "The rate for the first hour is fixed. If the job runs over or extra materials are needed, the electrician stops and tells you the extra cost first. We only continue with your approval. We cannot give a total price in advance for a fault we have not yet diagnosed.",
  },
  {
    q: "How can I pay?",
    a: "You can pay by card after the job or receive an invoice. You always receive an itemised invoice showing VAT.",
  },
  {
    q: "My whole street has no power. Can you help?",
    a: "If the whole street is without power, it is handled by grid operator Liander. Check liander.nl/storingen or call 0800 9009 first. Even if only your property has lost power, the fault can lie in Liander's individual connection or main fuse: leave the seal intact and call Liander (0800 9009). In a safe situation, VoltFix can inspect your own installation.",
  },
  {
    q: "Do you provide a warranty on emergency repairs?",
    a: "Yes. You receive a 12-month warranty on our work and a two-year manufacturer warranty on installed materials, including evening and weekend emergency repairs.",
  },
];

export const Route = createFileRoute("/en-gb/spoed-elektricien-amsterdam")({
  head: () => ({
    meta: pageMeta({
      title: "Emergency Electrician Amsterdam | Call Now | VoltFix",
      description: `Power outage, short circuit or tripping RCD in Amsterdam? Call ${business.phoneDisplay}, available 24/7 and on site within 1 hour. First hour ${eurEn(prices.emergencyFirstHour)} or ${eurEn(prices.offHoursFirstHour)} incl. VAT.`,
      path: enPath,
      ogTitle: "Emergency Electrician Amsterdam | VoltFix",
      ogDescription: "Available 24/7 for power outages, short circuits and tripping RCDs. On site within 1 hour in and around Amsterdam.",
      locale: "en",
    }),
    links: [{ rel: "canonical", href: absoluteUrl(enPath) }, { rel: "preload", as: "image", href: monteurImg.url, fetchPriority: "high" }, ...altLinks(nlPath)],
    scripts: [
      ldScript(serviceSchema({ name: "Emergency electrician Amsterdam", description: "Emergency service for faults, short circuits, power outages and fuse box problems in Amsterdam, available by phone 24/7.", path: enPath, locale: "en" })),
      // Exact de zichtbare vragen in paginavolgorde: eerst de spoed-check,
      // daarna de FAQ. Geen automatisch toegevoegde extra vraag.
      ldScript(faqSchema([...emergencyCheckFaqs("en"), ...faqs], "en", enPath)),
      ldScript(ratesSchema(enPath, "en")),
      ldScript(warrantySchema(enPath, "en")),
      ldScript(breadcrumbSchema([{ name: "Home", path: "/en-gb" }, { name: "Emergency electrician Amsterdam", path: enPath }])),
    ],
  }),
  component: Page,
});

function Page() {
  return (
    <EmergencyLandingPage path={enPath} image={monteurImg.url} imageAlt="VoltFix emergency electrician in Amsterdam with multimeter test leads, ready for a call-out" faqs={faqs}
      title="Emergency electrician in Amsterdam"
      subtitle="Power outage, short circuit or an RCD that keeps tripping? Call now: you speak to the electrician and we are on site within 1 hour."
      arrivalByPhone
      heroTrust={<AdsTrustList locale="en" />}
      showWhatsapp
    >
      <Prose>
        <p>
          An electrical fault always strikes at the worst moment. Without power, your home or business stops. VoltFix is your local emergency electrician in Amsterdam: you speak directly to an electrician, receive a clear assessment and we are on site within 1 hour.
        </p>

        <h2>When should you call an emergency electrician?</h2>
        <p>Call now when an electrical fault cannot safely wait until tomorrow:</p>
        <ul>
          <li><strong>A short circuit</strong> where the power keeps cutting out or a circuit will not stay on.</li>
          <li><strong>A complete power outage</strong> in your property while neighbours still have power — even then, the fault can be in your own installation or in Liander's individual connection or main fuse. If you suspect a blown main fuse, call Liander (<a href="tel:08009009" className="whitespace-nowrap font-medium text-primary underline underline-offset-4">0800 9009</a>) and leave the seal intact. In a safe situation, VoltFix can inspect your own installation.</li>
          <li><strong>An RCD</strong> that trips again immediately after being reset.</li>
          <li><strong>Smoke, sparks or a burning smell from the fuse box</strong> — keep your distance and do not touch the fuse box or main switch. In case of fire or immediate danger: move to a safe place and call <a href="tel:112" className="font-medium text-primary underline underline-offset-4">112</a> immediately. For urgent, unsafe damage to the meter or mains connection without fire or immediate danger to life, call Liander on <a href="tel:08009009" className="whitespace-nowrap font-medium text-primary underline underline-offset-4">0800 9009</a>.</li>
          <li><strong>Damaged cables or sockets</strong> after water damage or building work.</li>
        </ul>
        <p>Not sure whether it is urgent? Call us. We assess the risk by phone and explain what you can safely do until the electrician arrives.</p>

        <h2>Common faults in Amsterdam homes</h2>
        <p>
          In older properties, we regularly find ageing wiring, damp-related faults and overloaded circuits. In newer homes, the cause is more often a faulty appliance or an RCD that keeps tripping. We trace the cause, repair what can be made safe immediately and explain when follow-up work is sensible. Does your boiler keep locking out? <Link to="/en-gb/earthing-amsterdam" className="font-medium text-primary underline underline-offset-4">Poor earthing</Link> may be the cause.
        </p>

        <h2>What can you safely check yourself?</h2>
        <p>
          Do you see smoke or sparks from the fuse box, or smell burning? Keep your distance and do not touch the fuse box or main switch. In case of fire or immediate danger: move to a safe place and call <a href="tel:112" className="font-medium text-primary underline underline-offset-4">112</a> immediately. Is there urgent, unsafe damage to the meter or mains connection, but no fire or immediate danger to life? Call Liander on <a href="tel:08009009" className="whitespace-nowrap font-medium text-primary underline underline-offset-4">0800 9009</a>. During a power outage, check whether neighbours also lost power: for a street-wide outage, check Liander, and even when neighbours have power the fault can be in your own installation or in Liander's individual connection or main fuse. If you suspect a blown main fuse, call Liander (<a href="tel:08009009" className="whitespace-nowrap font-medium text-primary underline underline-offset-4">0800 9009</a>) and leave the seal intact. In a safe situation, unplug suspect appliances, never touch exposed or damaged wires, and let VoltFix inspect your own installation.
        </p>

        <PracticeCase id="kapperszaak" lang="en" />

        <h2>A lasting solution after the emergency</h2>
        <p>
          If the immediate fault is safe but the installation is outdated, we can discuss a lasting solution without pressure. This may include <Link to="/en-gb/groepenkast-amsterdam" className="font-medium text-primary underline underline-offset-4">replacing the fuse box</Link> or installing a safe <Link to="/en-gb/perilex-amsterdam" className="font-medium text-primary underline underline-offset-4">Perilex connection</Link>. Follow-up work only starts after a clear price agreement.
        </p>

        <EnAreaLinks currentPath={enPath} />
      </Prose>
    </EmergencyLandingPage>
  );
}