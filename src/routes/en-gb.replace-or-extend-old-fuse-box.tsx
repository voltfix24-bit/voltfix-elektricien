import { createFileRoute, Link } from "@tanstack/react-router";

import { ServicePage } from "@/components/service-page";
import { Prose } from "@/components/prose";
import { GuideLinks } from "@/components/guide-links";
import { Table } from "@/components/upgrade-guide-parts";
import { absoluteUrl, altLinks, breadcrumbSchema, faqSchema, ldScript, localeMeta, pageMeta } from "@/lib/seo";
import { eurEn, fromEn, prices } from "@/lib/pricing";

const path = "/en-gb/replace-or-extend-old-fuse-box";
const photo = "/images/work/groepenkast-oude-meterkast-west-800.webp";
const link = "font-medium text-primary underline underline-offset-4";

// Engelse versie van /oude-groepenkast-vervangen-of-uitbreiden: houd beide gelijk.
const faqs = [
  {
    q: "Is an old fuse box with screw-in fuses dangerous?",
    a: "Not always. But without an RCD you are less well protected against electric shock. Always have the box checked if you want to add anything to it. Do you smell burning, or is the box warm or discoloured? Call an electrician straight away.",
  },
  {
    q: "Does all the wiring have to be replaced with a new fuse box?",
    a: "No. In about 4 out of 10 jobs we also replace some wiring. Often the existing wiring is still good enough. We test this first.",
  },
  {
    q: "Why does a new fuse box sometimes trip straight away?",
    a: "The new protection has then found a fault that was already there. Usually it is leakage current that the old box did not detect. We see this in about 15% of cases.",
  },
  {
    q: "Will a new fuse box fit in my small meter cupboard?",
    a: "Almost always. In very old homes the sizes can be different. We then look for a solution that fits.",
  },
  {
    q: "How long will I be without power?",
    a: "Two hours at most for a standard replacement. We set aside half a day for the work. If all goes well, we finish in two to three hours.",
  },
  {
    q: "Who owns the rising main in my stairwell?",
    a: "The cable up to your electricity meter belongs to the grid operator. In Amsterdam that is Liander. Cables after the meter belong to the owner, the landlord or the owners' association (VvE).",
  },
];

export const Route = createFileRoute("/en-gb/replace-or-extend-old-fuse-box")({
  head: () => ({
    meta: [...pageMeta({
      title: "Old Fuse Box: Replace or Extend? | VoltFix Amsterdam",
      description:
        "Old fuse box in your Amsterdam home? Read when you can extend it, when replacing it is the better choice and what we find in each district.",
      path,
      ogImage: absoluteUrl(photo),
    }), ...localeMeta("en")],
    links: [{ rel: "canonical", href: absoluteUrl(path) }, ...altLinks("/oude-groepenkast-vervangen-of-uitbreiden")],
    scripts: [
      ldScript(faqSchema(faqs, "en", path)),
      ldScript(
        breadcrumbSchema([
          { name: "Home", path: "/en-gb" },
          { name: "Fuse box Amsterdam", path: "/en-gb/groepenkast-amsterdam" },
          { name: "Old fuse box: replace or extend", path },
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
      eyebrow="Guide · Fuse box"
      title="Old fuse box: replace or extend?"
      intro="Do you live in an older home in Amsterdam? Read when you can extend your fuse box, when replacing it is the better choice and what we find in each district."
      image={photo}
      imageAlt="New fuse box in an old meter cupboard in Amsterdam-West, fitted by VoltFix"
      whatsappMessage="Hi VoltFix, I have an old fuse box. I'm sending a photo of my meter cupboard."
      faqs={faqs}
    >
      <Prose>
        <h2>In short</h2>
        <ul>
          <li><strong>You can extend</strong> if your fuse box is in good condition, there is space and the wiring can handle it.</li>
          <li><strong>Replacing is often the better choice</strong> if the box is old or you want to connect more later.</li>
          <li><strong>Earthing needs the most attention.</strong> In 65% of the homes we visit, not all circuits are earthed.</li>
          <li><strong>You are without power for two hours at most</strong> during a standard replacement.</li>
        </ul>

        <h2>How do I know if my fuse box is outdated?</h2>
        <p>Look for these signs. Only look and do not touch anything.</p>
        <ul>
          <li>There is no main switch.</li>
          <li>There are holes in the box or you can see bare metal.</li>
          <li>It still has screw-in fuses.</li>
          <li>You cannot see a test button. You probably have no RCD (earth-leakage protection).</li>
          <li>There are only a few circuits.</li>
        </ul>
        <p>
          Can you reach bare metal, do you smell burning or is the box warm? Stay away from it and call us
          straight away: <a href="tel:+31683830670" className={link}>+31 6 83 83 06 70</a>.
        </p>

        <h2>Extend or replace?</h2>
        <Table
          head={["", "Extend", "Replace"]}
          rows={[
            ["When", "The box is in good condition and has free positions, or there is space next to it", "The box is old, full or no longer suits how you use power"],
            ["Advantage", "Often cheaper", "All protection is new and works together"],
            ["Drawback", "Not always possible, and sometimes only once", "Higher cost up front"],
            ["Connecting more later", "Limited", "We leave space free"],
            ["Manufacturer's warranty", "Not on the whole box", "10 years on ABB Hafonorm"],
          ]}
        />
        <p>
          We can use free positions in the box, with the right RCD protection. Sometimes we fit a small extra
          box next to it. We prefer to use the same brand.
        </p>
        <p>
          Adding one small piece after another is usually not a good idea. If you are getting more or heavier
          appliances, we would rather make one plan. If both are possible, we give you{" "}
          <strong>two prices</strong>: one for extending and one for replacing.
        </p>

        <h2>What do we find in older Amsterdam homes?</h2>
        <Table
          head={["From our own work", "How often"]}
          rows={[
            ["Not all circuits are earthed", "65%"],
            ["We also replace some wiring", "4 out of 10 jobs"],
            ["The new protection finds an old fault", "15%"],
            ["Old jute-covered wiring in steel pipes", "5%"],
          ]}
        />

        <h3>Earthing only in the kitchen and bathroom</h3>
        <p>
          In the past, often only rooms with water were earthed. The living room and bedrooms were not. We see
          this all over Amsterdam, and also in Amstelveen, Diemen and Zaandam.
        </p>
        <p>
          We can often pull an earth wire in alongside the existing wiring. Every home is different, because a
          cable sometimes passes three or four other points. You then also need earthed sockets.
        </p>

        <h3>Earthing that disappeared after a renovation</h3>
        <p>
          In apartment buildings with a shared stairwell, the earthing often runs from the bottom to the top,
          past all the meter cupboards. When the ground floor is stripped, the earthing for the neighbours above
          sometimes disappears too. We still see this a lot. Look into it together with your neighbours or the
          owners' association (VvE). Also read about{" "}
          <Link to="/en-gb/earthing-amsterdam" className={link}>earthing in Amsterdam</Link>.
        </p>

        <h3>Does the wiring have to go?</h3>
        <p>
          Usually not all of it. Many homes already have 2.5 mm² wiring. We advise replacing it for:
        </p>
        <ul>
          <li>old jute-covered wiring in steel pipes, mostly in canal houses that have not been renovated;</li>
          <li>heavy appliances, such as a heat pump, sauna or hot tub;</li>
          <li>a full renovation.</li>
        </ul>

        <h3>Different wire colours</h3>
        <p>
          In older Dutch homes, green was often live and red was neutral. Grey was often used for earth. That
          does not have to be a problem. It does make DIY work dangerous, because the colours mean something
          different today.
        </p>

        <h3>A new fuse box that trips straight away</h3>
        <p>
          In about 15% of cases, the new protection finds a fault that was already there. Usually it is leakage
          current. The old box did not detect it. That is annoying, but it also shows that the new box is doing
          its job.
        </p>

        <h2>What do we see in each district?</h2>
        <Table
          head={["District", "What we often see"]}
          rows={[
            ["Centrum", "Old installations, sometimes still with jute and steel pipes. Buildings are often split up and then need several fuse boxes."],
            ["West", "Many smaller flats with a shared stairwell, sometimes with only two circuits. Homes are merged or split up."],
            ["Zuid", "Merged and split homes here too."],
            ["Oost", "The closer to the centre, the older the installation. Often only the circuits for rooms with water are earthed."],
            ["IJburg", "Mostly newer homes. People often ask for three-phase power for an EV charger or heat pump."],
            ["Noord", "Meter cupboards with enough space and many low-rise homes. In new homes, people often want to cook on three-phase."],
          ]}
        />
        <p>
          Want to switch to three-phase? First read our guide{" "}
          <Link to="/en-gb/upgrade-power-connection-liander" className={link}>Upgrading to three-phase power with Liander</Link>.
        </p>

        <h2>What does a new fuse box cost?</h2>
        <p>
          With us, {fromEn(prices.groepenkast1Phase)} for single-phase and {fromEn(prices.groepenkast3Phase)} for
          three-phase, including VAT, materials and fitting. These things add to the price:
        </p>
        <ul>
          <li>extra circuits;</li>
          <li>a three-phase circuit or heavier protection;</li>
          <li>extra parts, such as a doorbell transformer.</li>
        </ul>
        <p>
          <strong>You know the price in advance.</strong> If the work takes longer, you do not pay more. Is other
          work needed too, such as earthing or wiring? We look at the options with you and give you a separate
          price first. Taking that look is free, because we are already there. You can find all prices on our{" "}
          <Link to="/en-gb/groepenkast-amsterdam" className={link}>fuse box replacement page</Link>.
        </p>

        <h2>What should I check in a cheap quote?</h2>
        <ul>
          <li><strong>The brand.</strong> Ask which brand you will get. We only use ABB, Hager, Eaton and AEG.</li>
          <li><strong>Extra costs.</strong> Ask what is not included. A back plate is sometimes charged separately, although it is part of the job.</li>
          <li><strong>Advice.</strong> Ask whether they looked at what you want to connect later.</li>
          <li><strong>Testing.</strong> Ask whether all circuits are tested afterwards.</li>
        </ul>

        <h2>Not sure about your fuse box?</h2>
        <p>
          Send us a photo of your meter cupboard. Only open the door and do not unscrew anything. We will tell you
          whether you can extend the box or whether replacing it is wiser.
        </p>
        <p>
          Do we need to make a special trip for a site inspection? That costs {eurEn(prices.groepenkastSurvey)}. We
          deduct it from the price if you go ahead. <strong>Are we already working in your home?</strong> Then we
          look at other work for free.
        </p>
      </Prose>
      <GuideLinks currentPath={path} className="mt-14" />
    </ServicePage>
  );
}
