import { createFileRoute, Link } from "@tanstack/react-router";

import heroImg from "@/assets/voltfix-storing-scene.webp.asset.json";
import { EnAreaLinks } from "@/components/en-area-links";
import { earthingPhoto } from "@/data/cases";
import type { PriceRow } from "@/components/price-indicator";
import { Prose } from "@/components/prose";
import { ServicePage } from "@/components/service-page";
import { eurEn, fromEn, prices } from "@/lib/pricing";
import {
  absoluteUrl,
  altLinks,
  breadcrumbSchema,
  faqSchema,
  ldScript,
  pageMeta,
  serviceSchema,
} from "@/lib/seo";

const nlPath = "/aarding-amsterdam";
const enPath = "/en-gb/earthing-amsterdam";
const link = "font-medium text-primary underline underline-offset-4";

const faqs = [
  {
    q: "Can poor earthing cause a boiler fault?",
    a: "Yes. A gas boiler uses a tiny measuring current to check that the flame is burning. That only works well with proper earthing. If the earthing is poor or interrupted, the boiler may not recognise the flame and locks out for safety.",
  },
  {
    q: "Which Intergas error codes can be related to earthing?",
    a: "Often code 4 or 5, or F004 or F005 on newer models. These codes mean that the flame is missing, poorly detected or lost. Poor earthing is one possible cause. Gas pressure, ignition or a blocked condensate drain can also be the reason.",
  },
  {
    q: "Should I call a heating engineer or an electrician?",
    a: "Has the boiler already been checked and does the fault keep coming back? Have an electrician measure the earthing. Only a certified heating engineer may work on the boiler itself. If both need attention, we coordinate with a heating engineer.",
  },
  {
    q: "Can a water pipe still be used as earthing?",
    a: "No, this has not been allowed for decades. Many metal water pipes have been replaced with plastic, which does not conduct electricity. The earthing can disappear without you noticing.",
  },
  {
    q: "What does it cost to repair the earthing?",
    a: `Measuring and repairing costs ${eurEn(prices.hourly)} per hour incl. VAT during office hours, with no call-out fee in and around Amsterdam. In an emergency, the first hour costs ${eurEn(prices.emergencyFirstHour)} during office hours and ${eurEn(prices.offHoursFirstHour)} outside them. For a new earth electrode or new wiring you get a fixed price first.`,
  },
];

const priceRows: PriceRow[] = [
  {
    title: "Measure and repair earthing",
    price: eurEn(prices.hourly),
    unit: "per hour incl. VAT, office hours",
    points: ["No call-out fee", "Measured before and after", "To NEN 1010"],
  },
  {
    title: "Emergency: boiler or power down",
    price: fromEn(prices.emergencyFirstHour),
    unit: "first hour incl. VAT and call-out",
    points: ["Available 24/7", "On site within 1 hour in emergencies", `${eurEn(prices.offHoursFirstHour)} outside office hours`],
    featured: true,
  },
  {
    title: "New earth electrode or wiring",
    price: "Fixed price",
    unit: "after checking your situation",
    points: ["Price up front", "Tested on completion", "12-month warranty on our work"],
  },
];

export const Route = createFileRoute("/en-gb/earthing-amsterdam")({
  head: () => ({
    meta: pageMeta({
      title: "Earthing Repair Amsterdam | Boiler Fault? | VoltFix",
      description:
        "Poor earthing or a boiler that keeps locking out? VoltFix measures and repairs earthing in and around Amsterdam. English-speaking, 24/7.",
      path: enPath,
      ogTitle: "Earthing repair in Amsterdam | VoltFix",
      locale: "en",
      ogImage: absoluteUrl(heroImg.url),
    }),
    links: [{ rel: "canonical", href: absoluteUrl(enPath) }, ...altLinks(nlPath)],
    scripts: [
      ldScript(
        serviceSchema({
          name: "Earthing repair and installation in Amsterdam",
          description:
            "Measuring, repairing and installing earthing in homes and businesses in Amsterdam, including boilers that lock out because of poor earthing.",
          path: enPath,
          locale: "en",
        }),
      ),
      ldScript(faqSchema(faqs, "en", enPath)),
      ldScript(
        breadcrumbSchema([
          { name: "Home", path: "/en-gb" },
          { name: "Earthing Amsterdam", path: enPath },
        ]),
      ),
    ],
  }),
  component: Page,
});

function Page() {
  return (
    <ServicePage
      reviewCategory="stroomstoring"
      path={enPath}
      eyebrow="Earthing & boiler faults"
      title="Earthing repair in Amsterdam"
      intro="Does your boiler keep locking out, or does your older home lack proper earthing? We measure where it goes wrong and repair it safely."
      image={heroImg.url}
      imageAlt="VoltFix electrician inspecting the fuse box of a home in Amsterdam"
      whatsappMessage="Hi VoltFix, I would like to have the earthing in my home checked."
      faqs={faqs}
      priceRows={priceRows}
      priceTitle="What does earthing repair cost?"
      priceIntro="Prices incl. VAT. You always hear the cost before we continue."
    >
      <Prose>
        <p>
          <strong>Poor earthing can make a central heating boiler lock out.</strong> We see this
          regularly in Amsterdam, especially with Intergas boilers in older homes. The boiler gets
          checked, but the fault returns because the cause is in the electrical installation.
        </p>

        <h2>Why does poor earthing cause a boiler fault?</h2>
        <p>
          A gas boiler constantly checks that the flame is burning. It does this with a tiny
          measuring current through the flame, which returns through the earth connection. If the
          earthing is interrupted or poor, that reading is wrong. The boiler thinks there is no
          proper flame and switches off for safety.
        </p>
        <p>
          On an Intergas boiler you often see <strong>error code 4 or 5</strong>, or{" "}
          <strong>F004 or F005</strong> on newer models. These codes can also have another cause,
          such as low gas pressure, a worn ignition pin or a blocked condensate drain. That is why we
          measure first before replacing anything.
        </p>

        <h2>Why is this so common in Amsterdam?</h2>
        <p>
          Metal water and gas pipes were often used as earthing in the past. Many of them have since
          been replaced with plastic, which does not conduct electricity. The earth wire may still be
          clamped to a piece of old pipe, but no longer connects to the ground. Earthing through the
          water pipe has not been allowed for decades.
        </p>
        <p>
          This can also happen after work in the street, at the neighbours or elsewhere in the
          building. You often notice nothing, until the boiler fails or an appliance breaks down.
        </p>

        <h2>Signs of an earthing problem</h2>
        <ul>
          <li>The boiler keeps locking out, even after a service.</li>
          <li>The water or gas pipe was recently replaced.</li>
          <li>An earth wire in the meter cupboard runs to an old water pipe.</li>
          <li>You feel tingling when touching a metal appliance.</li>
          <li>Your home still has sockets without an earth contact.</li>
        </ul>
        <p>
          Do you feel tingling? Do not touch the appliance again and call us right away. Good
          earthing prevents metal parts from staying live.
        </p>

        <h2>What you can safely do yourself</h2>
        <p>
          Write down the error code and follow your boiler's manual. Do not keep resetting it, and do
          not open the boiler or fuse box yourself. Do you smell gas? Close the gas tap if it is safe
          to do so, do not use switches or open flames, go outside and call the national gas and
          electricity fault line from there on{" "}
          <a href="tel:08009009" className={`whitespace-nowrap ${link}`}>
            0800 9009
          </a>
          . In case of fire or immediate danger, call{" "}
          <a href="tel:112" className={link}>
            112
          </a>
          .
        </p>

        <h2>How we solve it</h2>
        <ul>
          <li>We measure the earthing at the boiler, in the fuse box and at other points.</li>
          <li>We find where the connection was lost.</li>
          <li>
            We repair the earth wire or install a new earthing provision. What is possible depends on
            the building and its connection.
          </li>
          <li>We measure everything again and explain what we did.</li>
        </ul>
        <p>
          A certified heating engineer works on the boiler itself. If something in the boiler is
          broken too, we bring in{" "}
          <a href="https://garratbv.nl/" target="_blank" rel="noopener" className={link}>
            GarratBV Installatietechniek
          </a>
          , an Amsterdam installation company with in-depth knowledge of boilers. That way, a
          specialist works on each part of the problem.
        </p>

        <h2>From our work: a week without heating</h2>
        <p>
          A customer in Amsterdam-Zuid had been without heating and hot water for a week. Two other
          companies could not solve it. We found an earthing problem, drove in new earthing and
          measured it. The boiler's circuit board had
          already failed by then; GarratBV replaced it. After that the heating worked again.
        </p>
        <figure>
          <img
            src={earthingPhoto.src}
            srcSet={earthingPhoto.srcSet}
            sizes="(min-width: 768px) 720px, 100vw"
            alt={earthingPhoto.altEn}
            width={1200}
            height={900}
            loading="lazy"
            decoding="async"
            className="w-full rounded-xl border border-border"
          />
          <figcaption className="mt-2 text-sm">Driving in and measuring new earthing on this job in Amsterdam-Zuid.</figcaption>
        </figure>
        <blockquote className="border-l-4 border-primary pl-4 text-foreground">
          <p>
            “After a week without heating or hot water (and two other companies unable to resolve the
            issue), they fixed the problem incredibly quickly and at an excellent price.”
          </p>
          <footer className="mt-2 text-sm text-muted-foreground">
            Alrie V., Google review, December 2026
          </footer>
        </blockquote>
        <p>
          <Link to="/en-gb/recent-jobs" className={link}>
            See more of our jobs
          </Link>
          .
        </p>

        <h2>Is your fuse box outdated too?</h2>
        <p>
          Poor earthing and an old fuse box often go together. An RCD protects you better when the
          earthing is right as well. Read more about{" "}
          <Link to="/en-gb/groepenkast-amsterdam" className={link}>
            replacing your fuse box
          </Link>{" "}
          or about{" "}
          <Link to="/en-gb/stroomstoring-amsterdam" className={link}>
            power outages
          </Link>
          .
        </p>

        <EnAreaLinks currentPath={enPath} />
      </Prose>
    </ServicePage>
  );
}
