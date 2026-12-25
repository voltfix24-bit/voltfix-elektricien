import { createFileRoute, Link } from "@tanstack/react-router";

import heroImg from "@/assets/voltfix-storing-scene.webp.asset.json";
import { PracticeCase } from "@/components/practice-case";
import { ServicePage } from "@/components/service-page";
import { Prose } from "@/components/prose";
import { EnAreaLinks } from "@/components/en-area-links";
import {
  absoluteUrl,
  altLinks,
  breadcrumbSchema,
  faqSchema,
  ldScript,
  ogImage,
  ratesSchema,
  serviceSchema,
  warrantySchema,
  pageMeta,
} from "@/lib/seo";
import { priceProcessFaqs } from "@/data/service-faqs";

const nlPath = "/stroomstoring-amsterdam";
const enPath = "/en-gb/stroomstoring-amsterdam";

const faqs = [
  {
    q: "What should I do during a power outage in Amsterdam?",
    a: (
      <>
        If you see smoke or sparks from the fuse box, or smell burning, keep your distance and do
        not touch the fuse box or main switch. In case of fire or immediate danger, move to a safe
        place and call{" "}
        <a href="tel:112" className="font-medium text-primary hover:underline">
          112
        </a>{" "}
        immediately. For urgent, unsafe damage to the meter or mains connection without fire or
        immediate danger to life, call Liander on{" "}
        <a href="tel:08009009" className="whitespace-nowrap font-medium text-primary hover:underline">
          0800 9009
        </a>
        . Only when there are no danger signs: check whether only your home or the whole street is
        without power, and look in the fuse box to see if an RCD or circuit has tripped. If you
        can't safely restore power,{" "}
        <Link
          to="/en-gb/spoed-elektricien-amsterdam"
          className="font-medium text-primary hover:underline"
        >
          call our emergency electrician directly
        </Link>{" "}
        or request a{" "}
        <Link
          to="/en-gb/contact"
          hash="offerte"
          className="font-medium text-primary hover:underline"
        >
          free quote
        </Link>{" "}
        via WhatsApp.
      </>
    ),
  },
  {
    q: "How do I know if the fault is mine or the grid operator's?",
    a: (
      <>
        If the whole street is without power, it's probably with grid operator Liander. If only
        your home is affected, the cause may be in your own installation or in Liander's individual
        connection or main fuse. Never open or break any seals — if you suspect a blown main fuse,
        call Liander on{" "}
        <a href="tel:08009009" className="whitespace-nowrap font-medium text-primary hover:underline">
          0800 9009
        </a>
        . In a safe situation, our{" "}
        <Link
          to="/en-gb/spoed-elektricien-amsterdam"
          className="font-medium text-primary hover:underline"
        >
          24/7 emergency service in Amsterdam
        </Link>{" "}
        can inspect your own installation.
      </>
    ),
  },
  {
    q: "How do I fix a short circuit?",
    a: (
      <>
        Switch off the tripped circuit, unplug every appliance on that circuit and switch it back on.
        If it trips again, there's a fault in the installation or in an appliance — call an{" "}
        <Link
          to="/en-gb/spoed-elektricien-amsterdam"
          className="font-medium text-primary hover:underline"
        >
          emergency electrician
        </Link>{" "}
        to trace it safely.
      </>
    ),
  },
  {
    q: "Why does my RCD keep tripping?",
    a: (
      <>
        An RCD that keeps switching off indicates a leakage current, often from a faulty appliance,
        moisture or damaged wiring. We trace the cause precisely and fix the problem. If it trips
        regularly, we also advise whether your{" "}
        <Link
          to="/en-gb/groepenkast-amsterdam"
          className="font-medium text-primary hover:underline"
        >
          fuse box needs replacing or upgrading
        </Link>
        .
      </>
    ),
  },
  {
    q: "Is a power outage dangerous?",
    a: (
      <>
        The outage itself is mostly just inconvenient, but causes such as overheated wiring, sparks
        or a burning smell are genuinely dangerous. If you see smoke or sparks from the fuse box,
        or smell burning, keep your distance and do not touch the fuse box or main switch. In case
        of fire or immediate danger, move to a safe place and call{" "}
        <a href="tel:112" className="font-medium text-primary hover:underline">
          112
        </a>{" "}
        immediately. For urgent, unsafe damage to the meter or mains connection without fire or
        immediate danger to life, call Liander on{" "}
        <a href="tel:08009009" className="whitespace-nowrap font-medium text-primary hover:underline">
          0800 9009
        </a>
        .
      </>
    ),
  },
  {
    q: "Can you come in the evening for a power outage?",
    a: (
      <>
        Yes, our{" "}
        <Link
          to="/en-gb/spoed-elektricien-amsterdam"
          className="font-medium text-primary hover:underline"
        >
          fault service is available 24/7
        </Link>
        . We come to you quickly in Amsterdam, including evenings, weekends and public holidays.
      </>
    ),
  },
  {
    q: "What does resolving a power outage cost?",
    a: (
      <>
        You pay a fixed all-in rate for the first hour, including VAT and call-out. After
        the first hour we charge per 15 minutes. For exact rates and a no-obligation price estimate,
        you can{" "}
        <Link
          to="/en-gb/contact"
          hash="offerte"
          className="font-medium text-primary hover:underline"
        >
          request a quote
        </Link>
        .
      </>
    ),
  },
  ...priceProcessFaqs.en.stroomstoring,
];

export const Route = createFileRoute("/en-gb/stroomstoring-amsterdam")({
  head: () => ({
    meta: pageMeta({
      title: "Power Outage Amsterdam | Fix Short Circuit | VoltFix",
      description:
        "Power outage in Amsterdam? VoltFix fixes short circuits, power loss and tripping circuits fast. 24/7 fault service.",
      path: enPath,
      ogTitle: "Power Outage Amsterdam | VoltFix",
      ogDescription: "Short circuits and power loss fixed fast. 24/7 fault service in Amsterdam.",
      locale: "en",
    }),
    links: [{ rel: "canonical", href: absoluteUrl(enPath) }, ...altLinks(nlPath)],
    scripts: [
      ldScript(
        serviceSchema({
          name: "Power outage Amsterdam",
          description:
            "Tracing and fixing power outages, short circuits and power loss in Amsterdam. 24/7 fault service.",
          path: enPath,
          locale: "en",
        }),
      ),
      ldScript(faqSchema(faqs, "en", enPath)),
      ldScript(ratesSchema(enPath, "en")),
      ldScript(warrantySchema(enPath, "en")),
      ldScript(
        breadcrumbSchema([
          { name: "Home", path: "/en-gb" },
          { name: "Power outage Amsterdam", path: enPath },
        ]),
      ),
    ],
  }),
  component: Page,
});

function Page() {
  return (
    <ServicePage reviewCategory="stroomstoring"
      path={enPath}
      eyebrow="Short circuit & power loss"
      title="Power outage Amsterdam"
      intro="Suddenly without power or a circuit that keeps tripping? VoltFix quickly traces the cause of your power outage in Amsterdam and fixes it safely. Available 24/7."
      image={heroImg.url}
      imageAlt="VoltFix electrician investigating a power outage in a fuse box in Amsterdam"
      whatsappMessage="Hi VoltFix, I have a power outage in Amsterdam, can you help?"
      faqs={faqs}
      beforeContent={
        <section
          aria-label="Emergency safety guidance for power outages"
          className="border-b border-destructive/30 bg-destructive/5"
        >
          <div className="mx-auto max-w-6xl px-4 py-6">
            <div className="rounded-xl border border-destructive/40 bg-background p-5 shadow-sm">
              <h2 className="text-lg font-bold text-destructive-ink">
                Check for danger first — before touching anything
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-foreground">
                Do you see <strong>smoke or sparks</strong> from the fuse box, or smell{" "}
                <strong>burning</strong>? Keep your distance and do not touch the fuse box or main
                switch.
              </p>
              <ul className="mt-3 space-y-2 text-sm leading-relaxed text-foreground">
                <li>
                  <strong>Fire or immediate danger:</strong> move to a safe place and call{" "}
                  <a
                    href="tel:112"
                    className="whitespace-nowrap font-semibold text-destructive-ink underline underline-offset-4"
                  >
                    112
                  </a>{" "}
                  immediately.
                </li>
                <li>
                  <strong>
                    Urgent, unsafe damage to the meter or mains connection, without fire or
                    immediate danger to life:
                  </strong>{" "}
                  call grid operator Liander on{" "}
                  <a
                    href="tel:08009009"
                    className="font-semibold text-primary underline underline-offset-4"
                  >
                    0800 9009
                  </a>
                  .
                </li>
              </ul>
              <p className="mt-3 text-xs text-muted-foreground">
                Only carry out the normal checks below if there are no danger signs, and never touch
                exposed or damaged wiring.
              </p>
            </div>
          </div>
        </section>
      }
    >
      <Prose>
        <p>
          A power outage is more than an inconvenience — it brings your whole home to a standstill.
          The cause can range from a simple tripped circuit to a fault deeper in your installation.{" "}
          <strong>VoltFix traces and fixes power outages across Amsterdam</strong>, quickly and
          safely, with a 24/7 fault service.
        </p>

        <h2>Is the fault yours or the grid operator's?</h2>
        <p>
          The first step is to find out where the problem lies. If the whole street is dark, it's
          likely a network fault with grid operator Liander, which you can report on{" "}
          <a href="tel:08009009" className="whitespace-nowrap font-medium text-primary underline underline-offset-4">
            0800 9009
          </a>
          . If only your home is affected, the cause may be in your own installation or in
          Liander's individual connection or main fuse. Never open or break any seals — if you
          suspect a blown main fuse, call Liander on{" "}
          <a href="tel:08009009" className="whitespace-nowrap font-medium text-primary underline underline-offset-4">
            0800 9009
          </a>
          . Only when there are no danger signs should you check your fuse box to see whether an RCD
          or a circuit has tripped; in a safe situation, VoltFix can inspect your own installation.
        </p>

        <h2>Common causes we resolve</h2>
        <ul>
          <li>A faulty RCD or a leakage current from an appliance</li>
          <li>An overloaded circuit from too many appliances</li>
          <li>Moisture problems in older buildings</li>
          <li>A damaged socket, switch or cable</li>
          <li>Outdated wiring in monumental canal houses</li>
        </ul>

        <h2>What you can do yourself</h2>
        <p>
          Only carry out normal self-checks if there are <strong>no danger signs</strong> (no smoke,
          sparks, burning smell or heat). Check whether only your home or the whole street is
          affected, unplug appliances that may be causing the fault, and never touch exposed or
          damaged wires. Do you see smoke or sparks from the fuse box, or smell burning? Keep your
          distance and do not touch the fuse box or main switch. In case of fire or immediate
          danger, move to a safe place and call{" "}
          <a href="tel:112" className="font-medium text-primary underline underline-offset-4">
            112
          </a>{" "}
          immediately. For urgent, unsafe damage to the meter or mains connection without fire or
          immediate danger to life, call Liander on{" "}
          <a href="tel:08009009" className="whitespace-nowrap font-medium text-primary underline underline-offset-4">
            0800 9009
          </a>
          .
        </p>

        <h2>From our work: no power in the kitchen</h2>
        <p>
          In October 2026 a customer had no power in the kitchen. We tested the installation and
          checked several sockets and light points. The supply to the kitchen turned out to run
          through the living room. After taking down a lamp there, we found the cause: a burnt wire
          at a connection. We repaired the damaged wiring, and everything in the kitchen worked again.
        </p>

        <PracticeCase id="knipperend-licht" lang="en" />

        <h2>Boiler fault caused by poor earthing</h2>
        <p>
          Does your boiler keep locking out, even after a service? In older homes the earthing may be
          the cause.{" "}
          <Link to="/en-gb/earthing-amsterdam" className="font-medium text-primary underline underline-offset-4">
            Read how we measure and repair earthing
          </Link>
          .
        </p>

        <h2>Fast, transparent and safe</h2>
        <p>
          When you call, you get a professional on the line straight away who thinks along with you.
          We come to you quickly, measure the installation, trace the cause and agree a price up
          front. Many outages are resolved on the first visit, keeping costs down. Call directly or
          send a WhatsApp with a short description and your address in Amsterdam.
        </p>

      <EnAreaLinks />
      </Prose>
    </ServicePage>
  );
}
