import { SparkyBlok } from "@/components/sparky-site/blok";
import { createFileRoute, Link } from "@tanstack/react-router";

import heroImg from "@/assets/voltfix-storing-scene.webp.asset.json";
import { PracticeCase } from "@/components/practice-case";
import { AdsHeroBlock } from "@/components/ads-hero-block";
import { ServicePage } from "@/components/service-page";
import { Prose } from "@/components/prose";
import { NeighborhoodLinks } from "@/components/neighborhood-links";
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

const path = "/stroomstoring-amsterdam";

const faqs = [
  {
    q: "Wat moet ik doen bij een stroomstoring in Amsterdam?",
    a: (
      <>
        Ziet u rook of vonken bij de meterkast, of ruikt u brandlucht? Houd afstand en raak de
        meterkast en hoofdschakelaar niet aan. Ga bij brand of direct gevaar naar een veilige plek
        en bel direct{" "}
        <a href="tel:112" className="font-medium text-primary hover:underline">
          112
        </a>
        . Bij acuut onveilige schade aan de meter of aansluiting, zonder brand of direct
        levensgevaar, belt u Liander op{" "}
        <a href="tel:08009009" className="whitespace-nowrap font-medium text-primary hover:underline">
          0800 9009
        </a>
        . Alleen als er geen gevaarsignalen zijn: controleer of alleen uw woning of de hele straat
        zonder stroom zit en kijk in de meterkast of een aardlekschakelaar of groep is
        uitgeschakeld. Lukt het niet om de stroom veilig terug te krijgen,{" "}
        <Link to="/spoed-elektricien-amsterdam" className="font-medium text-primary hover:underline">
          bel direct onze spoed elektricien
        </Link>{" "}
        of vraag via WhatsApp een{" "}
        <Link to="/contact" hash="offerte" className="font-medium text-primary hover:underline">
          gratis offerte
        </Link>{" "}
        aan.
      </>
    ),
  },
  {
    q: "Hoe weet ik of de storing bij mij of bij de netbeheerder ligt?",
    a: (
      <>
        Zit de hele straat zonder stroom, dan ligt het waarschijnlijk bij netbeheerder Liander. Is
        alleen uw woning getroffen, dan kan de oorzaak in uw eigen installatie zitten óf bij de
        individuele aansluiting of hoofdzekering van Liander. Open nooit de verzegeling en bel bij
        vermoeden van een defecte hoofdzekering Liander op{" "}
        <a href="tel:08009009" className="whitespace-nowrap font-medium text-primary hover:underline">
          0800 9009
        </a>
        . In een veilige situatie kan onze{" "}
        <Link to="/spoed-elektricien-amsterdam" className="font-medium text-primary hover:underline">
          24/7 spoedservice in Amsterdam
        </Link>{" "}
        uw eigen installatie beoordelen.
      </>
    ),
  },
  {
    q: "Hoe los ik een kortsluiting op?",
    a: (
      <>
        Schakel de doorgeslagen groep uit, trek alle apparaten van die groep los en schakel de groep
        weer in. Slaat hij opnieuw door, dan is er een defect in de installatie of een apparaat. Bel
        dan een{" "}
        <Link to="/spoed-elektricien-amsterdam" className="font-medium text-primary hover:underline">
          spoed elektricien
        </Link>{" "}
        om het veilig op te sporen.
      </>
    ),
  },
  {
    q: "Waarom slaat mijn aardlekschakelaar steeds door?",
    a: (
      <>
        Een aardlekschakelaar die telkens uitschakelt duidt op een lekstroom, vaak door een defect
        apparaat, vocht of beschadigde bedrading. Wij sporen de oorzaak gericht op en verhelpen het
        probleem. Slaat hij regelmatig door? Dan adviseren we ook of uw{" "}
        <Link to="/groepenkast-amsterdam" className="font-medium text-primary hover:underline">
          groepenkast vervangen of uitgebreid
        </Link>{" "}
        moet worden.
      </>
    ),
  },
  {
    q: "Is een stroomstoring gevaarlijk?",
    a: (
      <>
        Een storing zelf is vaak vooral vervelend, maar oorzaken als oververhitte bedrading, vonken of
        brandlucht zijn wel degelijk gevaarlijk. Houd bij rook, vonken of brandlucht bij de
        meterkast afstand en raak de meterkast en hoofdschakelaar niet aan. Ga bij brand of direct
        gevaar naar een veilige plek en bel direct{" "}
        <a href="tel:112" className="font-medium text-primary hover:underline">
          112
        </a>
        . Bel bij acuut onveilige schade aan de meter of aansluiting, zonder brand of direct
        levensgevaar, Liander op{" "}
        <a href="tel:08009009" className="whitespace-nowrap font-medium text-primary hover:underline">
          0800 9009
        </a>
        .
      </>
    ),
  },
  {
    q: "Kunnen jullie 's avonds bij een stroomstoring komen?",
    a: (
      <>
        Ja, onze{" "}
        <Link to="/spoed-elektricien-amsterdam" className="font-medium text-primary hover:underline">
          storingsdienst is 24/7 bereikbaar
        </Link>
        . Ook 's avonds, in het weekend en op feestdagen komen we snel naar u toe in Amsterdam.
      </>
    ),
  },
  {
    q: "Wat kost het oplossen van een stroomstoring?",
    a: (
      <>
        U betaalt een vast all-in tarief voor het eerste uur, inclusief btw en voorrijden.
        Daarna rekenen we per 15 minuten. Voor exacte tarieven en een vrijblijvende prijsafspraak kunt
        u een{" "}
        <Link to="/contact" hash="offerte" className="font-medium text-primary hover:underline">
          offerte aanvragen
        </Link>
        .
      </>
    ),
  },
  ...priceProcessFaqs.nl.stroomstoring,
];

export const Route = createFileRoute("/stroomstoring-amsterdam")({
  head: () => ({
    meta: pageMeta({
      title: "Stroomstoring Amsterdam | Kortsluiting Oplossen | VoltFix",
      description:
        "Stroomstoring in Amsterdam? VoltFix lost kortsluiting, stroomuitval en doorslaande groepen snel op. 24/7 storingsdienst, vaste prijs vooraf.",
      path: path,
      ogTitle: "Stroomstoring Amsterdam | VoltFix",
      ogDescription:
        "Kortsluiting en stroomuitval snel opgelost. 24/7 storingsdienst in Amsterdam.",
    }),
    links: [{ rel: "canonical", href: absoluteUrl(path) }, { rel: "preload", as: "image", href: heroImg.url, fetchpriority: "high" }, ...altLinks(path)],
    scripts: [
      ldScript(
        serviceSchema({
          name: "Stroomstoring oplossen Amsterdam",
          description:
            "Opsporen en verhelpen van stroomstoringen, kortsluiting en stroomuitval in Amsterdam. 24/7 storingsdienst.",
          path,
        }),
      ),
      ldScript(faqSchema(faqs, "nl", path)),
      ldScript(ratesSchema(path)),
      ldScript(warrantySchema(path)),
      ldScript(
        breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Stroomstoring Amsterdam", path },
        ]),
      ),
    ],
  }),
  component: Page,
});

function Page() {
  return (
    <ServicePage reviewCategory="stroomstoring"
      path={path}
      eyebrow="Kortsluiting & stroomuitval"
      title="Stroomstoring of kortsluiting in Amsterdam?"
      intro="Groep valt uit of aardlek springt eruit? 24/7 bereikbaar en bij spoed binnen 1 uur ter plaatse. Hele straat zonder stroom? Eerst Liander."
      heroExtra={<AdsHeroBlock extraTrust="Wij zoeken de oorzaak op" />}
      image={heroImg.url}
      imageAlt="Elektricien van VoltFix onderzoekt een stroomstoring in de meterkast van een woning in Amsterdam"
      whatsappMessage="Hallo VoltFix, ik heb een stroomstoring in Amsterdam, kunnen jullie helpen?"
      faqs={faqs}
      beforeContent={
        <>
        <section
          aria-label="Veiligheidsinstructie bij stroomstoring"
          className="border-b border-destructive/30 bg-destructive/5"
        >
          <div className="mx-auto max-w-6xl px-4 py-6">
            <div className="rounded-xl border border-destructive/40 bg-background p-5 shadow-sm">
              <h2 className="text-lg font-bold text-destructive-ink">
                Eerst controleren op gevaar — vóór u iets doet
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-foreground">
                Ziet u <strong>rook of vonken</strong> bij de meterkast, of ruikt u{" "}
                <strong>brandlucht</strong>? Houd afstand en raak de meterkast en hoofdschakelaar
                niet aan.
              </p>
              <ul className="mt-3 space-y-2 text-sm leading-relaxed text-foreground">
                <li>
                  <strong>Brand of direct gevaar:</strong> ga naar een veilige plek en bel direct{" "}
                  <a
                    href="tel:112"
                    className="whitespace-nowrap font-semibold text-destructive-ink underline underline-offset-4"
                  >
                    112
                  </a>
                  .
                </li>
                <li>
                  <strong>
                    Acuut onveilige schade aan meter of aansluiting, zonder brand of direct
                    levensgevaar:
                  </strong>{" "}
                  bel netbeheerder Liander op{" "}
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
                Doe de gewone controles hieronder alleen als er geen gevaarsignalen zijn en raak
                nooit beschadigde of blootliggende bedrading aan.
              </p>
            </div>
          </div>
        </section>
          <SparkyBlok plek="storing" taal="nl" />
        </>
      }
    >
      <Prose>
        <p>
          Een stroomstoring is meer dan alleen ongemak: de koelkast valt uit, het internet ligt
          eruit en in het donker wordt elke handeling lastig. Soms is het een simpele doorgeslagen
          groep, soms een serieus defect in de installatie.{" "}
          <strong>VoltFix lost stroomstoringen in Amsterdam snel en veilig op</strong> en legt u
          precies uit wat er aan de hand was. Dag en nacht bereikbaar, zodat u niet lang in het
          donker zit.
        </p>

        <h2>Wat is een stroomstoring precies?</h2>
        <p>
          Bij een stroomstoring valt de elektriciteit geheel of gedeeltelijk weg. Dat kan
          verschillende oorzaken hebben. Een <strong>kortsluiting</strong> ontstaat als twee draden
          ongewenst contact maken, waardoor er een veel te grote stroom gaat lopen en de beveiliging
          ingrijpt. <strong>Overbelasting</strong> treedt op als er te veel apparaten tegelijk op
          één groep zijn aangesloten. En een <strong>lekstroom</strong> zorgt ervoor dat de
          aardlekschakelaar uitschakelt om u te beschermen tegen elektrocutie.
        </p>

        <h2>Ligt het aan u of aan de netbeheerder?</h2>
        <p>
          De eerste belangrijke vraag bij een stroomstoring: zit alleen uw woning zonder stroom, of
          de hele straat? Kijk of bij de buren het licht nog brandt of of de straatverlichting nog
          werkt. Is de hele omgeving getroffen, dan ligt de storing waarschijnlijk bij de
          netbeheerder (Liander) en kunt u dit melden via{" "}
          <a href="tel:08009009" className="whitespace-nowrap font-medium text-primary underline underline-offset-4">
            0800 9009
          </a>
          . Zit alleen uw woning zonder stroom, dan kan de oorzaak in uw eigen installatie zitten óf
          bij de individuele aansluiting of hoofdzekering van Liander. Open nooit de verzegeling;
          vermoedt u een defecte hoofdzekering, bel dan Liander (
          <a href="tel:08009009" className="whitespace-nowrap font-medium text-primary underline underline-offset-4">
            0800 9009
          </a>
          ). In een veilige situatie kan VoltFix uw eigen installatie onderzoeken.
        </p>

        <h2>Stap voor stap: wat u zelf kunt controleren</h2>
        <p>
          Voordat u belt, kunt u een paar basiscontroles doen. Doe dit{" "}
          <strong>alleen als er geen gevaarsignalen zijn</strong> (geen rook, vonken, brandlucht of
          warmte) en raak nooit beschadigde of blootliggende bedrading aan:
        </p>
        <ul>
          <li>
            <strong>Kijk in de meterkast.</strong> Staat er een groep of aardlekschakelaar in de
            uit-stand?
          </li>
          <li>
            <strong>Probeer de groep terug te zetten.</strong> Slaat hij meteen weer door, laat hem
            dan uit staan.
          </li>
          <li>
            <strong>Ontkoppel apparaten.</strong> Trek apparaten van de betreffende groep los en
            probeer opnieuw — zo achterhaalt u soms de boosdoener.
          </li>
          <li>
            <strong>Let op signalen.</strong> Ruikt u brand, ziet u rook of vonken, of voelt de
            meterkast warm aan? Houd afstand en raak de meterkast en hoofdschakelaar niet aan. Ga
            bij brand of direct gevaar naar een veilige plek en bel direct{" "}
            <a href="tel:112" className="font-medium text-primary underline underline-offset-4">
              112
            </a>
            . Bel bij acuut onveilige schade aan de meter of aansluiting, zonder brand of direct
            levensgevaar, Liander op{" "}
            <a href="tel:08009009" className="whitespace-nowrap font-medium text-primary underline underline-offset-4">
              0800 9009
            </a>
            .
          </li>
        </ul>

        <h2>Wanneer moet u een elektricien bellen?</h2>
        <p>
          Lukt het niet om de stroom veilig terug te krijgen, of slaat een groep of
          aardlekschakelaar telkens opnieuw door, dan is dat een teken dat er een echt defect is.
          Bij rook, vonken of brandlucht bij de meterkast belt u niet eerst een elektricien: houd
          afstand, raak de meterkast en hoofdschakelaar niet aan, bel bij brand of direct gevaar
          direct{" "}
          <a href="tel:112" className="font-medium text-primary underline underline-offset-4">
            112
          </a>{" "}
          en bij acuut onveilige schade aan meter of aansluiting zonder brand of direct levensgevaar
          Liander op{" "}
          <a href="tel:08009009" className="whitespace-nowrap font-medium text-primary underline underline-offset-4">
            0800 9009
          </a>
          . Is de situatie veilig maar ziet u beschadigde bedrading of blijft de groep uitvallen?
          Raak niets aan en schakel een vakman in. VoltFix spoort de oorzaak gericht op met de
          juiste meetapparatuur en verhelpt het probleem bij de bron.
        </p>

        <h2>Uit de praktijk: geen stroom in de keuken</h2>
        <p>
          In oktober 2026 had een klant geen stroom meer in de keuken. We hebben de installatie
          doorgemeten en verschillende stopcontacten en lichtpunten gecontroleerd. De voeding naar
          de keuken bleek via de woonkamer te lopen. Na het demonteren van een lamp vonden we daar
          de oorzaak: een verbrande draad bij een verbinding. We hebben de beschadigde bedrading
          hersteld, waarna alles in de keuken weer werkte.
        </p>

        <PracticeCase id="knipperend-licht" />

        <h2>Cv-ketel op storing door slechte aarding</h2>
        <p>
          Springt uw cv-ketel steeds op storing, ook na onderhoud? In oudere woningen kan de aarding de
          oorzaak zijn.{" "}
          <Link to="/aarding-amsterdam" className="font-medium text-primary underline underline-offset-4">
            Lees hoe wij de aarding meten en herstellen
          </Link>
          .
        </p>

        <h2>Kortsluiting oplossen in Amsterdam</h2>
        <p>
          Kortsluiting is een veelvoorkomende oorzaak van storingen, zeker in oudere Amsterdamse
          woningen met verouderde bedrading. Wij meten de installatie systematisch door, isoleren de
          getroffen groep en sporen op welk onderdeel of apparaat de kortsluiting veroorzaakt. Vaak
          is het een defect apparaat, een beschadigde kabel of een vochtprobleem. Na de reparatie
          controleren we of de hele installatie weer veilig functioneert.
        </p>

        <h2>Voorkomen is beter dan verhelpen</h2>
        <p>
          Slaan groepen bij u regelmatig door, of heeft uw woning nog een oude stoppenkast zonder
          voldoende aardlekschakelaars? Dan is een terugkerende storing vaak een symptoom van een
          verouderde installatie. In zulke gevallen adviseren we u eerlijk of het verstandig is om
          de <strong>groepenkast te vervangen</strong> of uit te breiden. Zo voorkomt u herhaling en
          verhoogt u de veiligheid in huis. Lees meer in onze gids{" "}
          <Link to="/oude-groepenkast-vervangen-of-uitbreiden" className="font-medium text-primary underline underline-offset-4">
            Oude groepenkast: vervangen of uitbreiden?
          </Link>
        </p>

        <h2>24/7 storingsdienst, transparante prijs</h2>
        <p>
          Een stroomstoring houdt zich niet aan kantoortijden. Daarom is VoltFix dag en nacht
          bereikbaar voor storingen in heel Amsterdam. Bij spoed zijn we binnen 1 uur
          ter plaatse. We werken met een vaste prijsafspraak vooraf en lossen de meeste storingen direct op. Zit u
          zonder stroom? Bel ons of stuur een WhatsApp met een korte omschrijving en uw adres, dan
          helpen we u snel verder.
        </p>

        <h2>Veelvoorkomende oorzaken van een stroomstoring</h2>
        <p>
          De meeste stroomstoringen in Amsterdam hebben een beperkt aantal oorzaken. Vaak is het een
          defect apparaat dat kortsluiting veroorzaakt zodra u het inschakelt — denk aan een kapotte
          waterkoker, wasmachine of oplader. Ook een overbelaste groep komt regelmatig voor,
          bijvoorbeeld wanneer meerdere zware apparaten tegelijk op dezelfde groep draaien. In
          oudere panden spelen vocht en verouderde bedrading een rol, terwijl een versleten
          aardlekschakelaar soms onterecht uitschakelt. Door systematisch te meten sluiten we
          oorzaken één voor één uit, totdat we de echte boosdoener hebben gevonden.
        </p>

        <h2>Storing binnen of buiten uw meterkast?</h2>
        <p>
          Een belangrijke eerste vraag is of de storing in uw eigen installatie zit of bij de
          netbeheerder. Is de hele straat of het hele appartementencomplex getroffen, dan gaat het
          waarschijnlijk om een netstoring bij Liander (
          <a href="tel:08009009" className="whitespace-nowrap font-medium text-primary underline underline-offset-4">
            0800 9009
          </a>
          ). Zit alleen uw woning zonder stroom, dan kan de oorzaak in uw eigen installatie zitten óf
          bij de individuele aansluiting of hoofdzekering van Liander. Open nooit zelf de
          verzegeling: bij vermoeden van een defecte hoofdzekering belt u Liander op{" "}
          <a href="tel:08009009" className="whitespace-nowrap font-medium text-primary underline underline-offset-4">
            0800 9009
          </a>
          . In een veilige situatie onderzoekt VoltFix uw eigen installatie, lossen we het ter
          plaatse op en adviseren we u of een blijvende oplossing — zoals het{" "}
          <strong>vervangen van de groepenkast</strong> — verstandig is om herhaling te voorkomen.
        </p>
        <p>
          Zoekt u breder hulp bij elektra in de stad? Bekijk dan ons volledige aanbod als{" "}
          <a href="/elektricien-amsterdam">elektricien in Amsterdam</a>.
        </p>



      <NeighborhoodLinks title="Stroomstoring oplossen per wijk in Amsterdam" intro="Kies uw wijk voor snelle hulp bij stroomstoring, kortsluiting of uitvallende groep." includeEmergency={false} />
      </Prose>
    </ServicePage>
  );
}
