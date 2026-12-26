import { createFileRoute, Link } from "@tanstack/react-router";

import heroImg from "@/assets/voltfix-groepenkast-abb-modern.webp.asset.json";
import { PracticeCase } from "@/components/practice-case";
import { ServicePage } from "@/components/service-page";
import { Prose } from "@/components/prose";
import {
  absoluteUrl,
  altLinks,
  breadcrumbSchema,
  faqSchema,
  ldScript,
  serviceSchema,
  pageMeta,
} from "@/lib/seo";
import type { PriceRow } from "@/components/price-indicator";
import { eurEn, fromEn, prices, vatConsumerNoteEn } from "@/lib/pricing";
import { NeighborhoodLinks } from "@/components/neighborhood-links";
import { priceProcessFaqs } from "@/data/service-faqs";

// Engelse versie van /3-fase-aansluiting-amsterdam: houd beide gelijk.
const nlPath = "/3-fase-aansluiting-amsterdam";
const path = "/en-gb/three-phase-connection-amsterdam";
const link = "font-medium text-primary underline underline-offset-4";

const faqs = [
  {
    q: "What does a three-phase connection in Amsterdam cost?",
    a: `Making your fuse box suitable for three-phase starts ${fromEn(prices.groepenkast3Phase)} including materials, depending on the condition of your current fuse box. You also apply to grid operator Liander to upgrade the main connection, and you pay those costs directly to Liander. You always get a fixed price from us first. ${vatConsumerNoteEn}`,
  },
  {
    q: "What is the difference between single-phase and three-phase?",
    a: "With a single-phase connection, all power enters your home through one phase (usually 35 or 40 amps). With three-phase, it comes in through three phases of 25 amps each. Together they give much more power, which you may need for induction cooking, an EV charger or a heat pump.",
  },
  {
    q: "Who arranges the upgrade: the electrician or the grid operator?",
    a: "Both have their own part. The grid operator (Liander in Amsterdam) upgrades the main connection in your meter cupboard, for example from 1×35A to 3×25A, and fits a new meter if needed. We first make your fuse box suitable: it must have a 4-pole main switch for three-phase before Liander can upgrade. We also help you with the application and plan our work around it.",
  },
  {
    q: "Do I need three-phase for an induction hob?",
    a: "Usually not. A two-phase cooking circuit (2×16A) is enough for most induction hobs. But if you combine induction with an EV charger, heat pump or hot tub, a real three-phase connection is the lasting choice. We work out your total use for you.",
  },
  {
    q: "How long does the change to three-phase take?",
    a: "We set aside half a day to convert the fuse box. The power is off for two hours at most. Liander has its own schedule for the upgrade (often a few weeks). So start in time and send us a photo of your meter cupboard first. The fuse box must be suitable for three-phase before Liander can upgrade.",
  },
  {
    q: "Does my whole fuse box have to be replaced for three-phase?",
    a: "Not always. Liander asks for a 4-pole main switch that is suitable for three-phase. Sometimes it is enough to replace only the main switch. If the fuse box is old or only suitable for single-phase, a new one is often wiser. We can usually tell from a photo of your meter cupboard.",
  },
  ...priceProcessFaqs.en.drieFase,
];

const priceRows: PriceRow[] = [
  {
    title: "Fuse box check & advice",
    price: eurEn(prices.hourly),
    unit: "1 hour, incl. inspection & advice report",
    points: ["Capacity calculation", "Advice on single-phase or three-phase", "Fixed price for follow-up work"],
  },
  {
    title: "Convert fuse box to three-phase",
    price: fromEn(prices.groepenkast3Phase),
    unit: "incl. materials & fitting",
    points: ["Three-phase main switch", "RCDs per phase", "Completed to NEN 1010"],
    featured: true,
  },
  {
    title: "Add a cooking or charging circuit",
    price: fromEn(prices.laadpaalExtraGroupFrom),
    unit: "extra circuit in your existing fuse box",
    points: ["For induction or an EV charger", "Done together with the conversion", "Warranty on labour"],
  },
];

export const Route = createFileRoute("/en-gb/three-phase-connection-amsterdam")({
  head: () => ({
    meta: pageMeta({
      title: "Three-Phase Connection Amsterdam | VoltFix",
      description: `Three-phase power in Amsterdam: three-phase fuse box ${fromEn(prices.groepenkast3Phase)}, help with your Liander application, to NEN 1010. English-speaking.`,
      path,
      ogTitle: "Three-Phase Connection Amsterdam | VoltFix",
      ogDescription:
        "From single-phase to three-phase: fuse box conversion, fixed price and help with your application to Liander.",
      ogImage: absoluteUrl(heroImg.url),
      locale: "en",
    }),
    links: [{ rel: "canonical", href: absoluteUrl(path) }, ...altLinks(nlPath)],
    scripts: [
      ldScript(
        serviceSchema({
          name: "Three-phase connection Amsterdam",
          description:
            "Converting homes and businesses in Amsterdam to three-phase power, including the fuse box and planning with the grid operator.",
          path,
          locale: "en",
        }),
      ),
      ldScript(faqSchema(faqs, "en", path)),
      ldScript(
        breadcrumbSchema([
          { name: "Home", path: "/en-gb" },
          { name: "Three-phase connection Amsterdam", path },
        ]),
      ),
    ],
  }),
  component: Page,
});

function Page() {
  return (
    <ServicePage
      reviewCategory="groepenkast"
      path={path}
      eyebrow="Three-phase power"
      title="Three-phase connection in Amsterdam"
      intro="Do you want induction cooking, an EV charger or a heat pump, but is your connection single-phase? VoltFix converts your fuse box in Amsterdam to three-phase, with a fixed price first and help with your application to grid operator Liander."
      image={heroImg.url}
      imageAlt="Modern three-phase fuse box installed by VoltFix in Amsterdam"
      whatsappMessage="Hi VoltFix, I'd like to upgrade my connection in Amsterdam to three-phase power."
      faqs={faqs}
      priceRows={priceRows}
      priceTitle="Three-phase connection: price indication"
      priceIntro="Guide prices for converting to three-phase power in Amsterdam. Grid operator Liander upgrades the main connection; those costs are not in our prices."
    >
      <Prose>
        <p>
          More and more homes in Amsterdam need a <strong>three-phase connection</strong> (in Dutch also
          called <em>krachtstroom</em>). An induction hob, an{" "}
          <Link to="/en-gb/ev-charger-installation-amsterdam" className={link}>EV charger</Link>, a heat pump or
          air conditioning together need more power than a single-phase connection of 35 or 40 amps can supply.
          VoltFix converts your{" "}
          <Link to="/en-gb/groepenkast-amsterdam" className={link}>fuse box</Link> to three-phase, safely and to
          NEN 1010.
        </p>

        <h2>When do you need three-phase power?</h2>
        <ul>
          <li>
            <strong>Induction hob or cooker</strong> — a cooking circuit or{" "}
            <Link to="/en-gb/perilex-amsterdam" className={link}>Perilex connection</Link> works best on a
            connection with enough capacity.
          </li>
          <li>
            <strong>EV charger at home</strong> — fast charging at 11 kW or 22 kW needs three-phase.
          </li>
          <li>
            <strong>Heat pump or electric boiler</strong> — peak use needs extra capacity.
          </li>
          <li>
            <strong>Solar panels with a high output</strong> — feeding back over three phases prevents
            overloading one phase.
          </li>
          <li>
            <strong>Business use</strong> — ovens, machines or several workstations in a studio or restaurant.
          </li>
        </ul>

        <h2>Applying for three-phase: what Liander does and what the electrician does</h2>
        <p>
          A three-phase connection has two parts, each done by a different party. This often causes confusion, so
          here they are side by side.
        </p>
        <ul>
          <li>
            <strong>Liander (grid operator in Amsterdam)</strong> — everything up to and including the main
            connection and the meter: upgrading to, for example, 3×25A or 3×35A and fitting or swapping the meter.
            You apply for the upgrade with Liander, and Liander has its own schedule.
          </li>
          <li>
            <strong>VoltFix (electrician)</strong> — everything after the meter: converting your fuse box with a
            4-pole main switch for three-phase, RCDs per phase, a logical layout of circuits, and testing and
            completion to NEN 1010.
          </li>
        </ul>
        <p>
          <strong>The right order:</strong> first we decide which connection you need, for example 3×25A or 3×35A.
          Then we make your fuse box suitable. Liander asks for a 4-pole main switch for three-phase. Only then can
          Liander upgrade.
        </p>
        <p>
          Sometimes a new main switch is enough. Is your fuse box old or only suitable for single-phase? Then it is
          often wiser to replace the whole box. We can usually tell from a photo of your meter cupboard. The seal on
          the main connection stays closed; only the grid operator works on that.
        </p>

        <h2>Help with your application to Liander</h2>
        <p>
          Only Liander does the upgrade itself. We do not carry it out and cannot influence the schedule. We do know
          the process well, because we also do other work for the grid operator. We use that knowledge to help you
          apply through mijnaansluiting.nl, with the right details and photos. An application that is complete
          straight away often saves waiting time.
        </p>
        <p>
          <strong>How long does an upgrade take?</strong> That differs per street. Liander first calculates whether
          the grid can handle the heavier connection. Sometimes the cable in the street is suitable and it goes
          quickly. Sometimes the grid operator has to do more work and it takes longer. For one customer in
          Amsterdam-West it was arranged within two weeks. That is an example, not a guarantee.{" "}
          <Link to="/en-gb/recent-jobs" hash="laadpaal-3-fase" className={link}>See this job</Link>.
        </p>
        <p>
          We do not only replace your fuse box, we also think ahead with you. Might you want an EV charger, induction
          or a heat pump later? Then we leave space for it now.
        </p>
        <p>
          Read everything about the application, costs and waiting time in our guide{" "}
          <Link to="/en-gb/upgrade-power-connection-liander" className={link}>
            Upgrading to three-phase power with Liander
          </Link>
          .
        </p>

        <h2>What does a three-phase connection cost?</h2>
        <ul>
          <li>
            <strong>Fuse box check and advice</strong> — {eurEn(prices.hourly)}.
          </li>
          <li>
            <strong>Converting the fuse box to three-phase</strong> — {fromEn(prices.groepenkast3Phase)}, incl.
            materials and fitting.
          </li>
          <li>
            <strong>Extra circuit for a hob or EV charger</strong> — {fromEn(prices.laadpaalExtraGroupFrom)}.
          </li>
          <li>
            <strong>New cabling, moving the box or building work</strong> — on quote.
          </li>
          <li>
            <strong>Upgrading the main connection</strong> — charged by the grid operator. You pay this directly to
            Liander; it is not in our price.
          </li>
        </ul>
        <p>{vatConsumerNoteEn} You always get a fixed price first.</p>

        <h2>How the change to three-phase works</h2>
        <ul>
          <li>You send a photo of your meter cupboard and tell us what you want to connect.</li>
          <li>We advise which connection suits you and whether only the main switch or the whole fuse box needs replacing.</li>
          <li>You get a fixed price for our work.</li>
          <li>We make the fuse box suitable for three-phase, usually within half a day, and test everything to NEN 1010.</li>
          <li>We help you with the application to Liander, with the right details and photos.</li>
          <li>Liander upgrades the connection. How long that takes differs per street.</li>
        </ul>

        <PracticeCase id="groepenkast-3-fase" lang="en" />

        <h2>Common situations in Amsterdam</h2>
        <p>
          In older Amsterdam buildings, such as in De Pijp, Oud-West or the canal belt, we often still see
          single-phase connections with full or outdated fuse boxes. These are the homes where people combine
          induction with a dishwasher, a dryer and more and more often an EV charger. Three-phase is then not a
          luxury but a logical basis for the future. Want to know first what your installation can handle? Book a{" "}
          <strong>fuse box check</strong>: we assess the connection and advise whether you need three-phase, or
          whether an extra circuit is enough.
        </p>
        <p>
          Questions about your situation? Contact our{" "}
          <Link to="/en-gb/elektricien-amsterdam" className={link}>electrician in Amsterdam</Link> for no-obligation
          advice and a fixed price.
        </p>

        <NeighborhoodLinks
          title="Three-phase connection by area in Amsterdam"
          intro="Choose your area for local help with the change to three-phase power."
          includeEmergency={false}
          lang="en"
        />
      </Prose>
    </ServicePage>
  );
}
