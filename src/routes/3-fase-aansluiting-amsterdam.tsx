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
import {
  eurNl,
  fromNl,
  rangeNl,
  prices,
  vatConsumerNoteNl,
} from "@/lib/pricing";
import { NeighborhoodLinks } from "@/components/neighborhood-links";
import { priceProcessFaqs } from "@/data/service-faqs";

const path = "/3-fase-aansluiting-amsterdam";

const faqs = [
  {
    q: "Wat kost een 3-fase aansluiting in Amsterdam?",
    a: `Het aanpassen van uw meterkast voor 3-fase (krachtstroom) start ${fromNl(prices.groepenkast3Phase)} inclusief materiaal, afhankelijk van de staat van uw huidige groepenkast. Daarnaast vraagt u bij netbeheerder Liander de verzwaring van de hoofdaansluiting aan — die kosten betaalt u rechtstreeks aan Liander. U ontvangt van ons altijd eerst een vaste prijs. ${vatConsumerNoteNl}`,
  },
  {
    q: "Wat is het verschil tussen 1-fase en 3-fase aansluiting?",
    a: "Bij een 1-fase aansluiting komt alle stroom via één fase (meestal 35 of 40 ampère) uw woning binnen. Bij 3-fase krachtstroom komt de stroom via drie fasen van 25 ampère binnen — samen goed voor aanzienlijk meer vermogen, nodig voor inductiekoken, een laadpaal of een warmtepomp.",
  },
  {
    q: "Wie regelt de verzwaring: de elektricien of de netbeheerder?",
    a: "Beiden hebben een eigen rol. De netbeheerder (in Amsterdam: Liander) verzwaart de hoofdaansluiting in uw meterkast van bijvoorbeeld 1×35A naar 3×25A en plaatst eventueel een nieuwe meter. Wij als elektricien maken eerst uw groepenkast geschikt: er moet een 4-polige hoofdschakelaar voor 3-fase in zitten voordat Liander kan verzwaren. Wij helpen u ook met de aanvraag en stemmen de planning af.",
  },
  {
    q: "Heb ik 3-fase nodig voor een inductiekookplaat?",
    a: "Meestal niet per se — een 2-fase kookgroep (2×16A) volstaat voor de meeste inductieplaten. Maar combineert u inductie met een laadpaal, warmtepomp of jacuzzi, dan is een echte 3-fase aansluiting de duurzame keuze. Wij rekenen uw totale verbruik voor u door.",
  },
  {
    q: "Hoe lang duurt de ombouw naar 3-fase krachtstroom?",
    a: "Voor de ombouw van de groepenkast trekken we een halve dag uit. De stroom is er hooguit twee uur af. De verzwaring door Liander heeft een eigen planning (vaak enkele weken wachttijd). Begin daarom op tijd en stuur ons eerst een foto van uw meterkast. De groepenkast moet namelijk geschikt zijn voor 3-fase voordat Liander kan verzwaren.",
  },
  {
    q: "Moet mijn hele groepenkast vervangen worden voor 3-fase?",
    a: "Niet altijd. Liander vraagt om een 4-polige hoofdschakelaar die geschikt is voor 3-fase. Soms is het genoeg om alleen de hoofdschakelaar te vervangen. Is de groepenkast oud of alleen geschikt voor 1-fase, dan is een nieuwe kast vaak verstandiger. Met een foto van uw meterkast kunnen we dat meestal al op afstand zien.",
  },
  ...priceProcessFaqs.nl.drieFase,
];

const priceRows: PriceRow[] = [
  {
    title: "Meterkast-check & advies",
    price: eurNl(prices.hourly),
    unit: "1 uur, incl. inspectie & adviesrapport",
    points: ["Capaciteitsberekening", "Advies 1-fase vs 3-fase", "Vaste prijs voor vervolgwerk"],
  },
  {
    title: "Ombouw groepenkast naar 3-fase",
    price: fromNl(prices.groepenkast3Phase),
    unit: "incl. materiaal & montage",
    points: ["3-fase hoofdschakelaar", "Aardlekschakelaars per fase", "NEN 1010 oplevering"],
    featured: true,
  },
  {
    title: "Kookgroep of laadgroep erbij",
    price: fromNl(prices.laadpaalExtraGroupFrom),
    unit: "extra groep in bestaande meterkast",
    points: ["Voor inductie of laadpaal", "Direct meegenomen bij ombouw", "Garantie op arbeid"],
  },
];

export const Route = createFileRoute("/3-fase-aansluiting-amsterdam")({
  head: () => ({
    meta: pageMeta({
      title: "3-Fase Aansluiting Amsterdam | Krachtstroom | VoltFix",
      description:
        `3-fase aansluiting (krachtstroom) laten aanleggen in Amsterdam. 3-fase groepenkast ${fromNl(prices.groepenkast3Phase)}, afstemming met Liander, NEN 1010.`,
      path,
      ogTitle: "3-Fase Aansluiting Amsterdam | VoltFix",
      ogDescription:
        "Van 1-fase naar 3-fase krachtstroom: groepenkast-ombouw, vaste prijs en hulp bij de aanvraag bij Liander.",
      ogImage: absoluteUrl(heroImg.url),
    }),
    links: [{ rel: "canonical", href: absoluteUrl(path) }, ...altLinks(path)],
    scripts: [
      ldScript(
        serviceSchema({
          name: "3-fase aansluiting Amsterdam",
          description:
            "Aanleggen en ombouwen van 3-fase krachtstroom-aansluitingen in Amsterdam, inclusief groepenkast-aanpassing en afstemming met de netbeheerder.",
          path,
        }),
      ),
      ldScript(faqSchema(faqs, "nl", path)),
      ldScript(
        breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "3-fase aansluiting Amsterdam", path },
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
      eyebrow="Krachtstroom / 3-fase"
      title="3-fase aansluiting in Amsterdam"
      intro="Inductiekoken, een laadpaal of warmtepomp, maar uw aansluiting is 1-fase? VoltFix bouwt uw groepenkast in Amsterdam om naar 3-fase krachtstroom — met vaste prijs vooraf en hulp bij de aanvraag bij netbeheerder Liander."
      image={heroImg.url}
      imageAlt="Moderne 3-fase groepenkast geïnstalleerd door VoltFix in Amsterdam"
      whatsappMessage="Hallo VoltFix, ik wil mijn aansluiting in Amsterdam laten verzwaren naar 3-fase krachtstroom."
      faqs={faqs}
      priceRows={priceRows}
      priceTitle="Prijsindicatie 3-fase aansluiting"
      priceIntro="Richtprijzen voor de ombouw naar 3-fase krachtstroom in Amsterdam. De verzwaring van de hoofdaansluiting voert netbeheerder Liander uit; die kosten vallen buiten onze prijzen."
    >
      <Prose>
        <p>
          Steeds meer Amsterdamse woningen hebben een <strong>3-fase aansluiting</strong> (ook wel
          krachtstroom genoemd) nodig. Een inductiekookplaat, een{" "}
          <Link to="/laadpaal-amsterdam" className="font-medium text-primary underline underline-offset-4">
            laadpaal
          </Link>
          , een warmtepomp of airco vragen samen meer vermogen dan een klassieke 1-fase aansluiting
          van 35 of 40 ampère kan leveren. VoltFix verzorgt de complete ombouw van uw{" "}
          <Link to="/groepenkast-amsterdam" className="font-medium text-primary underline underline-offset-4">
            groepenkast
          </Link>{" "}
          naar 3-fase, veilig en volgens NEN 1010.
        </p>

        <h2>Wanneer heeft u 3-fase krachtstroom nodig?</h2>
        <ul>
          <li>
            <strong>Inductiekookplaat of fornuis</strong> — een kookgroep of{" "}
            <Link to="/perilex-amsterdam" className="font-medium text-primary underline underline-offset-4">
              perilex-aansluiting
            </Link>{" "}
            werkt het betrouwbaarst op een ruime aansluiting.
          </li>
          <li>
            <strong>Laadpaal thuis</strong> — snelladen met 11 kW of 22 kW vereist 3-fase.
          </li>
          <li>
            <strong>Warmtepomp of elektrische cv</strong> — piekverbruik vraagt extra capaciteit.
          </li>
          <li>
            <strong>Zonnepanelen met hoog vermogen</strong> — teruglevering over drie fasen
            voorkomt overbelasting van één fase.
          </li>
          <li>
            <strong>Zakelijk gebruik</strong> — ovens, machines of meerdere werkplekken in een
            atelier of horecagelegenheid.
          </li>
        </ul>

        <h2>3-fase aansluiting aanvragen: wat doet Liander, wat doet de elektricien</h2>
        <p>
          Een 3-fase aansluiting bestaat uit twee delen met elk een eigen partij. Dat gaat in de
          communicatie vaak mis, dus hier staat het naast elkaar.
        </p>
        <ul>
          <li>
            <strong>Liander (netbeheerder in Amsterdam)</strong> — alles tot en met de
            hoofdaansluiting en de meter: het verzwaren naar bijvoorbeeld 3×25A of 3×35A en het plaatsen of
            omruilen van de meter. De verzwaring vraagt u bij Liander aan; Liander heeft een eigen
            planning.
          </li>
          <li>
            <strong>VoltFix (elektricien)</strong> — alles ná de meter: de ombouw van uw
            groepenkast met een 4-polige hoofdschakelaar voor 3-fase, aardlekschakelaars per fase, een logische
            groepsindeling, doormeten en opleveren volgens NEN 1010.
          </li>
        </ul>
        <p>
          <strong>De juiste volgorde:</strong> eerst bepalen we welke aansluiting u nodig heeft,
          bijvoorbeeld 3×25A of 3×35A. Daarna maken we uw groepenkast geschikt. Liander vraagt om
          een 4-polige hoofdschakelaar voor 3-fase. Pas dan kan Liander verzwaren.
        </p>
        <p>
          Soms is een nieuwe hoofdschakelaar genoeg. Is uw groepenkast oud of alleen geschikt voor
          1-fase? Dan is het vaak verstandiger om de hele kast te vervangen. Met een foto van uw
          meterkast kunnen we dat meestal al op afstand zien. De verzegeling van de
          hoofdaansluiting blijft dicht; daar werkt alleen de netbeheerder aan.
        </p>

        <h2>Hulp bij uw aanvraag bij Liander</h2>
        <p>
          De verzwaring zelf doet alleen Liander. Wij voeren die niet uit en hebben geen invloed
          op de planning. Wel kennen we het proces goed, omdat we ook ander werk voor de
          netbeheerder doen. Die vakkennis gebruiken we om u te helpen met de aanvraag via
          mijnaansluiting.nl, met de juiste gegevens en foto's. Een aanvraag die meteen compleet
          is, scheelt vaak wachttijd.
        </p>
        <p>
          <strong>Hoe lang duurt een verzwaring?</strong> Dat verschilt per straat. Liander
          berekent eerst of het net de zwaardere aansluiting aankan. Soms is de kabel in de straat
          geschikt en gaat het snel. Soms moet de netbeheerder meer werk doen en duurt het langer.
          Bij een klant in Amsterdam-West was het binnen twee weken geregeld. Dat is een voorbeeld,
          geen garantie.{" "}
          <Link
            to="/uitgevoerde-klussen"
            hash="laadpaal-3-fase"
            className="font-medium text-primary underline underline-offset-4"
          >
            Bekijk deze klus
          </Link>
          .
        </p>
        <p>
          We vervangen niet alleen uw groepenkast, maar denken ook mee over later. Wilt u misschien
          nog een laadpaal, inductie of een warmtepomp? Dan houden we daar nu al ruimte voor vrij.
        </p>

        <p>
          Alles over de aanvraag, kosten en wachttijd leest u in onze gids{" "}
          <Link
            to="/aansluiting-verzwaren-liander"
            className="font-medium text-primary underline underline-offset-4"
          >
            Aansluiting verzwaren bij Liander
          </Link>
          .
        </p>

        <h2>Wat kost een 3-fase aansluiting</h2>
        <ul>
          <li>
            <strong>Meterkast-check en advies</strong> — {eurNl(prices.hourly)}.
          </li>
          <li>
            <strong>Ombouw van de groepenkast naar 3-fase</strong> —{" "}
            {fromNl(prices.groepenkast3Phase)}, incl. materiaal en montage.
          </li>
          <li>
            <strong>Extra groep voor kookplaat of laadpaal</strong> —{" "}
            {fromNl(prices.laadpaalExtraGroupFrom)}.
          </li>
          <li>
            <strong>Nieuwe bekabeling, verplaatsing of bouwkundig werk</strong> — op offerte.
          </li>
          <li>
            <strong>Verzwaring van de hoofdaansluiting</strong> — kosten van de netbeheerder. Die
            betaalt u rechtstreeks aan Liander en vallen buiten onze prijs.
          </li>
        </ul>
        <p>{vatConsumerNoteNl} U krijgt altijd eerst een vaste prijs.</p>

        <h2>Zo verloopt de ombouw naar <span className="whitespace-nowrap">3-fase</span></h2>
        <ul>
          <li>U stuurt een foto van uw meterkast en vertelt wat u wilt aansluiten.</li>
          <li>We adviseren welke aansluiting past en of alleen de hoofdschakelaar of de hele groepenkast moet worden vervangen.</li>
          <li>U ontvangt een vaste prijs voor ons werk.</li>
          <li>We maken de groepenkast geschikt voor 3-fase, meestal binnen een halve dag, en meten alles door volgens NEN 1010.</li>
          <li>We helpen u met de aanvraag bij Liander, met de juiste gegevens en foto's.</li>
          <li>Liander verzwaart de aansluiting. Hoe lang dat duurt, verschilt per straat.</li>
        </ul>

        <PracticeCase id="groepenkast-3-fase" />

        <h2>Veelvoorkomende situaties in Amsterdam</h2>
        <p>
          In oudere Amsterdamse panden — denk aan De Pijp, Oud-West of de grachtengordel — zien we
          vaak nog 1-fase aansluitingen met volle of verouderde groepenkasten. Juist daar combineren
          bewoners inductiekoken met een vaatwasser, droger en steeds vaker een laadpaal. Een
          3-fase ombouw is dan geen luxe maar de logische basis voor een woning die klaar is voor
          de toekomst. Wilt u eerst weten wat uw installatie aankan? Plan dan een{" "}
          <strong>meterkast-check</strong>: wij beoordelen de aansluiting en adviseren of 3-fase
          nodig is, of dat een gerichte uitbreiding met een extra groep volstaat.
        </p>
        <p>
          Heeft u vragen over uw situatie? Neem contact op met onze{" "}
          <Link to="/elektricien-amsterdam" className="font-medium text-primary underline underline-offset-4">
            elektricien in Amsterdam
          </Link>{" "}
          — u ontvangt vrijblijvend advies en een vaste prijs.
        </p>

        <NeighborhoodLinks
          title="3-fase aansluiting per wijk in Amsterdam"
          intro="Kies uw wijk voor lokale service bij de ombouw naar 3-fase krachtstroom."
          includeEmergency={false}
        />
      </Prose>
    </ServicePage>
  );
}
