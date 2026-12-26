import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, BadgeCheck, Phone, Plug, ShieldCheck, Zap } from "lucide-react";

import { CtaBand } from "@/components/cta-band";
import { Prose } from "@/components/prose";
import { RelatedServices } from "@/components/related-services";
import { ServiceFaq } from "@/components/service-faq";
import { ServiceQuickLinks } from "@/components/service-quick-links";
import { TrustStrip } from "@/components/trust-strip";
import { useTrackConversion } from "@/lib/analytics";
import { business, telHref } from "@/lib/business";
import { perilexConnectionTerms, perilexConsumerAmount } from "@/lib/perilex-content";
import {
  absoluteUrl,
  altLinks,
  breadcrumbSchema,
  faqSchema,
  ldScript,
  pageMeta,
} from "@/lib/seo";
import { GuideLinks } from "@/components/guide-links";

// Engelse versie van /perilex-stekker: houd beide gelijk.
const nlPath = "/perilex-stekker";
const path = "/en-gb/perilex-plug";

const standard = perilexConsumerAmount("existing_connection_standard", "en");
const priority = perilexConsumerAmount("existing_connection_priority_24h", "en");
const survey = perilexConsumerAmount("site_survey", "en");

const faqs = [
  {
    q: "What exactly is a Perilex plug?",
    a: "A Perilex plug is a five-pin plug that is widely used in the Netherlands for hobs, cookers and some ovens. The shape of the plug does not tell you how the connection point is wired. The manufacturer's diagram and a check of the existing installation decide that.",
  },
  {
    q: "What is the difference between Perilex and three-phase power?",
    a: "Perilex is the shape of a five-pin plug and socket that is often used for cooking appliances. Three-phase power (krachtstroom) means an electrical connection with several phases. A Perilex socket therefore does not prove that 400 V or three phases are present.",
  },
  {
    q: "When do I need a Perilex plug?",
    a: "That follows from the manufacturer's connection diagram and the circuit and wiring that are actually there. The wattage on the rating plate or the shape of the socket alone is not enough to decide on the right connection.",
  },
  {
    q: "Should I measure or connect the plug myself?",
    a: "No. Do not measure anything live, do not remove covers and do not work out the wiring from the position of the pins. Have an electrician compare the manufacturer's diagram with the circuit, wiring and socket that are actually there.",
  },
  {
    q: "What does connecting a Perilex plug cost?",
    a: `The fixed connection rate is ${standard} with an existing, suitable socket and a working, suitable circuit. Travel costs are included. The Perilex plug and connection cable are not included. ${priority} is the total rate for exactly the same job with priority within 24 hours, only after we confirm availability. New installation work or changes are assessed and quoted.`,
  },
  {
    q: "How do I know if my Perilex connection suits my appliance?",
    a: "An electrician checks the wiring, the protection in the fuse box and the manufacturer's connection diagram. You can send a photo or model number with your first request if you like. It is optional, and we can also check it later or on site.",
  },
  {
    q: "Does every induction hob work with Perilex?",
    a: "Almost all induction hobs can be connected with Perilex, but the connection diagram differs per model. Some hobs are wired directly to a cooking circuit instead of using a plug. Always follow the manufacturer's diagram.",
  },
  {
    q: "How long does it take to fit a Perilex socket?",
    a: "That depends on the manufacturer's diagram and the existing connection. For new cabling, a new circuit, a socket, a change to the fuse box or building work, we first assess the situation and then send a quote.",
  },
];

export const Route = createFileRoute("/en-gb/perilex-plug")({
  head: () => ({
    meta: pageMeta({
      title: "Perilex Plug: What It Is and Connection Cost | VoltFix",
      description:
        `What is a Perilex plug, how do two-phase and three-phase differ and what does connecting one cost? ${standard} with a suitable connection in Amsterdam.`,
      path,
      ogTitle: "Perilex plug: explained and safely connected",
      ogDescription:
        "What is a Perilex plug, when do you need one and how do you have a hob, oven or cooker connected safely?",
      ogType: "article",
      locale: "en",
    }),
    links: [{ rel: "canonical", href: absoluteUrl(path) }, ...altLinks(nlPath)],
    scripts: [
      // Uitlegpagina: alleen de zichtbare vragen, geen spoedbelofte.
      ldScript(faqSchema(faqs, "en", path)),
      ldScript(
        breadcrumbSchema([
          { name: "Home", path: "/en-gb" },
          { name: "Perilex connection Amsterdam", path: "/en-gb/perilex-amsterdam" },
          { name: "Perilex plug", path },
        ]),
      ),
    ],
  }),
  component: Page,
});

const powerRows = [
  { device: "Induction hob", check: "Model and manufacturer's diagram", advice: "Compare the diagram with the existing circuit and wiring" },
  { device: "Oven", check: "Rating plate and type of plug", advice: "Check whether it needs its own circuit or a cooking connection" },
  { device: "Electric cooker", check: "Manufacturer's diagram and total power", advice: "Have the circuit, cable and connection point assessed together" },
  { device: "New kitchen", check: "Installation drawing", advice: "Agree positions, circuits and connection points before fitting" },
];

function Page() {
  const track = useTrackConversion();

  return (
    <>
      <section className="relative overflow-hidden bg-surface text-foreground">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-24 right-[-6rem] h-72 w-72 rounded-full bg-butter/70 blur-2xl"
        />
        <div className="relative mx-auto max-w-4xl px-4 py-10">
          <span className="inline-flex w-fit items-center gap-2 rounded-full bg-butter/80 px-3 py-1 t-meta font-bold text-butter-foreground ring-1 ring-butter">
            <Plug className="h-3.5 w-3.5" aria-hidden /> Guide · Perilex
          </span>
          <h1 className="mt-4 text-4xl font-black leading-[1.05] text-balance sm:text-5xl">
            Perilex plug
            <span className="block text-primary">explained, connection and cost</span>
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-foreground/80 sm:text-lg">
            A Perilex plug is a five-pin plug for an induction hob, oven or cooker. Having one
            connected costs {standard} with a suitable socket and a working circuit. Below you can
            read what the plug does and does not tell you about your connection.
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <a
              href={telHref}
              className="gtm-cta-call inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-destructive px-5 text-sm font-bold text-destructive-foreground shadow-md transition hover:brightness-90"
              data-gtm="cta-call"
              data-gtm-location="perilex-plug-hero"
              onClick={() => track("call", "perilex-plug-hero")}
            >
              <Phone className="h-4 w-4" /> {business.phoneDisplay}
            </a>
            <Link
              to="/en-gb/perilex-amsterdam"
              hash="perilex-aanvraag"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-border bg-background px-5 text-sm font-bold transition hover:border-primary"
            >
              Start Perilex request <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      <ServiceQuickLinks currentPath={path} />
      <TrustStrip lang="en" />

      <section className="mx-auto max-w-3xl px-4 py-12">
        <Prose>
          <h2>What is a Perilex plug?</h2>
          <p>
            A Perilex plug has five pins and is mainly used for cooking appliances. Which wires and
            phases are actually connected differs per installation. So the shape of the plug or socket
            is not a connection diagram.
          </p>
          <p>
            The manufacturer's diagram, the existing wiring and the protection in the{" "}
            <Link to="/en-gb/groepenkast-amsterdam" className="font-semibold text-primary underline">
              fuse box
            </Link>{" "}
            must be checked together before the appliance is connected.
          </p>

          <h2>Perilex, cooking circuit and three-phase: what is the difference?</h2>
          <ul>
            <li>
              <strong>Cooking circuit</strong> — a separate, protected circuit for cooking appliances.
              The exact wiring differs per installation.
            </li>
            <li>
              <strong>Three-phase</strong> — three phases in the grid connection. Whether an appliance
              needs them follows from the manufacturer's diagram and the installation.
            </li>
          </ul>
          <p>
            Have an electrician check which version you have. Do not measure anything live and do not
            remove covers.
          </p>

          <h2>Perilex on two or three phases: what is the difference?</h2>
          <p>
            With a two-phase connection the appliance divides its power over two phases, with a
            three-phase connection over three. The Perilex plug looks the same in both cases. So you
            cannot tell from the plug or socket which connection you have.
          </p>
          <p>
            Which version suits you depends on the manufacturer's diagram and the circuit in your fuse
            box. Do you need three-phase but not have it yet? Read more about{" "}
            <Link to="/en-gb/three-phase-connection-amsterdam" className="font-semibold text-primary underline">
              a three-phase connection in Amsterdam
            </Link>
            .
          </p>

          <h2>Which appliance needs which connection?</h2>
        </Prose>

        {/* Op de telefoon staat elke rij als kaart onder elkaar. `display: block` haalt de
            tabelrollen weg, daarom staan die er expliciet bij; de zichtbare kolomnaam in de
            kaart is verborgen voor schermlezers, die de kolomkop al noemen. */}
        <div className="mt-6 overflow-hidden rounded-2xl border border-border">
          <table role="table" className="block w-full text-left text-sm sm:table">
            <caption className="sr-only">
              What to check per appliance and the safe next step
            </caption>
            <thead
              role="rowgroup"
              className="sr-only bg-muted/50 t-meta uppercase tracking-wide text-muted-foreground sm:not-sr-only sm:table-header-group"
            >
              <tr role="row">
                <th role="columnheader" scope="col" className="sm:px-4 sm:py-3">Appliance</th>
                <th role="columnheader" scope="col" className="sm:px-4 sm:py-3">What you need to know</th>
                <th role="columnheader" scope="col" className="sm:px-4 sm:py-3">Safe next step</th>
              </tr>
            </thead>
            <tbody role="rowgroup" className="block sm:table-row-group">
              {powerRows.map((r) => (
                <tr
                  key={r.device}
                  role="row"
                  className="block space-y-3 border-t border-border p-4 first:border-t-0 sm:table-row sm:first:border-t"
                >
                  <th
                    role="rowheader"
                    scope="row"
                    className="block text-base font-semibold text-foreground sm:table-cell sm:px-4 sm:py-3 sm:text-sm"
                  >
                    {r.device}
                  </th>
                  <td role="cell" className="block text-muted-foreground sm:table-cell sm:px-4 sm:py-3">
                    <span aria-hidden className="block font-semibold text-foreground sm:hidden">
                      What you need to know
                    </span>
                    {r.check}
                  </td>
                  <td role="cell" className="block text-muted-foreground sm:table-cell sm:px-4 sm:py-3">
                    <span aria-hidden className="block font-semibold text-foreground sm:hidden">
                      Safe next step
                    </span>
                    {r.advice}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 t-meta text-muted-foreground">
          Always go by the manufacturer's diagram and a check of the existing installation.
        </p>
      </section>

      <CtaBand
        compact
        title="Not sure which connection you need?"
         text="A photo or model number helps, but you do not need one for your first request."
        message="Hi VoltFix, I have a question about a Perilex plug / connection."
        location="perilex-plug-mid"
      />

       <section className="mx-auto max-w-3xl px-4 py-12">
         <h2 className="text-2xl font-bold sm:text-3xl">How to have your connection assessed</h2>
         <ol className="mt-6 space-y-4">
           {[
             ['Tell us which appliance you have', 'The make, model or manufacturer’s diagram helps. A photo is welcome but not required.'],
             ['We assess the connection', 'An electrician compares the manufacturer’s diagram with the existing socket, wiring and circuit.'],
              ['You know where you stand first', 'With an existing, suitable connection the fixed connection rate applies. Travel costs are included; the plug and connection cable are not. New installation work is quoted first.'],
           ].map(([name, text], i) => (
             <li key={name} className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] gap-4 rounded-2xl border border-border bg-background p-4">
               <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">{i + 1}</span>
               <div className="min-w-0"><h3 className="font-semibold text-foreground">{name}</h3><p className="mt-1 text-sm leading-relaxed text-muted-foreground">{text}</p></div>
             </li>
           ))}
         </ol>

         <div className="mt-8 grid min-w-0 gap-3">
          <Link
            to="/en-gb/perilex-amsterdam"
             hash="perilex-aanvraag"
            className="flex items-center gap-3 rounded-2xl border border-border bg-background p-4 transition hover:border-primary"
          >
            <ShieldCheck className="h-5 w-5 text-primary" aria-hidden />
            <span className="text-sm font-semibold">
              Have Perilex connected in Amsterdam
              <span className="block t-meta font-normal text-muted-foreground">
                  {standard} fixed connection rate · {perilexConnectionTerms.en}
              </span>
            </span>
          </Link>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-4 pb-12">
        <Prose>
           <h2>What does connecting a Perilex plug cost?</h2>
          <ul>
            <li>
              <strong>Connecting the plug to the appliance</strong> — fixed rate {standard}, with an
              existing, suitable Perilex socket and a working, suitable circuit. Travel costs are
              included; the Perilex plug and connection cable are not.
            </li>
            <li>
              <strong>The same job with priority within 24 hours</strong> — {priority} in total, only
              after we confirm availability. This is not a surcharge on top of {standard}.
             </li>
             <li>
              <strong>Site visit and advice</strong> — {survey}. We deduct this in full from the final
              invoice when VoltFix carries out the quoted work.
            </li>
          </ul>
          <p>
            All amounts include VAT. A new cable, circuit or socket, moving a socket, a change to the
            fuse box or building work is assessed and quoted. See also:{" "}
            <Link to="/en-gb/perilex-amsterdam" className="font-semibold text-primary underline">
              Perilex connection in Amsterdam: cost and request
            </Link>
            .
          </p>

          <h2>Safety: what can you do yourself and what not?</h2>
          <p>
            Do not measure anything live, do not remove covers and do not connect the plug using a
            general pin diagram. Go by the manufacturer's diagram for your appliance and the wiring and
            protection that are actually there. Have an electrician check that combination. You can find
            the steps and rates on the page{" "}
            <Link to="/en-gb/perilex-amsterdam" className="font-semibold text-primary underline">
              Perilex connection in Amsterdam
            </Link>
            .
          </p>
          <p>
            Not sure about the earthing, or do you see brown marks around the socket? Get help straight
            away from our{" "}
            <Link to="/en-gb/spoed-elektricien-amsterdam" className="font-semibold text-primary underline">
              emergency service
            </Link>
            .
          </p>
        </Prose>

        <div className="mt-8 flex items-center gap-3 rounded-2xl bg-muted/50 p-4 text-sm">
          <BadgeCheck className="h-5 w-5 shrink-0 text-primary" aria-hidden />
          <p className="text-muted-foreground">
            Written by the electricians at {business.name}, a recognised electrician in Amsterdam
            working to NEN 1010.
          </p>
        </div>
      </section>

      <ServiceFaq faqs={faqs} title="Frequently asked questions about the Perilex plug" />

      <CtaBand
        title="Have your Perilex plug connected?"
         text={`${standard} fixed connection rate with an existing, suitable connection and a working circuit. Travel costs included; plug and connection cable not included. We agree an available time with you.`}
        message="Hi VoltFix, I'd like to have a Perilex plug connected."
        location="perilex-plug-footer"
      />

      <GuideLinks currentPath={path} />
      <RelatedServices currentPath={path} />

      <div className="mx-auto max-w-3xl px-4 pb-12 text-center">
        <Link
          to="/en-gb/perilex-amsterdam"
          hash="perilex-aanvraag"
          className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary"
        >
          <Zap className="h-4 w-4" aria-hidden /> Request a time through the Perilex request
        </Link>
        <p className="mt-2 text-sm text-muted-foreground">We agree an available time with you.</p>
      </div>
    </>
  );
}
