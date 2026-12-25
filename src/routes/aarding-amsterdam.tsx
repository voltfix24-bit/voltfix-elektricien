import { createFileRoute, Link } from "@tanstack/react-router";

import heroImg from "@/assets/voltfix-storing-scene.webp.asset.json";
import { NeighborhoodLinks } from "@/components/neighborhood-links";
import { earthingPhoto } from "@/data/cases";
import type { PriceRow } from "@/components/price-indicator";
import { Prose } from "@/components/prose";
import { ServicePage } from "@/components/service-page";
import { eurNl, fromNl, prices } from "@/lib/pricing";
import {
  absoluteUrl,
  altLinks,
  breadcrumbSchema,
  faqSchema,
  ldScript,
  pageMeta,
  serviceSchema,
} from "@/lib/seo";

const path = "/aarding-amsterdam";
const link = "font-medium text-primary underline underline-offset-4";

const faqs = [
  {
    q: "Kan slechte aarding een storing in mijn cv-ketel veroorzaken?",
    a: "Ja. Een gasketel controleert met een kleine meetstroom of de vlam brandt. Die meting werkt alleen goed met een goede aarding. Is de aarding slecht of onderbroken, dan kan de ketel de vlam niet goed herkennen en gaat hij uit veiligheid op storing.",
  },
  {
    q: "Welke Intergas-storingscodes kunnen met aarding te maken hebben?",
    a: "Vaak gaat het om code 4 of 5, of om F004 of F005 op nieuwere modellen. Die codes gaan over een vlam die ontbreekt, slecht wordt gemeten of wegvalt. Slechte aarding is een van de mogelijke oorzaken. Het kan ook liggen aan de gasdruk, de ontsteking of een verstopte condensafvoer.",
  },
  {
    q: "Moet ik een cv-monteur of een elektricien bellen?",
    a: "Is de ketel al nagekeken en komt de storing terug, of werken er meer geaarde stopcontacten niet goed? Laat dan een elektricien de aarding meten. Aan de ketel zelf werkt alleen een gecertificeerde cv-installateur. Is er aan beide kanten iets mis, dan stemmen wij het met een cv-installateur af.",
  },
  {
    q: "Mag de waterleiding nog als aarding worden gebruikt?",
    a: "Nee, dat is al tientallen jaren niet meer toegestaan. Metalen waterleidingen zijn op veel plekken vervangen door kunststof, en kunststof geleidt geen stroom. De aarding kan dan wegvallen zonder dat u het merkt.",
  },
  {
    q: "Wat kost het om de aarding te laten herstellen?",
    a: `Meten en herstellen kost ${eurNl(prices.hourly)} per uur incl. btw binnen kantooruren, zonder voorrijkosten in Amsterdam en omgeving. Is het spoed, dan kost het eerste uur ${eurNl(prices.emergencyFirstHour)} binnen kantooruren en ${eurNl(prices.offHoursFirstHour)} daarbuiten. Voor een nieuwe aardelektrode of nieuwe bedrading krijgt u eerst een vaste prijs.`,
  },
];

const priceRows: PriceRow[] = [
  {
    title: "Aarding meten en herstellen",
    price: eurNl(prices.hourly),
    unit: "per uur incl. btw, binnen kantooruren",
    points: ["Geen voorrijkosten", "Meting vooraf en achteraf", "Volgens NEN 1010"],
  },
  {
    title: "Spoed: ketel of stroom uitgevallen",
    price: fromNl(prices.emergencyFirstHour),
    unit: "eerste uur incl. btw en voorrijden",
    points: ["24/7 bereikbaar", "Bij spoed binnen 1 uur ter plaatse", `${eurNl(prices.offHoursFirstHour)} buiten kantooruren`],
    featured: true,
  },
  {
    title: "Nieuwe aardelektrode of bedrading",
    price: "Vaste prijs",
    unit: "na controle van uw situatie",
    points: ["Prijs vooraf", "Getest opgeleverd", "12 maanden garantie op ons werk"],
  },
];

export const Route = createFileRoute("/aarding-amsterdam")({
  head: () => ({
    meta: pageMeta({
      title: "Aarding Amsterdam | Cv-ketel op storing? | VoltFix",
      description:
        "Slechte aarding of een cv-ketel die steeds op storing springt? VoltFix meet en herstelt de aarding in Amsterdam en omgeving. Bel 24/7.",
      path,
      ogTitle: "Aarding herstellen in Amsterdam | VoltFix",
      ogImage: absoluteUrl(heroImg.url),
    }),
    links: [{ rel: "canonical", href: absoluteUrl(path) }, ...altLinks(path)],
    scripts: [
      ldScript(
        serviceSchema({
          name: "Aarding herstellen en aanleggen in Amsterdam",
          description:
            "Meten, herstellen en aanleggen van aarding in woningen en bedrijven in Amsterdam, ook bij cv-ketels die door slechte aarding op storing gaan.",
          path,
        }),
      ),
      ldScript(faqSchema(faqs, "nl", path)),
      ldScript(
        breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Aarding Amsterdam", path },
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
      path={path}
      eyebrow="Aarding & cv-ketelstoring"
      title="Aarding herstellen in Amsterdam"
      intro="Springt uw cv-ketel steeds op storing, of heeft uw oudere woning geen goede aarding? Wij meten waar het misgaat en herstellen het veilig."
      image={heroImg.url}
      imageAlt="Elektricien van VoltFix onderzoekt de meterkast van een woning in Amsterdam"
      whatsappMessage="Hallo VoltFix, ik wil de aarding in mijn woning laten controleren."
      faqs={faqs}
      priceRows={priceRows}
      priceTitle="Wat kost aarding herstellen?"
      priceIntro="Prijzen incl. btw. U hoort altijd eerst wat het kost voordat we verdergaan."
    >
      <Prose>
        <p>
          <strong>Slechte aarding kan ervoor zorgen dat een cv-ketel op storing springt.</strong> We
          zien dit in Amsterdam regelmatig, vooral bij Intergas-ketels in oudere woningen. De ketel
          wordt dan nagekeken, maar de storing komt terug omdat de oorzaak in de elektrische
          installatie zit.
        </p>

        <h2>Waarom gaat een cv-ketel op storing door slechte aarding?</h2>
        <p>
          Een gasketel controleert voortdurend of de vlam brandt. Dat gebeurt met een heel kleine
          meetstroom door de vlam, die via de aarde terugloopt. Is de aarding onderbroken of slecht,
          dan klopt die meting niet. De ketel denkt dat er geen goede vlam is en schakelt uit
          veiligheid uit.
        </p>
        <p>
          Bij Intergas ziet u dan vaak <strong>storingscode 4 of 5</strong>, of{" "}
          <strong>F004 of F005</strong> op nieuwere modellen. Die codes kunnen ook een andere oorzaak
          hebben, zoals te lage gasdruk, een versleten ontsteekpen of een verstopte condensafvoer.
          Daarom meten we eerst voordat we iets vervangen.
        </p>

        <h2>Waarom komt dit in Amsterdam zo vaak voor?</h2>
        <p>
          Vroeger werden metalen water- en gasleidingen vaak als aarding gebruikt. Veel van die
          leidingen zijn later vervangen door kunststof, en kunststof geleidt geen stroom. De
          aarddraad zit dan soms nog netjes vast aan een stuk oude buis, maar maakt geen verbinding
          meer met de grond. Aarden via de waterleiding is al tientallen jaren niet meer toegestaan.
        </p>
        <p>
          Dat kan ook gebeuren na werk in de straat, bij de buren of in een ander deel van het pand.
          U merkt er vaak niets van, totdat de ketel uitvalt of een apparaat defect raakt.
        </p>

        <h2>Waaraan herkent u een aardingsprobleem?</h2>
        <ul>
          <li>De cv-ketel springt steeds opnieuw op storing, ook na onderhoud.</li>
          <li>De water- of gasleiding is kort geleden vervangen.</li>
          <li>In de meterkast loopt een aarddraad naar een oude waterleiding.</li>
          <li>U voelt tintelingen als u een metalen apparaat aanraakt.</li>
          <li>De woning heeft nog stopcontacten zonder randaarde.</li>
        </ul>
        <p>
          Voelt u tintelingen? Raak het apparaat dan niet meer aan en bel ons direct. Goede aarding
          voorkomt dat metalen onderdelen onder spanning blijven staan.
        </p>

        <h2>Dit kunt u veilig zelf doen</h2>
        <p>
          Noteer de storingscode en volg de handleiding van uw ketel. Blijf niet steeds resetten en
          open de ketel of meterkast niet zelf. Ruikt u gas? Sluit de gaskraan als dat veilig kan,
          gebruik geen schakelaars of open vuur, ga naar buiten en bel daar het Nationaal
          Storingsnummer Gas en Stroom op{" "}
          <a href="tel:08009009" className={`whitespace-nowrap ${link}`}>
            0800 9009
          </a>
          . Bel bij brand of direct gevaar{" "}
          <a href="tel:112" className={link}>
            112
          </a>
          .
        </p>

        <h2>Zo lossen we het op</h2>
        <ul>
          <li>We meten de aarding bij de ketel, in de meterkast en op andere aansluitpunten.</li>
          <li>We zoeken waar de verbinding is weggevallen.</li>
          <li>
            We herstellen de aarddraad of leggen een nieuwe aardvoorziening aan. Wat mogelijk is,
            hangt af van het pand en de aansluiting.
          </li>
          <li>We meten alles opnieuw en leggen uit wat we hebben gedaan.</li>
        </ul>
        <p>
          Aan de ketel zelf werkt een gecertificeerde cv-installateur. Is er ook iets kapot in de
          ketel, dan schakelen we{" "}
          <a href="https://garratbv.nl/" target="_blank" rel="noopener" className={link}>
            GarratBV Installatietechniek
          </a>{" "}
          in, een installatiebedrijf uit Amsterdam met veel kennis van cv-ketels. Zo werkt aan elk
          deel van het probleem een specialist.
        </p>

        <h2>Uit de praktijk: een week zonder verwarming</h2>
        <p>
          Een klant in Amsterdam-Zuid zat al een week zonder verwarming en warm water. Twee andere
          bedrijven kregen het niet opgelost. Wij vonden een aardingsprobleem, sloegen nieuwe aarding
          en maten die door. De printplaat van de ketel was toen al kapot; GarratBV heeft die vervangen. Daarna werkte de verwarming weer.
        </p>
        <figure>
          <img
            src={earthingPhoto.src}
            srcSet={earthingPhoto.srcSet}
            sizes="(min-width: 768px) 720px, 100vw"
            alt={earthingPhoto.altNl}
            width={1200}
            height={900}
            loading="lazy"
            decoding="async"
            className="w-full rounded-xl border border-border"
          />
          <figcaption className="mt-2 text-sm">Nieuwe aarding slaan en meten bij deze klus in Amsterdam-Zuid.</figcaption>
        </figure>
        <blockquote className="border-l-4 border-primary pl-4 text-foreground" lang="en">
          <p>
            “After a week without heating or hot water (and two other companies unable to resolve the
            issue), they fixed the problem incredibly quickly and at an excellent price.”
          </p>
          <footer className="mt-2 text-sm text-muted-foreground" lang="nl">
            Alrie V., Google-review, december 2026
          </footer>
        </blockquote>
        <p>
          <Link to="/uitgevoerde-klussen" className={link}>
            Bekijk meer uitgevoerde klussen
          </Link>
          .
        </p>

        <h2>Is ook uw groepenkast verouderd?</h2>
        <p>
          Slechte aarding en een oude stoppenkast gaan vaak samen. Een aardlekschakelaar beschermt u
          beter als ook de aarding klopt. Lees meer over{" "}
          <Link to="/groepenkast-amsterdam" className={link}>
            uw groepenkast vervangen
          </Link>{" "}
          of over{" "}
          <Link to="/stroomstoring-amsterdam" className={link}>
            stroomstoringen
          </Link>
          .
        </p>

        <NeighborhoodLinks
          title="Elektricien voor aarding in uw wijk"
          intro="Kies uw wijk voor lokale informatie."
          includeEmergency={false}
        />
      </Prose>
    </ServicePage>
  );
}
