# Ronde 3: conversie

Niets wordt gepubliceerd. Buiten deze vier punten verandert niets: geen prijzen, titles, schema, routes, toestemmingslogica of Ads.

## 1. Cookiemelding als compacte balk

Gemeten nu: 196 px hoog op 390 px (23% van het scherm, direct over de reviews) en 246 px op 1280×900 (27%, over de hero-knoppen van /elektricien-amsterdam). Op mobiel verdwijnt bovendien de vaste belbalk zolang de melding openstaat.

Nieuw (alleen `src/components/cookie-consent-banner.tsx` en `src/components/mobile-cta-bar.tsx`):

- Mobiel: balk over de volle breedte, direct bóven de vaste belbalk, die zichtbaar blijft. Regel 1: bestaande korte tekst + links `cookiebeleid · privacybeleid · Instellingen`. Regel 2: twee knoppen naast elkaar, even groot en in dezelfde stijl: `Alleen noodzakelijk` en `Alles accepteren`. Doel: ongeveer 105 px.
- Desktop: één regel onderaan: korte tekst links, rechts `Instellingen`, `Alleen noodzakelijk`, `Alles accepteren`. Doel: ongeveer 70 px, met ruimte voor de WhatsApp-knop rechtsonder.
- "Alleen noodzakelijk" is nu een klein onderstreept linkje onder een groene knop; het wordt een volwaardige knop, gelijk aan "Alles accepteren" (zelfde formaat, zelfde kleur).
- "Instellingen" klapt hetzelfde paneel met de vier categorieën uit als nu.

Teksten: alle bestaande teksten blijven letterlijk gelijk (NL en EN). Op desktop komt de korte tekst ("Noodzakelijke cookies zijn altijd aan. Met jouw toestemming ook voorkeuren, statistieken en marketing.") in plaats van de lange; de zin over later aanpassen staat al in het cookiebeleid en de voettekst.

Ongewijzigd: welke keuze wat opslaat, Consent Mode, wanneer cookies worden geplaatst, de meting van de keuzes, heropenen via "Cookie-instellingen" in de voettekst.

## 2. Eén belknopkleur (variant "call", rood)

Wordt rood:

| Plek | Nu | Bestand |
|---|---|---|
| Homepage-hero "Bel 06 83 83 06 70" (NL + EN) | paars | `src/routes/index.tsx`, `src/routes/en-gb.index.tsx` |
| Spoedhero "Bel nu" (NL + EN) | groen | `src/components/emergency-landing-page.tsx` |
| Spoedproces-knop (NL + EN) | groen | `src/components/emergency-landing-page.tsx` |
| Vaste mobiele balk op spoedpagina's | groen | `src/components/mobile-cta-bar.tsx` |
| Header en mobiel menu op pagina's met lichte header | paars | `src/components/site-header.tsx` |
| Blok "spoedmonteur" | paars | `src/components/emergency-technician.tsx` |
| Onder de triagekaarten "Twijfel je nog?" | paars | `src/components/emergency-flowchart.tsx` |
| Perilex-pagina, slotblok "Bel …" (als online aanvragen dicht staat) | amber | `src/components/perilex-page.tsx` |
| Perilex-prijsblok "Bel …" | los ingesteld rood | `src/components/perilex-price-section.tsx` |
| Veiligheidsmelding in de Perilex-aanvraag "Bel VoltFix" | paars | `src/components/booking/steps/perilex-intake.tsx` |
| Pagina "Aanvullende informatie" belknop (NL + EN) | paars | `src/components/info-request/info-request-page.tsx` |

Al rood, blijft zo: header standaard, standaard mobiele balk, knoppenrij op dienstpagina's, /elektricien-amsterdam, /perilex-stekker, contactpagina's, "zelf doen of vakman".

Blijft bewust ongewijzigd (zeg het als deze ook rood moeten):

- Omlijnde tweede knoppen waar een andere actie de hoofdactie is: de planner (4×), het terugbelformulier, de mobiele belknop in de groepenkasthero en "Bel VoltFix" op de bevestigingsschermen. Rood gevuld zou daar met verzenden concurreren.
- Telefoonnummers als tekstlink (voettekst, lopende tekst).
- De knoppen voor 112 en Liander.
- De oude stappenwizard en meetgids op /perilex-zelf-aansluiten (eerder afgesproken: ongewijzigd laten).

Groen blijft alleen voor WhatsApp. Teksten, links en meting van de knoppen veranderen niet.

## 3. Hero van /elektricien-amsterdam (alleen NL)

Bestanden: `src/routes/elektricien-amsterdam.tsx`, `src/components/ads-hero-block.tsx` (nieuwe optie; de Engelse pagina en /stroomstoring-amsterdam houden hun huidige blok).

- Label: **Gepland elektrawerk in Amsterdam**
- H1: ongewijzigd.
- Intro: **Installatie, uitbreiding of renovatie van uw elektra in Amsterdam. Na een opname op locatie krijgt u een offerte met een vaste prijs vooraf.**
- Extra regel: **Spoed? Ga naar [spoed elektricien in Amsterdam](/spoed-elektricien-amsterdam).**
- Knop 1 (hoofdknop): **Offerte voor gepland werk** → /contact#offerte
- Knop 2 (rood): **Bel 06 83 83 06 70**

Tarievenblok: de spoedtarieven (€ 120 / € 145 eerste uur) passen hier niet; ze spreken de H1 tegen. Voorstel, alleen met bedragen die al op deze pagina staan:

- Links: **Uurtarief binnen kantooruren — € 90 / uur**
- Rechts: **Groepenkast vervangen — vanaf € 695** (inclusief materiaal)
- Regel eronder: **Vaste prijs in de offerte · Alle bedragen incl. btw voor particulieren.**

Ongewijzigd: title, description, H1, schema, FAQ, de rest van de pagina, de trust-punten en de Engelse pagina.

Let op, vandaag nagekeken in het advertentieaccount: de advertentiegroep "NL-A Elektricien Amsterdam" stuurt betaald verkeer naar precies deze pagina. Na deze wijziging ziet dat verkeer een offerteknop als eerste en geen spoedtarief. Dat past bij gepland werk, maar spoedzoekers uit die groep bellen mogelijk minder snel. Ik wijzig niets in Ads; of die groep later naar de spoedpagina moet wijzen is een aparte beslissing.

## 4. Waarom Perilex-aanvragen niet worden verzonden

### Bevinding: de toestemmingsvink en de foutmelding staan buiten beeld

Bewijs uit de eigen registratie (28 dagen):

- 5 verschillende bezoekers bereikten het overzicht, in 8 pogingen; 0 verzonden. Eén bezoeker probeerde het drie keer op één avond, een ander twee keer binnen tien minuten. Dat is geen twijfel maar vastlopen.
- Twee desktopbezoekers (19 en 27 november) sloten na het overzicht het venster, klikten op "Offerte" in de header en stuurden binnen 3 minuten wél een Perilex-aanvraag via het contactformulier. Zij wilden dus verzenden.
- In de hele database staat geen enkele aanvraag die via de Perilex-flow is binnengekomen. De groepenkastflow leverde er wel een op (12 december).

Nagespeeld in de browser, zonder iets te versturen:

- Op 390×664 (telefoon met adresbalk) en op een laptop van 1280×800 staat de vink "VoltFix mag contact met me opnemen" onder de vaste onderbalk, buiten beeld.
- Tik je op "Aanvraag afronden" zonder vink, dan verschijnt "Bevestig je toestemming om verder te gaan." ónder de onderbalk. Op het scherm verandert niets. Ook op een groot scherm valt de melding achter de balk.
- Hetzelfde geldt voor elke andere foutmelding op die plek (beveiligingscontrole, verbinding).
- De knop is niet uitgeschakeld; foto's zijn niet verplicht; naam, telefoon en adres worden in eerdere stappen gecontroleerd.
- De groepenkastflow heeft dit niet omdat de vink daar als verplicht veld is gemarkeerd: de browser scrolt er zelf naartoe.

Niet te bewijzen: mislukte verzendpogingen worden nergens vastgelegd, dus er zijn geen foutmeldingen in logs of conversion_events. Of de server een Perilex-aanvraag accepteert is in de praktijk nog nooit gebleken.

### Fix (`src/components/perilex-booking.tsx`, `src/components/booking/booking-shell.tsx`)

1. Bij verzenden zonder vink: naar de vink scrollen, die markeren en de melding er direct onder tonen.
2. Elke foutmelding in het aanvraagvenster scrolt automatisch in beeld (geldt ook voor de groepenkastflow).
3. Op het overzicht komt boven de regels één zin: **Controleer je gegevens, vink onderaan de toestemming aan en rond je aanvraag af.**
4. Prijs in de onderbalk wordt op 390 px afgekapt ("€145,20 incl. b"): tekst mag over twee regels.
5. Vastleggen waarom een verzendpoging mislukt (alleen de reden, bijv. "toestemming ontbreekt" of "beveiligingscontrole", geen persoonsgegevens), zodat dit voortaan zichtbaar is.

De vink blijft verplicht en staat nooit vooraf aan.

Na het bouwen: één volledige testaanvraag in testmodus (gemarkeerd als test, alleen naar de groep "VoltFix TEST") om te bevestigen dat de server een Perilex-aanvraag accepteert. Dat doe ik alleen met jouw akkoord op dit plan.

### Groepenkast, stap 1 (pakketkeuze)

Bevinding: het scherm opent zonder vraag, met alleen "1-fase basis / 3-fase basis / 3-fase uitgebreid" en een uitgeschakelde knop "Kies eerst een pakket". Wie niet weet of hij 1- of 3-fase heeft, kan niet verder; de uitweg "Ik weet het niet, check mijn foto." staat onderaan en oogt als vierde pakket. De afhakers bleven 2 tot 10 minuten op de pagina, dus het waren geen wegklikkers. Het aantal is klein (5 echte bezoekers; vier bezoeken van ±1 seconde op 13 december zijn geen mensen), dus dit is een aannemelijke oorzaak, geen bewijs.

Fix (`src/components/booking/steps/groepenkast-package.tsx`, alleen tekst en volgorde, geen prijzen):

- Vraag erboven: **Welke groepenkast past bij je woning?** (EN: **Which fuse box fits your home?**)
- Hulpregel: **Weet je niet of je 1-fase of 3-fase hebt? Kies "Ik weet het niet" — wij bepalen het aan de hand van een foto.** (EN: **Not sure whether you have single-phase or three-phase? Choose "I'm not sure" — we work it out from a photo.**)
- "Ik weet het niet, check mijn foto." krijgt een regel eronder: **Je krijgt de vaste prijs na de fotocontrole.** (EN: **You get your fixed price after the photo check.**)

Pakketten, bedragen en de overige stappen blijven gelijk.

## Controle na het bouwen

- 390 px en 1280 px: cookiebalk (hoogte, knoppen gelijk, belbalk en hero-knoppen vrij) op home, spoed, /elektricien-amsterdam, Perilex en groepenkast, NL en EN.
- Alle belknoppen uit de tabel: rood; WhatsApp: groen.
- /elektricien-amsterdam: nieuwe hero, links werken; Engelse pagina onveranderd.
- Perilex-overzicht op 390×664 en 1280×800: verzenden zonder vink toont de melding in beeld.
- Bestaande tests plus een test voor "zonder toestemming wordt niets verzonden".

## Technische details

- De cookiebalk leest de hoogte van de mobiele onderbalk (CSS-variabele gezet door `mobile-cta-bar.tsx`) en plaatst zich daarboven; de regel die de belbalk verbergt bij open melding vervalt.
- Belknoppen: losse klassen (`bg-primary`, `bg-whatsapp`, `#E11D48`) vervangen door `Button variant="call"` of `buttonVariants({ variant: "call" })`; `data-gtm`, `gtm-cta-call` en `track("call", …)` blijven ongemoeid.
- `AdsHeroBlock` krijgt `mode="planned"` (default blijft het spoedblok); `CallQuoteActions` krijgt `plannedFirst`. Bedragen via `prices.hourly` en `prices.groepenkastFrom` met `perHourNl`/`fromNl`.
- Fouten: `useEffect` op `error` → `scrollIntoView({ block: "center" })`; vink krijgt `ref`, `aria-invalid` en `aria-describedby`.
- Meting: nieuw `trackBooking('booking_submit_failed', { reason })` naar de dataLayer plus `markAdVisitAction('submit_fail')`; geen wijziging aan Ads-conversies.
