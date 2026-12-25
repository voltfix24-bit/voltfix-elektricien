import { createFileRoute, Link } from "@tanstack/react-router";

import monteurImg from "@/assets/voltfix-monteur.webp.asset.json";
import { PracticeCase } from "@/components/practice-case";
import { emergencyCheckFaqs } from "@/components/emergency-flowchart";
import { AdsTrustList } from "@/components/ads-hero-block";
import { EmergencyLandingPage } from "@/components/emergency-landing-page";
import { NeighborhoodLinks } from "@/components/neighborhood-links";
import { Prose } from "@/components/prose";
import { business } from "@/lib/business";
import { eurNl, prices } from "@/lib/pricing";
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

const path = "/spoed-elektricien-amsterdam";

const faqs = [
  {
    q: "Hoe snel is een spoed elektricien in Amsterdam bij mij?",
    a: "Bij spoed zijn we binnen 1 uur ter plaatse in Amsterdam en omgeving, 24 uur per dag en 7 dagen per week. Bel ons direct, dan spreek je de monteur.",
  },
  {
    q: "Kan ik 's nachts of in het weekend een spoed elektricien bellen?",
    a: `Ja, we zijn 24 uur per dag en 7 dagen per week telefonisch bereikbaar, ook 's nachts, in het weekend en op feestdagen. Bel ${business.phoneDisplay} — je krijgt direct een vakman aan de lijn, geen callcenter. We zijn binnen 1 uur ter plaatse.`,
  },
  {
    q: "Wat moet ik doen bij kortsluiting of een doorgeslagen groep?",
    a: "Zie je rook of vonken uit de meterkast, of ruik je brandlucht? Houd afstand en raak de meterkast of hoofdschakelaar niet aan. Bij brand of direct gevaar: ga naar een veilige plek en bel direct 112. Is er acuut onveilige schade aan de meter of aansluiting, maar geen brand of direct levensgevaar? Bel Liander op 0800 9009. Is de situatie veilig, raak dan geen blootliggende draden aan, trek verdachte apparaten uit het stopcontact en bel VoltFix om de oorzaak op te sporen.",
  },
  {
    q: "Wat kost een spoed elektricien in Amsterdam?",
    a: `Op werkdagen overdag kost het eerste uur ${eurNl(prices.emergencyFirstHour)} incl. btw. In de avond, nacht, het weekend en op feestdagen is dat ${eurNl(prices.offHoursFirstHour)} incl. btw. Inbegrepen: voorrijden, diagnose en het eerste uur werk. Na het eerste uur rekenen we per 15 minuten. Extra tijd of materiaal alleen na overleg en jouw akkoord.`,
  },
  {
    q: "Kom ik voor verrassingen te staan als de storing langer duurt?",
    a: "Het tarief voor het eerste uur staat vast. Loopt het uit of is er extra materiaal nodig, dan stopt de monteur en hoor je eerst wat het extra kost. We gaan alleen verder met jouw akkoord. Een totaalprijs voor een nog onbekende storing kunnen we vooraf niet geven.",
  },
  {
    q: "Hoe kan ik betalen?",
    a: "Je kunt na afloop pinnen of op factuur betalen. Je ontvangt altijd een gespecificeerde factuur met btw.",
  },
  {
    q: "Mijn hele straat zit zonder stroom, kunnen jullie helpen?",
    a: "Zit de hele straat zonder stroom, dan ligt dat bij netbeheerder Liander. Kijk eerst op liander.nl/storingen of bel 0800 9009. Ook als alleen jouw woning geen stroom heeft, kan het aan de individuele aansluiting of hoofdzekering van Liander liggen: laat de verzegeling dicht en bel Liander (0800 9009). In een veilige situatie kan VoltFix je eigen installatie beoordelen.",
  },
  {
    q: "Geven jullie garantie op spoedreparaties?",
    a: "Ja. Je krijgt 12 maanden garantie op ons werk en 2 jaar fabrieksgarantie op geplaatste materialen. Ook bij een spoedreparatie in de avond of het weekend.",
  },
];

export const Route = createFileRoute("/spoed-elektricien-amsterdam")({
  head: () => ({
    meta: pageMeta({
      title: "Spoed elektricien Amsterdam | Direct bellen | VoltFix",
      description: `Stroomuitval, kortsluiting of aardlek in Amsterdam? Bel ${business.phoneDisplay}, 24/7 bereikbaar en binnen 1 uur ter plaatse. Eerste uur ${eurNl(prices.emergencyFirstHour)} of ${eurNl(prices.offHoursFirstHour)} incl. btw.`,
      path,
      ogTitle: "Spoed elektricien Amsterdam | VoltFix",
      ogDescription: "24/7 bereikbaar bij stroomuitval, kortsluiting of aardlek. Binnen 1 uur ter plaatse in Amsterdam en omgeving.",
    }),
    links: [
      { rel: "canonical", href: absoluteUrl(path) },
      { rel: "preload", as: "image", href: monteurImg.url, fetchPriority: "high" },
      ...altLinks(path),
    ],
    scripts: [
      ldScript(serviceSchema({ name: "Spoed elektricien Amsterdam", description: "24/7 bereikbare spoedservice voor storingen, kortsluiting, stroomuitval en meterkastproblemen in Amsterdam.", path })),
      // Exact de zichtbare vragen in paginavolgorde: eerst de spoed-check,
      // daarna de FAQ. Geen automatisch toegevoegde extra vraag.
      ldScript(faqSchema([...emergencyCheckFaqs("nl"), ...faqs], "nl", path)),
      ldScript(ratesSchema(path)),
      ldScript(warrantySchema(path)),
      ldScript(breadcrumbSchema([{ name: "Home", path: "/" }, { name: "Spoed elektricien Amsterdam", path }])),
    ],
  }),
  component: Page,
});

function Page() {
  return (
    <EmergencyLandingPage path={path} image={monteurImg.url} imageAlt="VoltFix spoed elektricien in Amsterdam met multimeter-meetpennen, klaar voor een storingsmelding" faqs={faqs}
      title="Spoed elektricien in Amsterdam"
      subtitle="Stroomuitval, kortsluiting of een aardlekschakelaar die blijft uitvallen? Bel direct: je spreekt de monteur en we zijn binnen 1 uur ter plaatse."
      arrivalByPhone
      heroTrust={<AdsTrustList />}
      showWhatsapp
    >
      <Prose>
        <p>
          Een elektrische storing komt altijd op het verkeerde moment. Zonder stroom valt je huishouden of bedrijf stil. VoltFix is je lokale spoed elektricien in Amsterdam: je spreekt direct een vakman, krijgt een duidelijke inschatting en we zijn binnen 1 uur ter plaatse.
        </p>

        <h2>Wanneer bel je een spoed elektricien?</h2>
        <p>Bel direct bij een storing die niet veilig tot morgen kan wachten:</p>
        <ul>
          <li><strong>Kortsluiting</strong> waarbij de stroom telkens uitvalt of een groep niet aan blijft.</li>
          <li><strong>Volledige stroomuitval</strong> in je woning of bedrijfspand terwijl de buren wel stroom hebben — ook dan kan het aan je eigen installatie óf aan de individuele aansluiting of hoofdzekering van Liander liggen. Vermoed je een defecte hoofdzekering? Bel Liander (<a href="tel:08009009" className="whitespace-nowrap font-medium text-primary underline underline-offset-4">0800 9009</a>) en laat de verzegeling dicht. In een veilige situatie kan VoltFix je eigen installatie beoordelen.</li>
          <li><strong>Een aardlekschakelaar</strong> die direct opnieuw uitschakelt.</li>
          <li><strong>Rook, vonken of brandlucht uit de meterkast</strong> — houd afstand en raak de meterkast of hoofdschakelaar niet aan. Bij brand of direct gevaar: ga naar een veilige plek en bel direct <a href="tel:112" className="font-medium text-primary underline underline-offset-4">112</a>. Is er acuut onveilige schade aan de meter of aansluiting, maar geen brand of direct levensgevaar? Bel Liander op <a href="tel:08009009" className="whitespace-nowrap font-medium text-primary underline underline-offset-4">0800 9009</a>.</li>
          <li><strong>Beschadigde kabels of stopcontacten</strong> na waterschade of een verbouwing.</li>
        </ul>
        <p>Twijfel je? Bel gerust. We beoordelen telefonisch hoe acuut het is en wat je veilig kunt doen totdat de monteur er is.</p>

        <h2>Veelvoorkomende storingen in Amsterdamse woningen</h2>
        <p>
          In oudere panden zien we geregeld verouderde bedrading, vochtproblemen en overbelaste groepen. In nieuwere woningen gaat het vaker om een defect apparaat of een aardlekschakelaar die uitspringt. We sporen de oorzaak op, herstellen wat veilig direct kan en leggen uit wanneer vervolgwerk verstandig is. Springt je cv-ketel steeds op storing? Dan kan <Link to="/aarding-amsterdam" className="font-medium text-primary underline underline-offset-4">slechte aarding</Link> de oorzaak zijn.
        </p>

        <h2>Wat kun je veilig zelf controleren?</h2>
        <p>
          Zie je rook of vonken uit de meterkast, of ruik je brandlucht? Houd afstand en raak de meterkast of hoofdschakelaar niet aan. Bij brand of direct gevaar: ga naar een veilige plek en bel direct <a href="tel:112" className="font-medium text-primary underline underline-offset-4">112</a>. Is er acuut onveilige schade aan de meter of aansluiting, maar geen brand of direct levensgevaar? Bel Liander op <a href="tel:08009009" className="whitespace-nowrap font-medium text-primary underline underline-offset-4">0800 9009</a>. Kijk bij stroomuitval of de buren stroom hebben: bij een straatbrede uitval controleer je de storing bij Liander, en ook met stroom bij buren kan het aan je eigen installatie óf aan de individuele aansluiting of hoofdzekering van Liander liggen. Bij vermoeden van een defecte hoofdzekering: bel Liander (<a href="tel:08009009" className="whitespace-nowrap font-medium text-primary underline underline-offset-4">0800 9009</a>) en laat de verzegeling dicht. In een veilige situatie kun je verdachte apparaten uitschakelen, nooit blootliggende of beschadigde draden aanraken, en VoltFix je eigen installatie laten beoordelen.
        </p>

        <PracticeCase id="kapperszaak" />

        <h2>Blijvende oplossing na de storing</h2>
        <p>
          Is de directe storing veilig opgelost maar blijkt de installatie verouderd, dan bespreken we rustig een blijvende oplossing. Denk aan het <Link to="/groepenkast-amsterdam" className="font-medium text-primary underline underline-offset-4">vervangen van de groepenkast</Link> of een veilige <Link to="/perilex-amsterdam" className="font-medium text-primary underline underline-offset-4">Perilex-aansluiting</Link>. Vervolgwerk gebeurt alleen na een duidelijke prijsafspraak.
        </p>

        <NeighborhoodLinks title="Spoed elektricien per wijk in Amsterdam" intro="Directe hulp bij stroomstoring in jouw wijk. Kies je locatie voor lokale informatie." includeEmergency={false} />
      </Prose>
    </EmergencyLandingPage>
  );
}