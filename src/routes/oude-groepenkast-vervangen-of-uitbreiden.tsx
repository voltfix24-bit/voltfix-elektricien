import { createFileRoute, Link } from "@tanstack/react-router";

import { ServicePage } from "@/components/service-page";
import { Prose } from "@/components/prose";
import { GuideLinks } from "@/components/guide-links";
import { Table } from "@/components/upgrade-guide-parts";
import { absoluteUrl, altLinks, breadcrumbSchema, faqSchema, ldScript, pageMeta } from "@/lib/seo";
import { eurNl, fromNl, prices } from "@/lib/pricing";

const path = "/oude-groepenkast-vervangen-of-uitbreiden";
const photo = "/images/work/groepenkast-oude-meterkast-west-800.webp";
const link = "font-medium text-primary underline underline-offset-4";

// Vakkennis en eigen praktijkcijfers van de eigenaar (26-12-2026). De 10 jaar
// ABB-garantie is gecontroleerd in de garantiebepaling Hafonorm per 1-1-2025.
const faqs = [
  {
    q: "Is een oude stoppenkast gevaarlijk?",
    a: "Niet altijd. Zonder aardlekbeveiliging bent u wel slechter beschermd tegen een schok. Laat de kast in elk geval nakijken als u er iets op wilt uitbreiden. Ruikt u schroeilucht, of is de kast warm of verkleurd? Bel dan meteen een elektricien.",
  },
  {
    q: "Moet alle bedrading vervangen worden bij een nieuwe groepenkast?",
    a: "Nee. In ongeveer 4 van de 10 klussen vervangen wij ook bedrading. Vaak is de bestaande bedrading nog goed genoeg. We meten dat vooraf.",
  },
  {
    q: "Waarom schakelt een nieuwe groepenkast soms meteen uit?",
    a: "De nieuwe beveiliging vindt dan een fout die er al zat. Meestal gaat het om lekstroom die de oude kast niet opmerkte. Wij zien dit in ongeveer 15% van de gevallen.",
  },
  {
    q: "Past een nieuwe groepenkast in mijn kleine meterkast?",
    a: "Bijna altijd. In heel oude woningen wijken de maten soms af. Dan zoeken we een passende oplossing.",
  },
  {
    q: "Hoe lang zit ik zonder stroom?",
    a: "Bij een standaard vervanging hooguit twee uur. We trekken een halve dag uit voor het werk. Zit alles mee, dan zijn we in twee tot drie uur klaar.",
  },
  {
    q: "Van wie is de stijgleiding in mijn trappenhuis?",
    a: "De kabel tot aan uw elektrameter is van de netbeheerder. In Amsterdam is dat Liander. Kabels na de meter zijn van de eigenaar, de verhuurder of de VvE.",
  },
];

export const Route = createFileRoute("/oude-groepenkast-vervangen-of-uitbreiden")({
  head: () => ({
    meta: pageMeta({
      title: "Oude groepenkast: vervangen of uitbreiden? | VoltFix",
      description:
        "Oude groepenkast of stoppenkast in Amsterdam? Lees wanneer uitbreiden kan, wanneer vervangen slimmer is en wat wij per stadsdeel tegenkomen.",
      path,
      ogImage: absoluteUrl(photo),
    }),
    links: [{ rel: "canonical", href: absoluteUrl(path) }, ...altLinks(path)],
    scripts: [
      ldScript(faqSchema(faqs, "nl", path)),
      ldScript(
        breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Groepenkast Amsterdam", path: "/groepenkast-amsterdam" },
          { name: "Oude groepenkast: vervangen of uitbreiden", path },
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
      eyebrow="Gids · Groepenkast"
      title="Oude groepenkast: vervangen of uitbreiden?"
      intro="Woont u in een ouder huis in Amsterdam? Hier leest u wanneer uitbreiden kan, wanneer vervangen slimmer is en wat wij per stadsdeel tegenkomen."
      image={photo}
      imageAlt="Nieuwe groepenkast in een oude meterkast in Amsterdam-West, geplaatst door VoltFix"
      whatsappMessage="Hallo VoltFix, ik heb een oude groepenkast. Ik stuur een foto van mijn meterkast mee."
      faqs={faqs}
    >
      <Prose>
        <h2>In het kort</h2>
        <ul>
          <li><strong>Uitbreiden kan</strong> als uw kast goed is, er ruimte is en de bedrading het aankan.</li>
          <li><strong>Vervangen is vaak slimmer</strong> als de kast oud is of als u later meer wilt aansluiten.</li>
          <li><strong>Aarding is het grootste aandachtspunt.</strong> In 65% van de woningen waar wij komen, hebben niet alle groepen aarding.</li>
          <li><strong>U zit hooguit twee uur zonder stroom</strong> bij een standaard vervanging.</li>
        </ul>

        <h2>Hoe zie ik dat mijn groepenkast verouderd is?</h2>
        <p>Let op deze punten. Kijk alleen en raak niets aan.</p>
        <ul>
          <li>Er zit geen hoofdschakelaar in de kast.</li>
          <li>Er zitten gaten in de kast of u ziet blank metaal.</li>
          <li>Er zitten nog stoppen in.</li>
          <li>U ziet geen testknop. Dan heeft u waarschijnlijk geen aardlekbeveiliging.</li>
          <li>Er zijn maar een paar groepen.</li>
        </ul>
        <p>
          Kunt u bij blank metaal komen, ruikt u schroeilucht of is de kast warm? Blijf er dan vanaf
          en bel meteen: <a href="tel:+31683830670" className={link}>06 83 83 06 70</a>.
        </p>

        <h2>Uitbreiden of vervangen?</h2>
        <Table
          head={["", "Uitbreiden", "Vervangen"]}
          rows={[
            ["Wanneer", "De kast is goed en heeft vrije groepen, of er is ruimte naast de kast", "De kast is oud, vol of past niet meer bij uw gebruik"],
            ["Voordeel", "Vaak goedkoper", "Alle beveiliging is nieuw en op elkaar afgestemd"],
            ["Nadeel", "Kan niet altijd, en soms maar één keer", "Hogere kosten vooraf"],
            ["Later meer aansluiten", "Beperkt", "We houden ruimte vrij"],
            ["Garantie van de fabrikant", "Niet op de hele kast", "Bij ABB Hafonorm 10 jaar"],
          ]}
        />
        <p>
          Uitbreiden kan op vrije plekken in de kast, met de juiste aardlekbeveiliging. Soms plaatsen we
          een klein kastje ernaast. We gebruiken dan bij voorkeur hetzelfde merk.
        </p>
        <p>
          Steeds een klein stukje erbij plakken is meestal niet handig. Neemt u meer of zwaardere
          apparaten, dan maken we liever één plan. Als beide kunnen, geven we u <strong>twee prijzen</strong>:
          één voor uitbreiden en één voor vervangen.
        </p>

        <h2>Wat komen wij tegen in oude Amsterdamse huizen?</h2>
        <Table
          head={["Uit onze praktijk", "Hoe vaak"]}
          rows={[
            ["Niet alle groepen hebben aarding", "65%"],
            ["We vervangen ook bedrading", "4 van de 10 klussen"],
            ["De nieuwe beveiliging vindt een oude fout", "15%"],
            ["Oude jutebedrading in stalen buizen", "5%"],
          ]}
        />

        <h3>Aarding alleen in de keuken en badkamer</h3>
        <p>
          Vroeger kregen vaak alleen de ruimtes met water aarding. De woonkamer en slaapkamers kregen die
          niet. We zien dit in heel Amsterdam en ook in Amstelveen, Diemen en Zaandam.
        </p>
        <p>
          Vaak kunnen we een aarddraad bij de bestaande bedrading trekken. Dat is maatwerk, want een kabel
          loopt soms langs drie of vier andere punten. Er moeten dan ook geaarde stopcontacten komen.
        </p>

        <h3>Aarding die is verdwenen na een verbouwing</h3>
        <p>
          In portiekwoningen loopt de aarding vaak van beneden naar boven, langs alle meterkasten. Wordt de
          begane grond gestript, dan verdwijnt soms ook de aarding van de buren erboven. Dit komen we nog
          echt vaak tegen. Bekijk dit samen met uw buren of de VvE. Lees ook onze uitleg over{" "}
          <Link to="/aarding-amsterdam" className={link}>aarding in Amsterdam</Link>.
        </p>

        <h3>Moet de bedrading eruit?</h3>
        <p>
          Meestal niet helemaal. Veel woningen hebben al bedrading van 2,5 mm². We raden vervangen aan bij:
        </p>
        <ul>
          <li>oude bedrading met jute in stalen buizen, vooral in grachtenpanden die nog niet zijn gerenoveerd;</li>
          <li>zware apparaten, zoals een warmtepomp, sauna of jacuzzi;</li>
          <li>een volledige renovatie.</li>
        </ul>

        <h3>Andere kleuren draad</h3>
        <p>
          In oude huizen was groen vaak de fase en rood de nul. Grijs werd vaak gebruikt voor aarding. Dat
          hoeft geen probleem te zijn. Het maakt zelf klussen wel gevaarlijk, want nu betekenen de kleuren iets
          anders.
        </p>

        <h3>Een nieuwe kast die meteen uitschakelt</h3>
        <p>
          In ongeveer 15% van de gevallen vindt de nieuwe beveiliging een fout die er al zat. Meestal is dat
          lekstroom. De oude kast merkte die niet op. Dat is vervelend, maar het laat ook zien dat de nieuwe
          kast zijn werk doet.
        </p>

        <h2>Wat zien wij per stadsdeel?</h2>
        <Table
          head={["Stadsdeel", "Wat wij vaak zien"]}
          rows={[
            ["Centrum", "Oude installaties, soms nog met jute en stalen buizen. Panden worden vaak gesplitst en hebben dan meerdere groepenkasten nodig."],
            ["West", "Veel kleinere portiekwoningen, soms met maar twee groepen. Woningen worden samengevoegd of juist gesplitst."],
            ["Zuid", "Ook hier samengevoegde en gesplitste woningen."],
            ["Oost", "Hoe dichter bij het centrum, hoe ouder de installatie. Vaak alleen aarding op de groepen met water."],
            ["IJburg", "Vooral nieuwbouw. De vraag is vaak 3-fase voor een laadpaal of warmtepomp."],
            ["Noord", "Meterkasten met genoeg ruimte en veel laagbouw. In nieuwbouw vaak de vraag om op 3-fase te koken."],
          ]}
        />
        <p>
          Wilt u naar 3-fase? Lees dan eerst onze gids{" "}
          <Link to="/aansluiting-verzwaren-liander" className={link}>Aansluiting verzwaren bij Liander</Link>.
        </p>

        <h2>Wat kost een nieuwe groepenkast?</h2>
        <p>
          Bij ons {fromNl(prices.groepenkast1Phase)} voor 1-fase en {fromNl(prices.groepenkast3Phase)} voor
          3-fase, inclusief btw, materiaal en montage. Deze dingen maken het duurder:
        </p>
        <ul>
          <li>extra groepen;</li>
          <li>een krachtgroep of zwaardere beveiliging;</li>
          <li>extra onderdelen, zoals een beltrafo.</li>
        </ul>
        <p>
          <strong>U weet vooraf wat het kost.</strong> Duurt het werk langer, dan betaalt u niet meer. Is er ook
          ander werk nodig, zoals aarding of bedrading? Dan bekijken we samen met u hoe we het kunnen oplossen
          en krijgt u daar eerst een aparte prijs voor. Voor dat meekijken betaalt u niets, want we zijn er al.
          Alle prijzen staan op onze pagina{" "}
          <Link to="/groepenkast-amsterdam" className={link}>groepenkast vervangen in Amsterdam</Link>.
        </p>

        <h2>Waar moet ik op letten bij een goedkope offerte?</h2>
        <ul>
          <li><strong>Het merk.</strong> Vraag welk merk u krijgt. Wij gebruiken alleen ABB, Hager, Eaton en AEG.</li>
          <li><strong>Meerwerk.</strong> Vraag wat er niet in de prijs zit. Soms wordt een achterplaat apart gerekend, terwijl die bij het werk hoort.</li>
          <li><strong>Advies.</strong> Vraag of er is gekeken naar wat u later wilt aansluiten.</li>
          <li><strong>Metingen.</strong> Vraag of alle groepen na afloop worden doorgemeten.</li>
        </ul>

        <h2>Twijfelt u over uw groepenkast?</h2>
        <p>
          Stuur ons een foto van uw meterkast. Open alleen het deurtje en schroef niets los. We laten u weten of
          uitbreiden kan of dat vervangen verstandiger is.
        </p>
        <p>
          Moeten we speciaal langskomen voor een schouw? Dan kost dat {eurNl(prices.groepenkastSurvey)}. Dat
          bedrag trekken we af van de prijs als u akkoord gaat. <strong>Zijn we al bij u aan het werk?</strong>{" "}
          Dan kijken we gratis mee naar ander werk.
        </p>
      </Prose>
      <GuideLinks currentPath={path} className="mt-14" />
    </ServicePage>
  );
}
