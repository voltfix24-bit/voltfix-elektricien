import { createFileRoute, Link } from "@tanstack/react-router";

import { ServicePage } from "@/components/service-page";
import { Prose } from "@/components/prose";
import { GuideLinks } from "@/components/guide-links";
import { MainBreakers, Table } from "@/components/upgrade-guide-parts";
import { absoluteUrl, altLinks, breadcrumbSchema, faqSchema, ldScript, localeMeta, pageMeta } from "@/lib/seo";
import { eurCentsEn, eurEn, fromEn, lianderTariffs, prices, vatConsumerNoteEn } from "@/lib/pricing";

const path = "/en-gb/upgrade-power-connection-liander";
const photo = "/images/work/groepenkast-3-fase-amsterdam-west-1200.webp";
const link = "font-medium text-primary underline underline-offset-4";

// Engelse versie van /aansluiting-verzwaren-liander: houd beide gelijk.
const faqs = [
  {
    q: "How much does Liander charge to go from single-phase to three-phase?",
    a: `From 1 January ${lianderTariffs.year}, Liander charges a one-off fee of ${eurCentsEn(lianderTariffs.from1PhaseTo3Phase)} including VAT. If the cable also has to be replaced, it can cost more. You pay your electrician separately for the work on your fuse box.`,
  },
  {
    q: "Do I always need a new fuse box for three-phase power?",
    a: `No. If your fuse box is modern and suitable for three-phase, a new 4-pole main switch is sometimes enough. In 2027 VoltFix charges ${eurEn(prices.mainSwitch4Pole)} for this, including VAT, materials and fitting, if we can swap it one for one.`,
  },
  {
    q: "Can I use an induction hob on a single-phase connection?",
    a: "Often, yes. The hob then gets its own cooking circuit with two breakers side by side. Some hobs only work on three-phase, so always check the manual.",
  },
  {
    q: "Do I need permission from the owners' association (VvE)?",
    a: "Usually not for upgrading the connection of a home you own. It is still wise to talk to them, especially if work is needed in the shared stairwell. If you rent, always ask your landlord first.",
  },
  {
    q: "Why does my breaker say 40A when I have a 3×35A connection?",
    a: "That is correct. 35A breakers are not used for this, so a 3×35A connection has 40A breakers. You pay the same rate.",
  },
  {
    q: "My fuse box got wet. What should I do?",
    a: "Do not touch it and call an electrician. A breaker that has been wet can corrode inside and may switch off too late when something goes wrong. Wet breakers must be replaced, even if they still seem to work.",
  },
];

export const Route = createFileRoute("/en-gb/upgrade-power-connection-liander")({
  head: () => ({
    meta: [...pageMeta({
      title: "Upgrade to Three-Phase Power with Liander | VoltFix",
      description:
        "Going from single-phase to three-phase in Amsterdam? See what to arrange first, what Liander charges, how long it takes and what often goes wrong.",
      path,
      ogImage: absoluteUrl(photo),
    }), ...localeMeta("en")],
    links: [{ rel: "canonical", href: absoluteUrl(path) }, ...altLinks("/aansluiting-verzwaren-liander")],
    scripts: [
      ldScript(faqSchema(faqs, "en", path)),
      ldScript(
        breadcrumbSchema([
          { name: "Home", path: "/en-gb" },
          { name: "Fuse box Amsterdam", path: "/en-gb/groepenkast-amsterdam" },
          { name: "Upgrading to three-phase power with Liander", path },
        ]),
      ),
    ],
  }),
  component: Page,
});

function Page() {
  const extraPerYear = Math.round((lianderTariffs.yearly3x35 - lianderTariffs.yearlyUpTo3x25) / 10) * 10;
  return (
    <ServicePage
      reviewCategory="groepenkast"
      path={path}
      eyebrow="Guide · Three-phase"
      title="Upgrading to three-phase power with Liander"
      intro="Going from single-phase to three-phase in Amsterdam? This guide explains what to arrange first, what it costs, how long it takes and what often goes wrong."
      image={photo}
      imageAlt="New three-phase fuse box with a 4-pole main switch, fitted by VoltFix in Amsterdam-West"
      whatsappMessage="Hi VoltFix, I'd like to upgrade my connection to three-phase. I'm sending photos of my meter cupboard."
      faqs={faqs}
    >
      <Prose>
        <h2>In short</h2>
        <ul>
          <li><strong>First the main switch, then the application.</strong> For three-phase power, your fuse box must have a 4-pole main switch.</li>
          <li><strong>Liander does the upgrade.</strong> Liander is the grid operator in Amsterdam. Your electrician prepares the fuse box. You apply through mijnaansluiting.nl.</li>
          <li><strong>Liander's fee:</strong> {eurCentsEn(lianderTariffs.from1PhaseTo3Phase)} once, from 1 January {lianderTariffs.year}. Your fixed grid costs stay the same up to 3×25A.</li>
          <li><strong>Waiting times vary a lot.</strong> Sometimes it takes two weeks, sometimes months. There may also be a waiting list.</li>
        </ul>

        <h2>Do I have single-phase or three-phase?</h2>
        <p>You can usually see this yourself. Look in the meter cupboard at the main protection, just below the meter.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <MainBreakers en count={1} title="1 breaker = single-phase" values="Often 1×40A" />
          <MainBreakers en count={3} title="3 breakers = three-phase" values="Often 3×25A or 3×40A" />
        </div>
        <p>
          The value is printed on the breaker. Older connections have fuses instead: 1 fuse is
          single-phase, 3 fuses is three-phase. They are often behind a sealed cover. Sometimes the
          cover is transparent and you can count them. <strong>Never break the seal.</strong>
        </p>
        <p>
          Can't see it? Your energy contract often states the connection size (<em>aansluitwaarde</em>),
          for example 1×35A or 3×25A. You can also send us two photos: one of the whole meter cupboard
          and one close-up of the meter. We can usually tell quickly.
        </p>

        <h2>When do I need three-phase power?</h2>
        <p>That depends on your appliances. Three-phase is needed or sensible if:</p>
        <ul>
          <li>you want an 11 kW <Link to="/en-gb/ev-charger-installation-amsterdam" className={link}>EV charger</Link>;</li>
          <li>an appliance only works on three-phase, such as some hobs and heat pumps;</li>
          <li>you use several heavy appliances at the same time.</li>
        </ul>
        <h3>Can I cook on induction with single-phase?</h3>
        <p>
          Often, yes. The hob then gets a cooking circuit with two breakers side by side. In the
          Netherlands this is often called "2-phase" (<em>2-fase</em>), but that is not really correct:
          it is two circuits on the same phase. Always check the hob's manual.
        </p>

        <h2>3×25A or 3×35A?</h2>
        <p>Add up what you use at the same time, or have your usage measured. This is roughly what each connection can handle:</p>
        <Table
          head={["Connection", "Maximum power"]}
          rows={[["1×35A", "8 kW"], ["1×40A", "9.2 kW"], ["3×25A", "17.3 kW"], ["3×35A", "24.2 kW"]]}
        />
        <p>
          <strong>Example:</strong> an 11 kW charger, a 7.4 kW hob and a 3 kW heat pump need 21.4 kW
          together. All at full power at once does not fit on 3×25A. Still, 3×25A is often enough,
          because a smart charger slows down while you cook. How the load is spread over the three phases
          matters too. We work this out for you.
        </p>
        <h3>Businesses: count everything</h3>
        <p>
          A bakery went from 1×35A to 3×25A because one machine needed three-phase. On opening day all the
          machines ran at once and the power went out because of overload. Taking over business premises?
          First check that the connection suits your business.
        </p>

        <h2>Is a new main switch enough?</h2>
        <p>
          Sometimes. It is possible if your fuse box is modern, suitable for three-phase and has room for a
          4-pole main switch (<em>4-polige hoofdschakelaar</em>). Can we swap it one for one? Then it costs{" "}
          <strong>{eurEn(prices.mainSwitch4Pole)}</strong> in 2027, including VAT, materials and fitting.
        </p>
        <p>
          A new{" "}
          <Link to="/en-gb/groepenkast-amsterdam" className={link}>fuse box</Link>{" "}
          makes more sense if yours only supports single-phase, still has fuses, is old or full, or has too
          little RCD protection. Our three-phase fuse boxes cost {fromEn(prices.groepenkast3Phase)}. That
          also leaves room for later.
        </p>

        <h2>The right order, step by step</h2>
        <ol className="list-decimal space-y-1.5 pl-5">
          <li>Send us photos of the whole meter cupboard, the fuse box, the meter and the grid operator's box below the meter.</li>
          <li>Together we decide which connection size you need.</li>
          <li>We fit a 4-pole main switch or a new fuse box.</li>
          <li>You create an account on mijnaansluiting.nl and fill in the application, with a photo of your meter cupboard. The new main switch must be visible in the photo.</li>
          <li>Liander sends a confirmation with the price and a date, or a place on the waiting list.</li>
          <li>Liander upgrades the connection.</li>
        </ol>
        <p>
          <strong>We help you with this, in English.</strong> We calculate, measure, take the right photos
          and help you fill in the form. This is included when we replace your main switch or fuse box for
          the upgrade. Only Liander can do the upgrade itself, and we have no influence on its planning.
        </p>

        <h2>What often goes wrong with the application?</h2>
        <ul>
          <li><strong>Applying too early.</strong> The 4-pole main switch is not in place yet. We see this most often: in about 316 of the 386 applications we received in recent years. That is more than 8 out of 10. Liander then cannot schedule the work and sends the application back.</li>
          <li><strong>An unclear photo.</strong> The main switch must be clearly visible.</li>
          <li><strong>The wrong connection size.</strong> Don't just count the new appliance. Count everything that runs at the same time.</li>
        </ul>

        <h2>What does Liander charge?</h2>
        <Table
          head={["Liander's fees", `From 1 January ${lianderTariffs.year}`]}
          rows={[
            ["Single-phase to 3×25A or higher, one-off", eurCentsEn(lianderTariffs.from1PhaseTo3Phase)],
            ["3×25A to 3×35A or higher, one-off", eurCentsEn(lianderTariffs.from3x25To3x35)],
            ["Replacing fuses with breakers, extra", eurCentsEn(lianderTariffs.fuseToBreakerExtra)],
            ["Fixed grid costs per year, up to 3×25A", eurCentsEn(lianderTariffs.yearlyUpTo3x25)],
            ["Fixed grid costs per year, 3×35A", eurCentsEn(lianderTariffs.yearly3x35)],
          ]}
        />
        <p>
          Going from 1×35A or 1×40A to 3×25A does not change your fixed grid costs. With 3×35A you pay
          about €{extraPerYear.toLocaleString("en-GB")} more per year. If the cable is not suitable and has to be replaced for
          your application, Liander charges a higher fee. {vatConsumerNoteEn} Source:{" "}
          <a href="https://www.liander.nl" target="_blank" rel="noopener noreferrer" className={link}>
            Liander's {lianderTariffs.year} rates
          </a>.
        </p>

        <h2>How long does an upgrade take?</h2>
        <p>
          It differs per address. For{" "}
          <Link to="/en-gb/recent-jobs" hash="laadpaal-3-fase" className={link}>a customer in Amsterdam-West</Link>{" "}
          it was arranged within two weeks. The longest we have seen was eight months. That was a home
          split into two, which needed an extra connection. The cable in the street was too thin and had
          to be replaced completely first.
        </p>
        <h3>Can I end up on a waiting list?</h3>
        <p>
          Yes. Since 1 July 2026, households can also be placed on a waiting list where the power grid is
          full. While you wait, you can often already charge with a smart charger on single-phase. It
          adjusts its power to what the rest of the home is using.
        </p>

        <h2>What happens on the day?</h2>
        <p>
          That depends on your situation. Sometimes the engineer only fits new fuses or breakers, wiring and
          a three-phase meter. You will be without power for a while. Liander tells you in advance when and
          for how long. Make sure an adult is at home. You operate the main switch yourself.
        </p>
        <p>
          <strong>Do we need to come back afterwards?</strong> Usually not. We make sure everything in your
          home keeps working on single-phase until the upgrade. Liander's engineer then connects the three
          phases.
        </p>

        <h2>Old cables in Amsterdam buildings</h2>
        <p>
          Sometimes the existing cable is not suitable. In Amsterdam this often depends on the type of
          building and the area. This is what we come across:
        </p>
        <ul>
          <li><strong>Apartments with a shared stairwell in Centrum, Zuid, West and parts of Oost.</strong> Some still have an old rising main (<em>stijgleiding</em>): the cable that runs up through the stairwell to all the homes. If it is too light, Liander has to replace it first.</li>
          <li><strong>Terraced houses in Noord and West.</strong> Sometimes the power cable runs on from house to house. Electricians here call these <em>doortikkers</em>. Liander is gradually giving these homes their own cable from the street.</li>
          <li><strong>IJburg and newer areas.</strong> We don't come across this here.</li>
        </ul>
        <p>
          If Liander replaces the cables as planned maintenance, you pay nothing. You do depend on its
          planning. For your own application, always ask whether there are extra costs.
        </p>
        <h3>Does the street need to be dug up?</h3>
        <p>
          Usually not. For homes, it was needed in 15% of our cases over the past five years. Liander
          decides this after a grid calculation.
        </p>

        <h2>Dutch terms you will come across</h2>
        <Table
          head={["Dutch", "English"]}
          rows={[
            ["Aansluiting verzwaren", "Upgrading your connection"],
            ["Aansluitwaarde", "Connection size, e.g. 3×25A"],
            ["Netbeheerder", "Grid operator (Liander in Amsterdam)"],
            ["Meterkast", "Meter cupboard"],
            ["Groepenkast", "Fuse box / consumer unit"],
            ["Hoofdschakelaar", "Main switch"],
            ["Krachtstroom", "Three-phase power"],
          ]}
        />

        <h2>Not sure about your fuse box?</h2>
        <p>
          Send us a few photos. We'll tell you whether only the main switch or the whole fuse box needs
          replacing, and what it costs. Read more on our{" "}
          <Link to="/en-gb/groepenkast-amsterdam" className={link}>fuse box page</Link>.
        </p>
      </Prose>
      <GuideLinks currentPath={path} className="mt-14" />
    </ServicePage>
  );
}
