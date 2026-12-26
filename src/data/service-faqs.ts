// Extra FAQ-blokken per dienst: prijs- en werkwijzevragen.
// Doel: citeerbare antwoorden voor AI-zoekmachines (ChatGPT, Perplexity,
// Google AI Overviews) én FAQPage JSON-LD op elke servicepagina.
// Alle bedragen komen uit src/lib/pricing.ts (single source of truth).

import {
  prices,
  eurNl,
  eurEn,
  fromNl,
  fromEn,
  rangeNl,
  rangeEn,
  perHourNl,
  perHourEn,
  firstHourAllInNl,
  firstHourAllInEn,
  vatConsumerNoteNl,
  vatConsumerNoteEn,
  firstHourNoteNl,
  firstHourNoteEn,
} from "@/lib/pricing";
import { perilexConsumerAmount } from "@/lib/perilex-content";

export type FaqItem = { q: string; a: string };

const payNl =
  "Betalen kan direct na afloop via pin, tikkie of op factuur (14 dagen). U ontvangt altijd een gespecificeerde factuur met btw.";
const payEn =
  "You can pay right after the job by card, payment link or on invoice (14 days). You always receive a specified invoice including VAT.";

const processNl = (steps: string) =>
  `Onze werkwijze in 4 stappen: 1) u belt of appt ons en beschrijft de klus (foto's mogen), 2) u krijgt binnen korte tijd een prijsindicatie of vaste prijs, 3) we plannen een aankomstslot van één uur (bijv. 14:00–15:00), 4) ${steps} Na afloop testen we de installatie en krijgt u de factuur per e-mail.`;
const processEn = (steps: string) =>
  `Our process in 4 steps: 1) you call or WhatsApp us and describe the job (photos welcome), 2) you receive a price indication or fixed price shortly after, 3) we book a one-hour arrival slot (e.g. 14:00–15:00), 4) ${steps} Afterwards we test the installation and email you the invoice.`;

export const priceProcessFaqs = {
  nl: {
    elektricien: [
      {
        q: "Wat kost een elektricien in Amsterdam per uur?",
        a: `Ons uurtarief binnen kantooruren is ${perHourNl(prices.hourly)} inclusief voorrijden in Amsterdam, Amstelveen, Diemen, Ouder-Amstel en Zaandam. Bij een storing rekenen we ${firstHourAllInNl(prices.emergencyFirstHour)}; in de avond, nacht, het weekend en op feestdagen is dat ${firstHourAllInNl(prices.offHoursFirstHour)}. ${firstHourNoteNl} ${vatConsumerNoteNl}`,
      },
      {
        q: "Rekenen jullie voorrijkosten in Amsterdam?",
        a: "Nee. In Amsterdam, Amstelveen, Diemen, Ouder-Amstel en Zaandam rekenen we geen voorrijkosten. Buiten dit gebied stemmen we vooraf af of er reiskosten bij komen — u weet het altijd voordat we rijden.",
      },
      {
        q: "Hoe verloopt een afspraak met VoltFix?",
        a: processNl(
          "de elektricien komt binnen het gekozen uur en voert de klus uit.",
        ),
      },
      {
        q: "Hoe kan ik betalen en krijg ik een offerte vooraf?",
        a: `Voor geplande klussen (groepenkast, perilex, laadpaal) krijgt u vooraf een vaste prijs op papier. Voor storingen werken we op uurbasis met een all-in eerste uur. ${payNl}`,
      },
    ],
    spoed: [
      {
        q: "Wat kost een spoed elektricien in Amsterdam?",
        a: `Een spoedmelding kost ${firstHourAllInNl(prices.emergencyFirstHour)} — voorrijden inbegrepen. Ook binnen kantooruren rekenen we dit tarief zonder spoedtoeslag. In de avond, nacht, het weekend en op feestdagen geldt ${firstHourAllInNl(prices.offHoursFirstHour)}. ${firstHourNoteNl} ${vatConsumerNoteNl}`,
      },
      {
        q: "Hoe snel is een spoed elektricien bij mij in Amsterdam?",
        a: "Bij spoed zijn we 24/7 telefonisch bereikbaar en binnen 1 uur ter plaatse in Amsterdam en omgeving.",
      },
      {
        q: "Hoe werkt een spoedmelding stap voor stap?",
        a: processNl(
          "de monteur rijdt direct naar u toe, lokaliseert de storing en herstelt waar mogelijk dezelfde rit.",
        ),
      },
      {
        q: "Betaal ik ook als de storing niet direct te verhelpen is?",
        a: `Ja, u betaalt het eerste uur voor het onderzoek en de veiligstelling. Blijkt er vervolgwerk nodig, dan hoort u eerst wat het kost voordat we doorgaan. ${payNl}`,
      },
    ],
    stroomstoring: [
      {
        q: "Wat kost het opsporen van een stroomstoring?",
        a: `Het opsporen en verhelpen van een stroomstoring kost ${firstHourAllInNl(prices.stroomstoringFirstHour)}, inclusief voorrijden en meetwerk. ${firstHourNoteNl} ${vatConsumerNoteNl}`,
      },
      {
        q: "Hoe sporen jullie een storing op?",
        a: processNl(
          "we meten de installatie groep voor groep door, isoleren de defecte groep of het defecte apparaat en herstellen de fout.",
        ),
      },
      {
        q: "Kan ik de kosten beperken door zelf iets te controleren?",
        a: "Ja. Controleer eerst of de aardlekschakelaar is uitgeschakeld, of de buren ook zonder stroom zitten en of het probleem verdwijnt als u één apparaat uitschakelt. Dit vertelt u ons aan de telefoon, zodat de monteur gerichter kan werken.",
      },
    ],
    groepenkast: [
      {
        q: "Wat kost een nieuwe groepenkast en zit alles bij die prijs in?",
        a: `All-in pakketten vanaf ${eurNl(prices.groepenkastFrom)}: 1-fase basis met 6–8 groepen. 3-fase basis met 6–8 groepen kost ${eurNl(prices.groepenkast3Phase)}; 3-fase uitgebreid met 10–12 groepen ${eurNl(prices.groepenkast3PhaseExtended)}. Inclusief materiaal, montage, 21% btw, testen, labelen en afvoer van de oude kast. Dit zijn richtprijzen; de definitieve vaste prijs bevestigen we na foto- of schouwcontrole, vóór de start.`,
      },
      {
        q: "Hoe verloopt het vervangen van een groepenkast?",
        a: processNl(
          "we schakelen de installatie af, plaatsen de nieuwe kast volgens NEN 1010, sluiten alle groepen aan en meten de installatie door.",
        ),
      },
      {
        q: "Wat kost een extra groep bijplaatsen?",
        a: `Een extra groep bijplaatsen in een bestaande kast start ${fromNl(prices.laadpaalExtraGroupFrom)}, afhankelijk van de ruimte in de kast en de kabelloop. Bij een complete vervanging is een extra groep vaak voordeliger om meteen mee te nemen.`,
      },
      {
        q: "Hoe betaal ik en krijg ik een offerte op papier?",
        a: `Ja, u ontvangt vooraf een schriftelijke offerte met een vaste prijs. ${payNl}`,
      },
    ],
    perilex: [
      {
        q: "Wat kost het aansluiten van een perilex stopcontact?",
        a: `Een Perilex-stekker op een apparaat aansluiten kost ${perilexConsumerAmount("existing_connection_standard", "nl")} bij een bestaande geschikte wandcontactdoos en werkende groep. Nieuwe bekabeling, een nieuwe groep of een nieuw aansluitpunt wordt beoordeeld en geoffreerd.`,
      },
      {
        q: "Hoe lang duurt het aansluiten van perilex en hoe gaat het in zijn werk?",
        a: "De duur hangt af van het fabrikantschema en de aanwezige aansluiting. De elektricien controleert de groep, bedrading en wandcontactdoos en sluit daarna de stekker op het apparaat aan als de situatie geschikt is.",
      },
      {
        q: "Moet ik zelf materiaal kopen voor de perilex-aansluiting?",
        a: `Dat hangt af van de situatie. Het tarief van ${perilexConsumerAmount("existing_connection_standard", "nl")} geldt voor het aansluiten van de stekker op het apparaat bij een bestaande geschikte wandcontactdoos en werkende groep. Bij nieuw werk staat in de offerte welke werkzaamheden en materialen zijn opgenomen.`,
      },
    ],
    laadpaal: [
      {
        q: "Wat kost het installeren van een laadpaal in Amsterdam?",
        a: `Een 1-fase laadpaalinstallatie start ${fromNl(prices.laadpaal1PhaseFrom)} en een 3-fase installatie ${fromNl(prices.laadpaal3PhaseFrom)}, als er een vrije groep is. Is die er niet, dan komt er een groep bij, ${fromNl(prices.laadpaalExtraGroupFrom)}. ${vatConsumerNoteNl}`,
      },
      {
        q: "Hoe verloopt de installatie van een laadpaal?",
        a: processNl(
          "we monteren de laadpaal, leggen de voedingskabel aan, sluiten hem aan op een eigen groep met de juiste beveiliging en melden de installatie aan bij de netbeheerder.",
        ),
      },
      {
        q: "Regelen jullie de aanmelding bij de netbeheerder?",
        a: "Ja, de aanmelding bij Liander hoort standaard bij de installatie. Bij een VvE helpen we ook met de onderbouwing richting het bestuur.",
      },
    ],
    drieFase: [
      {
        q: "Hoe verloopt de ombouw naar 3-fase krachtstroom?",
        a: processNl(
          "we bouwen de groepenkast om met een 3-fase hoofdschakelaar en aardlekschakelaars per fase, afgestemd op de verzwaring door Liander.",
        ),
      },
      {
        q: "Moet ik zelf contact opnemen met Liander?",
        a: "De verzwaring van de hoofdaansluiting vraagt u aan bij Liander, maar wij kunnen dit voor u voorbereiden en onze werkzaamheden erop afstemmen. De kosten van Liander betaalt u rechtstreeks aan hen; onze prijs geldt alleen voor het werk in en om uw groepenkast.",
      },
      {
        q: "Hoe betaal ik en krijg ik een vaste prijs vooraf?",
        a: `Ja, na een korte inspectie ontvangt u een schriftelijke offerte met een vaste prijs. ${payNl}`,
      },
    ],
  },
  en: {
    elektricien: [
      {
        q: "How much does an electrician in Amsterdam cost per hour?",
        a: `Our hourly rate during office hours is ${perHourEn(prices.hourly)}, call-out included in Amsterdam, Amstelveen, Diemen, Ouder-Amstel and Zaandam. For a fault call we charge ${firstHourAllInEn(prices.emergencyFirstHour)}; evenings, nights, weekends and public holidays are ${firstHourAllInEn(prices.offHoursFirstHour)}. ${firstHourNoteEn} ${vatConsumerNoteEn}`,
      },
      {
        q: "Do you charge a call-out fee in Amsterdam?",
        a: "No. There is no call-out fee in Amsterdam, Amstelveen, Diemen, Ouder-Amstel and Zaandam. Outside this area we agree any travel cost with you in advance, so you always know before we drive out.",
      },
      {
        q: "How does an appointment with VoltFix work?",
        a: processEn(
          "the electrician arrives within your chosen hour and carries out the work.",
        ),
      },
      {
        q: "How can I pay and do I get a quote up front?",
        a: `For planned work (fuse box, perilex, EV charger) you receive a fixed written price up front. Fault calls are billed hourly with an all-in first hour. ${payEn}`,
      },
    ],
    spoed: [
      {
        q: "How much does an emergency electrician in Amsterdam cost?",
        a: `An emergency call is ${firstHourAllInEn(prices.emergencyFirstHour)}, call-out included. During office hours we charge the same rate with no emergency surcharge. Evenings, nights, weekends and public holidays are ${firstHourAllInEn(prices.offHoursFirstHour)}. ${firstHourNoteEn} ${vatConsumerNoteEn}`,
      },
      {
        q: "How fast can an emergency electrician reach me in Amsterdam?",
        a: "In an emergency you can reach us by phone 24/7 and we are on site within 1 hour in and around Amsterdam.",
      },
      {
        q: "What happens step by step during an emergency call?",
        a: processEn(
          "the engineer drives straight to you, traces the fault and repairs it on the same visit wherever possible.",
        ),
      },
      {
        q: "Do I pay if the fault cannot be fixed immediately?",
        a: `Yes, the first hour covers diagnosis and making the installation safe. If follow-up work is needed you hear the cost before we continue. ${payEn}`,
      },
    ],
    stroomstoring: [
      {
        q: "How much does tracing a power failure cost?",
        a: `Tracing and fixing a power failure costs ${firstHourAllInEn(prices.stroomstoringFirstHour)}, including call-out and measurements. ${firstHourNoteEn} ${vatConsumerNoteEn}`,
      },
      {
        q: "How do you trace an electrical fault?",
        a: processEn(
          "we measure the installation circuit by circuit, isolate the faulty circuit or appliance and repair the fault.",
        ),
      },
      {
        q: "Can I reduce the cost by checking things myself?",
        a: "Yes. Check whether the RCD has tripped, whether your neighbours also lost power, and whether the problem disappears when you unplug one appliance. Tell us on the phone so the engineer can work faster.",
      },
    ],
    groepenkast: [
      {
        q: "How much does a new fuse box cost and what is included?",
        a: `All-in packages from ${eurEn(prices.groepenkastFrom)}: single-phase basic with 6–8 circuits. Three-phase basic with 6–8 circuits costs ${eurEn(prices.groepenkast3Phase)}; three-phase extended with 10–12 circuits ${eurEn(prices.groepenkast3PhaseExtended)}. Materials, installation, 21% VAT, testing, labelling and old-box removal included. These are guide prices; we confirm the final fixed price after a photo review or site inspection, before work starts.`,
      },
      {
        q: "How does a fuse box replacement work?",
        a: processEn(
          "we switch off the installation, fit the new consumer unit to NEN 1010, connect every circuit and test the installation.",
        ),
      },
      {
        q: "What does adding an extra circuit cost?",
        a: `Adding an extra circuit to an existing fuse box starts ${fromEn(prices.laadpaalExtraGroupFrom)}, depending on space in the box and cable routing. During a full replacement it is usually cheaper to add it straight away.`,
      },
      {
        q: "How do I pay and do I get a written quote?",
        a: `Yes, you receive a written quote with a fixed price beforehand. ${payEn}`,
      },
    ],
    perilex: [
      {
        q: "How much does connecting a perilex socket cost?",
        a: `Connecting a Perilex plug to an appliance costs ${perilexConsumerAmount("existing_connection_standard", "en")} when a suitable socket and working circuit already exist. New cabling, a new circuit or a new connection point is assessed and quoted.`,
      },
      {
        q: "How long does a perilex connection take and how does it work?",
        a: "The duration depends on the manufacturer’s diagram and the existing connection. The electrician checks the circuit, wiring and socket, then connects the plug to the appliance when the situation is suitable.",
      },
      {
        q: "Do I need to buy materials myself?",
        a: `That depends on the situation. The ${perilexConsumerAmount("existing_connection_standard", "en")} rate covers connecting the plug to the appliance where a suitable socket and working circuit already exist. For new work, the quote states which work and materials are included.`,
      },
    ],
    drieFase: [
      {
        q: "How does the change to three-phase power work?",
        a: processEn(
          "we convert the fuse box with a three-phase main switch and RCDs per phase, planned around the upgrade by Liander.",
        ),
      },
      {
        q: "Do I have to contact Liander myself?",
        a: "You apply for the upgrade of the main connection with Liander, but we can prepare it for you and plan our work around it. You pay Liander's costs directly to them; our price only covers the work in and around your fuse box.",
      },
      {
        q: "How do I pay and do I get a fixed price first?",
        a: `Yes, after a short inspection you get a written quote with a fixed price. ${payEn}`,
      },
    ],
    laadpaal: [
      {
        q: "How much does EV charger installation in Amsterdam cost?",
        a: `A single-phase installation starts ${fromEn(prices.laadpaal1PhaseFrom)} and a three-phase installation ${fromEn(prices.laadpaal3PhaseFrom)}, if a free circuit is available. If not, we add one, ${fromEn(prices.laadpaalExtraGroupFrom)}. ${vatConsumerNoteEn}`,
      },
      {
        q: "How does EV charger installation work?",
        a: processEn(
          "we mount the charger, run the supply cable, connect it to its own circuit with the correct protection and notify the grid operator.",
        ),
      },
      {
        q: "Do you handle the grid operator notification?",
        a: "Yes, registration with Liander is included as standard. For a VvE we also help with the documentation for the board.",
      },
    ],
  },
} satisfies Record<"nl" | "en", Record<string, FaqItem[]>>;
