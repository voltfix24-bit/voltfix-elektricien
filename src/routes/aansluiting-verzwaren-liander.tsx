import { createFileRoute, Link } from "@tanstack/react-router";

import { ServicePage } from "@/components/service-page";
import { Prose } from "@/components/prose";
import { GuideLinks } from "@/components/guide-links";
import { absoluteUrl, altLinks, breadcrumbSchema, faqSchema, ldScript, pageMeta } from "@/lib/seo";
import { eurCentsNl, fromNl, lianderTariffs, prices, vatConsumerNoteNl } from "@/lib/pricing";

const path = "/aansluiting-verzwaren-liander";
const photo = "/images/work/groepenkast-3-fase-amsterdam-west-1200.webp";
const link = "font-medium text-primary underline underline-offset-4";

// Vakkennis van de eigenaar (26-12-2026), feiten en tarieven van liander.nl.
// 316 van 386 aanvragen zonder juiste hoofdschakelaar: eigen telling van de eigenaar.
const faqs = [
  {
    q: "Wat kost het om van 1-fase naar 3-fase te gaan bij Liander?",
    a: `Liander rekent vanaf 1 januari ${lianderTariffs.year} eenmalig ${eurCentsNl(lianderTariffs.from1PhaseTo3Phase)} inclusief btw. Moet de kabel ook worden vervangen, dan kan het duurder worden. Het werk aan uw groepenkast betaalt u apart aan uw elektricien.`,
  },
  {
    q: "Heb ik altijd een nieuwe groepenkast nodig voor 3-fase?",
    a: `Nee. Is uw kast modern en geschikt voor 3-fase, dan is een nieuwe 4-polige hoofdschakelaar soms genoeg. Dat kost bij VoltFix ${eurCentsNl(prices.mainSwitch4Pole)} inclusief btw, materiaal en montage, als we hem één op één kunnen vervangen.`,
  },
  {
    q: "Kan ik elektrisch koken op 1-fase?",
    a: "Vaak wel. De kookplaat krijgt dan een kookgroep met twee automaten naast elkaar. Sommige kookplaten werken alleen op 3-fase. Kijk dus altijd in de handleiding.",
  },
  {
    q: "Heb ik toestemming van de VvE nodig?",
    a: "Voor het verzwaren van de aansluiting van uw eigen koopwoning meestal niet. Overleg is wel verstandig, zeker als er in het trappenhuis gewerkt moet worden. Huurt u? Overleg dan altijd eerst met uw verhuurder.",
  },
  {
    q: "Waarom staat er 40A op mijn automaat terwijl ik 3×35A heb?",
    a: "Dat klopt. Automaten van 35A worden hiervoor niet gebruikt. Bij een aansluiting van 3×35A zitten daarom automaten van 40A. U betaalt hetzelfde tarief.",
  },
  {
    q: "Mijn groepenkast heeft water gehad. Wat moet ik doen?",
    a: "Raak de kast niet aan en bel een elektricien. Een automaat die nat is geweest, kan van binnen oxideren en bij een storing te laat uitschakelen. Natte beveiligingen moeten daarom worden vervangen, ook als ze nog lijken te werken.",
  },
];

export const Route = createFileRoute("/aansluiting-verzwaren-liander")({
  head: () => ({
    meta: pageMeta({
      title: "Aansluiting verzwaren bij Liander: 1 naar 3-fase | VoltFix",
      description:
        "Van 1-fase naar 3-fase bij Liander? Lees wat u eerst moet regelen, wat het kost, hoe lang het duurt en wat vaak misgaat. Met uitleg per wijk in Amsterdam.",
      path,
      ogImage: absoluteUrl(photo),
    }),
    links: [{ rel: "canonical", href: absoluteUrl(path) }, ...altLinks(path)],
    scripts: [
      ldScript(faqSchema(faqs, "nl", path)),
      ldScript(
        breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "3-fase aansluiting Amsterdam", path: "/3-fase-aansluiting-amsterdam" },
          { name: "Aansluiting verzwaren bij Liander", path },
        ]),
      ),
    ],
  }),
  component: Page,
});

/** Eigen schematekening: hoofdbeveiliging met één of drie automaten. */
function MainBreakers({ count, title, values }: { count: 1 | 3; title: string; values: string }) {
  const w = 34;
  const start = 100 - (count * w) / 2;
  return (
    <figure className="rounded-xl border border-border bg-surface p-4 text-center">
      <svg viewBox="0 0 200 120" className="mx-auto w-full max-w-[220px]" role="img" aria-label={`${title}: ${count} ${count === 1 ? "automaat" : "automaten"} in de hoofdbeveiliging`}>
        <rect x="20" y="10" width="160" height="100" rx="8" className="fill-background stroke-border" strokeWidth="2" />
        {Array.from({ length: count }, (_, i) => (
          <g key={i}>
            <rect x={start + i * w + 2} y="28" width={w - 4} height="64" rx="3" className="fill-muted stroke-foreground/40" strokeWidth="1.5" />
            <rect x={start + i * w + 11} y="46" width={w - 22} height="22" rx="2" className="fill-primary" />
          </g>
        ))}
      </svg>
      <figcaption className="mt-2 text-sm">
        <strong className="block text-foreground">{title}</strong>
        {values}
      </figcaption>
    </figure>
  );
}

function Table({ head, rows }: { head: string[]; rows: string[][] }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-border">
      <table className="w-full text-left text-sm">
        <thead className="bg-surface text-foreground">
          <tr>
            {head.map((h) => (
              <th key={h} scope="col" className="px-4 py-3 font-semibold">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r[0]} className="border-t border-border">
              {r.map((c, i) => (
                <td key={i} className="px-4 py-3">{c}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Page() {
  const extraPerYear = Math.round((lianderTariffs.yearly3x35 - lianderTariffs.yearlyUpTo3x25) / 10) * 10;
  return (
    <ServicePage
      reviewCategory="groepenkast"
      path={path}
      eyebrow="Gids · 3-fase"
      title="Aansluiting verzwaren bij Liander"
      intro="Van 1-fase naar 3-fase in Amsterdam? In deze gids leest u wat u eerst moet regelen, wat het kost, hoe lang het duurt en wat er vaak misgaat."
      image={photo}
      imageAlt="Nieuwe 3-fase groepenkast met 4-polige hoofdschakelaar, geplaatst door VoltFix in Amsterdam-West"
      whatsappMessage="Hallo VoltFix, ik wil mijn aansluiting laten verzwaren naar 3-fase. Ik stuur foto's van mijn meterkast mee."
      faqs={faqs}
    >
      <Prose>
        <h2>In het kort</h2>
        <ul>
          <li><strong>Eerst de hoofdschakelaar, dan de aanvraag.</strong> Voor 3-fase moet er een 4-polige hoofdschakelaar in uw groepenkast zitten.</li>
          <li><strong>Liander doet de verzwaring.</strong> Uw elektricien maakt de groepenkast klaar. U vraagt de verzwaring aan via mijnaansluiting.nl.</li>
          <li><strong>Kosten bij Liander:</strong> {eurCentsNl(lianderTariffs.from1PhaseTo3Phase)} eenmalig vanaf 1 januari {lianderTariffs.year}. Uw vaste netkosten blijven gelijk tot en met 3×25A.</li>
          <li><strong>De wachttijd verschilt sterk.</strong> Soms is het in twee weken klaar, soms duurt het maanden. Er kan ook een wachtlijst zijn.</li>
        </ul>

        <h2>Heb ik 1-fase of 3-fase?</h2>
        <p>Dat kunt u meestal zelf zien. Kijk in de meterkast naar de hoofdbeveiliging, vlak onder de meter.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <MainBreakers count={1} title="1 automaat = 1-fase" values="Vaak 1×40A" />
          <MainBreakers count={3} title="3 automaten = 3-fase" values="Vaak 3×25A of 3×40A" />
        </div>
        <p>
          De waarde staat op de automaat. Bij een oudere aansluiting zitten er stoppen in: 1 stop is
          1-fase, 3 stoppen is 3-fase. Die zitten vaak achter een verzegelde kap. Soms is de kap
          doorzichtig en kunt u ze tellen. <strong>Verbreek de verzegeling nooit.</strong>
        </p>
        <p>
          Kunt u het niet zien? Op uw energiecontract staat vaak de aansluitwaarde, bijvoorbeeld
          1×35A of 3×25A. U kunt ons ook twee foto's sturen: één van de hele meterkast en één van de
          meter van dichtbij. Dan zien wij meestal snel wat u heeft.
        </p>

        <h2>Wanneer heb ik 3-fase nodig?</h2>
        <p>Dat hangt af van uw apparaten. 3-fase is nodig of verstandig als:</p>
        <ul>
          <li>u een <Link to="/laadpaal-amsterdam" className={link}>laadpaal</Link> van 11 kW wilt;</li>
          <li>een apparaat alleen op 3-fase werkt, zoals sommige kookplaten en warmtepompen;</li>
          <li>u meerdere zware apparaten tegelijk gebruikt.</li>
        </ul>
        <h3>Kan ik elektrisch koken op 1-fase?</h3>
        <p>
          Vaak wel. De kookplaat krijgt dan een kookgroep met twee automaten naast elkaar. Dit heet
          vaak "2-fase", maar dat klopt eigenlijk niet: het zijn twee groepen op dezelfde fase. Kijk
          altijd in de handleiding van de kookplaat.
        </p>

        <h2>3×25A of 3×35A?</h2>
        <p>Tel op wat u tegelijk gebruikt, of laat uw verbruik meten. Dit kan een aansluiting ongeveer aan:</p>
        <Table
          head={["Aansluiting", "Maximaal vermogen"]}
          rows={[["1×35A", "8 kW"], ["1×40A", "9,2 kW"], ["3×25A", "17,3 kW"], ["3×35A", "24,2 kW"]]}
        />
        <p>
          <strong>Rekenvoorbeeld:</strong> een laadpaal van 11 kW, een kookplaat van 7,4 kW en een
          warmtepomp van 3 kW vragen samen 21,4 kW. Alles tegelijk op vol vermogen past niet op
          3×25A. Toch is 3×25A vaak genoeg, want een slimme laadpaal laadt langzamer als u kookt. Ook
          de verdeling over de drie fasen telt mee. Wij rekenen dit voor u uit.
        </p>
        <h3>Ook voor bedrijven: reken alles mee</h3>
        <p>
          Een bakkerij ging van 1×35A naar 3×25A, omdat één apparaat 3-fase nodig had. Bij de opening
          gingen alle apparaten tegelijk aan en viel de stroom uit door overbelasting. Neemt u een
          bedrijfspand over? Controleer dan eerst of de aansluiting bij uw bedrijf past.
        </p>

        <h2>Is alleen een nieuwe hoofdschakelaar genoeg?</h2>
        <p>
          Soms wel. Dat kan als uw groepenkast modern is, geschikt is voor 3-fase en er ruimte is voor
          een 4-polige hoofdschakelaar. Kunnen we hem één op één vervangen? Dan kost dat{" "}
          <strong>{eurCentsNl(prices.mainSwitch4Pole)}</strong>, inclusief btw, materiaal en montage.
        </p>
        <p>
          Een nieuwe{" "}
          <Link to="/groepenkast-amsterdam" className={link}>groepenkast</Link>{" "}
          is verstandiger als de kast alleen geschikt is voor 1-fase, nog stoppen heeft, oud of vol is,
          of te weinig aardlekbeveiliging heeft. Een 3-fase groepenkast kost bij ons{" "}
          {fromNl(prices.groepenkast3Phase)}. Dan is er meteen ruimte voor later.
        </p>

        <h2>De juiste volgorde, stap voor stap</h2>
        <ol className="list-decimal space-y-1.5 pl-5">
          <li>Stuur ons foto's van de hele meterkast, de groepenkast, de meter en de kast van de netbeheerder onder de meter.</li>
          <li>We bepalen samen welke aansluitwaarde u nodig heeft.</li>
          <li>Wij plaatsen een 4-polige hoofdschakelaar of een nieuwe groepenkast.</li>
          <li>U maakt een account op mijnaansluiting.nl en vult de aanvraag in, met een foto van uw meterkast. Op die foto moet de nieuwe hoofdschakelaar te zien zijn.</li>
          <li>Liander stuurt u een bevestiging met de prijs en een datum, of een plek op de wachtlijst.</li>
          <li>Liander verzwaart de aansluiting.</li>
        </ol>
        <p>
          <strong>Wij helpen u hierbij.</strong> We rekenen, meten, maken de juiste foto's en helpen
          met invullen. Dat is inbegrepen als wij uw hoofdschakelaar of groepenkast voor de
          verzwaring vervangen. De verzwaring zelf doet alleen Liander. Op de planning hebben wij geen
          invloed.
        </p>

        <h2>Wat gaat er vaak mis bij de aanvraag?</h2>
        <ul>
          <li><strong>De aanvraag is te vroeg.</strong> De 4-polige hoofdschakelaar zit er dan nog niet in. Dit zien wij het vaakst: bij ongeveer 316 van de 386 aanvragen die wij de afgelopen jaren kregen. Dat is ruim 8 op de 10. Liander kan het werk dan niet inplannen en u krijgt de aanvraag terug.</li>
          <li><strong>De foto is onduidelijk.</strong> De hoofdschakelaar moet goed te zien zijn.</li>
          <li><strong>De verkeerde aansluitwaarde is gekozen.</strong> Reken niet alleen met het nieuwe apparaat, maar met alles wat tegelijk aanstaat.</li>
        </ul>

        <h2>Wat kost een verzwaring bij Liander?</h2>
        <Table
          head={["Kosten bij Liander", `Vanaf 1 januari ${lianderTariffs.year}`]}
          rows={[
            ["Van 1-fase naar 3×25A of zwaarder, eenmalig", eurCentsNl(lianderTariffs.from1PhaseTo3Phase)],
            ["Van 3×25A naar 3×35A of zwaarder, eenmalig", eurCentsNl(lianderTariffs.from3x25To3x35)],
            ["Stoppen laten vervangen door automaten, extra", eurCentsNl(lianderTariffs.fuseToBreakerExtra)],
            ["Vaste netkosten per jaar, tot en met 3×25A", eurCentsNl(lianderTariffs.yearlyUpTo3x25)],
            ["Vaste netkosten per jaar, 3×35A", eurCentsNl(lianderTariffs.yearly3x35)],
          ]}
        />
        <p>
          Gaat u van 1×35A of 1×40A naar 3×25A, dan blijven uw vaste netkosten gelijk. Bij 3×35A
          betaalt u ongeveer € {extraPerYear.toLocaleString("nl-NL")} per jaar meer. Is de kabel niet geschikt en moet die
          voor uw aanvraag worden vervangen? Dan rekent Liander een hoger tarief. {vatConsumerNoteNl}{" "}
          Bron:{" "}
          <a href="https://www.liander.nl" target="_blank" rel="noopener noreferrer" className={link}>
            tarievenbladen {lianderTariffs.year} van Liander
          </a>.
        </p>

        <h2>Hoe lang duurt een verzwaring?</h2>
        <p>
          Dat verschilt per adres. Bij{" "}
          <Link to="/uitgevoerde-klussen" hash="laadpaal-3-fase" className={link}>een klant in Amsterdam-West</Link>{" "}
          was het binnen twee weken geregeld. Het langste dat wij zagen was acht maanden. Dat ging om
          een gesplitste woning die een extra aansluiting nodig had. De kabel in de straat was te dun
          en moest eerst helemaal worden vervangen.
        </p>
        <h3>Kan ik op een wachtlijst komen?</h3>
        <p>
          Ja. Sinds 1 juli 2026 kunnen ook huishoudens op een wachtlijst komen als het stroomnet vol
          is. Moet u wachten? Dan kunt u vaak al wel laden met een slimme laadpaal op 1-fase. Die past
          zijn vermogen aan op wat er in huis wordt gebruikt.
        </p>

        <h2>Wat doet Liander op de dag zelf?</h2>
        <p>
          Dat hangt af van uw situatie. Soms plaatst de monteur alleen nieuwe zekeringen of automaten,
          bedrading en een 3-fase meter. U zit dan even zonder stroom. Liander laat u vooraf weten wanneer
          en hoe lang. Zorg dat er een volwassene thuis is. De hoofdschakelaar bedient u zelf.
        </p>
        <p>
          <strong>Moeten wij daarna terugkomen?</strong> Meestal niet. We zorgen dat alles in huis tot de
          verzwaring gewoon op 1-fase werkt. De monteur van Liander sluit daarna de drie fasen aan.
        </p>

        <h2>Stijgleidingen en doortikkers in Amsterdam</h2>
        <p>
          Soms is de bestaande kabel niet geschikt. Dat hangt in Amsterdam vaak samen met de bouw en de
          wijk. Dit komen wij tegen:
        </p>
        <ul>
          <li><strong>Portiekwoningen in Centrum, Zuid, West en delen van Oost.</strong> Hier zit soms nog een oude stijgleiding: de kabel die door het trappenhuis naar alle woningen loopt. Is die te licht, dan moet Liander hem eerst vervangen.</li>
          <li><strong>Rijtjeswoningen in Noord en West.</strong> Soms loopt de stroomkabel van woning naar woning door. Wij noemen dat doortikkers. Liander geeft deze woningen stap voor stap een eigen kabel vanaf de straat.</li>
          <li><strong>IJburg en nieuwere wijken.</strong> Hier komen wij dit niet tegen.</li>
        </ul>
        <p>
          Vervangt Liander de kabels als gepland onderhoud, dan betaalt u daar niets voor. U bent wel
          afhankelijk van de planning. Vraag bij uw eigen aanvraag altijd na of er kosten bij komen.
        </p>
        <h3>Moet de straat open?</h3>
        <p>
          Meestal niet. Bij woningen zagen wij het de afgelopen vijf jaar naar schatting in ongeveer 15%
          van de gevallen. Liander bepaalt dit na een berekening van het net.
        </p>

        <h2>Twijfelt u over uw meterkast?</h2>
        <p>
          Stuur ons een paar foto's. We vertellen u of alleen de hoofdschakelaar moet worden vervangen
          of de hele kast, en wat het kost. Meer over ons werk leest u op de pagina{" "}
          <Link to="/3-fase-aansluiting-amsterdam" className={link}>3-fase aansluiting in Amsterdam</Link>.
        </p>
      </Prose>
      <GuideLinks currentPath={path} className="mt-14" />
    </ServicePage>
  );
}
