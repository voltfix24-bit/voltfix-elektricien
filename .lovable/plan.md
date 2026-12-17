# Week 2 SEO-stappenplan

Alleen de punten hieronder. Geen publicatie. Geen wijzigingen aan prijzen, schema-structuur, tracking-code, menu, footer of Engelse pagina's. Alle bedragen komen uit de bestaande prijsdata (src/lib/pricing.ts); waar geen bedrag bestaat staat "op offerte".

## 1. "Meterkast" op /groepenkast-amsterdam

Bestanden: src/lib/groepenkast-seo.ts (title), src/components/groepenkast-page.tsx (H1 en introzin), src/lib/groepenkast.ts (FAQ). Alleen Nederlands.

```text
Title (was: Groepenkast vervangen Amsterdam | Vaste prijs vanaf € 695 | VoltFix)
  Groepenkast of meterkast vervangen Amsterdam | vanaf € 695 | VoltFix

H1 (was: Groepenkast vervangen in Amsterdam)
  Groepenkast of meterkast vervangen in Amsterdam

Introzin (was: All-in pakketten vanaf € 695 incl. montage, materiaal en 21% btw.)
  Een nieuwe groepenkast in je meterkast: all-in pakketten vanaf € 695
  incl. montage, materiaal en 21% btw.
```

Nieuwe FAQ, direct na "Wat kost een groepenkast vervangen in Amsterdam?":

```text
Wat kost een nieuwe meterkast?
Met een nieuwe meterkast wordt meestal een nieuwe groepenkast bedoeld: de kast
met installatieautomaten en aardlekbeveiliging in je meterkast. Die vervangen wij
all-in vanaf € 695 (1-fase basis, 6–8 groepen). Een 3-fase basispakket kost € 845
en een uitgebreide 3-fase kast met 10–12 groepen € 1095, inclusief materiaal,
montage en 21% btw. De meter en de hoofdaansluiting zijn van de netbeheerder;
werk daaraan valt buiten onze prijs. [bestaande disclaimerregel]
```

De bedragen worden uit de bestaande prijsvelden gelezen, niet ingetypt. De vraag komt automatisch mee in de bestaande FAQ-gegevens voor zoekmachines; de opbouw daarvan verandert niet.

Ongewijzigd: meta description, pakketten en prijzen, prijscalculator, knoppen, de bestaande vraag "Wat is het verschil tussen een meterkast en een groepenkast?", de Engelse pagina.

## 2. Spoed ontvlechten

Bestand: src/data/locations.ts

```text
Zuid (was: Elektricien Amsterdam Zuid | Spoed 24/7 | VoltFix)
  Elektricien Amsterdam Zuid | Jaren '30 woningen & Zuidas | VoltFix

West (was: Elektricien Amsterdam West | Spoed & Groepenkast | VoltFix)
  Elektricien Amsterdam West | Bovenhuizen & portiekwoningen | VoltFix
```

Oost (was: Elektricien Amsterdam Oost | 24/7 Spoed | VoltFix)
  Elektricien Amsterdam Oost | Portieken & nieuwbouw | VoltFix

Noord (was: Elektricien Amsterdam Noord | Spoed & Laadpaal | VoltFix)
  Elektricien Amsterdam Noord | Tuindorpen, lofts & laadpaal | VoltFix

De Pijp (was: Elektricien De Pijp Amsterdam | Spoed & Horeca | VoltFix)
  Elektricien De Pijp Amsterdam | Bovenhuizen & horeca | VoltFix

IJburg (was: Elektricien IJburg Amsterdam | Laadpaal & Spoed | VoltFix)
  Elektricien IJburg Amsterdam | Nieuwbouw & laadpaal | VoltFix

Amstelveen (was: Elektricien Amstelveen | Spoed & Groepenkast | VoltFix)
  Elektricien Amstelveen | Rijtjeswoningen & appartementen | VoltFix

Diemen (was: Elektricien Diemen | Spoed & Groepenkast | VoltFix)
  Elektricien Diemen | Portiekflats & nieuwbouw | VoltFix
```

Centrum heeft geen "Spoed" in de title en blijft "Elektricien Amsterdam Centrum | Grachtenpanden | VoltFix".

```text
Alle kenmerken komen uit de bestaande intro van de betreffende wijkpagina.

Bestand: src/components/location-page.tsx — één alinea in de lopende tekst, direct na de wijksecties en vóór "Werkgebied in …", op alle wijkpagina's:

```text
Nu geen stroom of kortsluiting? Bel dan direct onze [spoed elektricien in Amsterdam],
dag en nacht bereikbaar.
```

De link gaat naar /spoed-elektricien-amsterdam.

Twee dingen om te weten:
- Onderaan elke wijkpagina staat al een dienstentegel "Spoed elektricien in {wijk}" naar dezelfde pagina. Die laat ik staan; er zijn daarna dus twee links naar de spoedpagina.
- De descriptions met "24/7 spoed" en tekstkoppen zoals "Spoed elektricien in Amsterdam Zuid" blijven staan; alleen de titles veranderen.

Ongewijzigd: H1's, descriptions, teksten en FAQ's van de wijkpagina's, de Engelse wijkpagina's.

## 3. /elektricien-amsterdam voor gepland werk

Bestand: src/routes/elektricien-amsterdam.tsx

```text
H1 (was: Elektricien in Amsterdam — spoed of gepland)
  Elektricien inhuren in Amsterdam voor installatie en renovatie
```

Ongewijzigd: title, description, knoppen, alle overige tekst. De regel boven de H1 ("Spoed of gepland elektrawerk in Amsterdam") en de introzin eronder ("Bij spoed binnen 60 minuten in heel Amsterdam. Gepland werk met een prijs vooraf.") noemen spoed nog; die laat ik staan omdat je alleen de H1 noemde. Zeg het als die mee moeten.

## 4. /3-fase-aansluiting-amsterdam uitbreiden

Bestand: src/routes/3-fase-aansluiting-amsterdam.tsx

De pagina heeft al een sectie "De rol van de netbeheerder versus de elektricien" met dezelfde inhoud. Om dubbele tekst te voorkomen vervang ik die sectie door de nieuwe; de tweede sectie komt er direct onder.

Sectie A — kop:

```text
3-fase aansluiting aanvragen: wat doet Liander, wat doet de elektricien
```

Inhoud (samenvatting):
- Liander (netbeheerder in Amsterdam): alles tot en met de hoofdaansluiting en de meter. Verzwaren van 1×35A naar 3×25A, meter plaatsen of omruilen. Je vraagt de verzwaring bij Liander aan; Liander heeft een eigen planning.
- VoltFix (elektricien): alles na de meter. Groepenkast ombouwen met 3-fase hoofdschakelaar, aardlekschakelaars per fase, groepsindeling, doormeten en opleveren volgens NEN 1010.
- Volgorde in drie stappen: eerst je vermogen laten berekenen, dan de verzwaring aanvragen bij Liander, daarna de ombouw van de groepenkast.
- De verzegeling van de hoofdaansluiting blijft dicht; daar werkt alleen de netbeheerder aan.

Sectie B — kop:

```text
Wat kost een 3-fase aansluiting
```

Inhoud (alle bedragen uit bestaande prijsdata, zelfde als de prijstabel op de pagina):

```text
- Meterkast-check en advies: € 90
- Ombouw van de groepenkast naar 3-fase: vanaf € 845, incl. materiaal en montage
- Extra groep voor kookplaat of laadpaal: vanaf € 275
- Nieuwe bekabeling, verplaatsing of bouwkundig werk: op offerte
- Verzwaring van de hoofdaansluiting: kosten van de netbeheerder. Die betaal je
  rechtstreeks aan Liander en vallen buiten onze prijs.
Alle bedragen incl. btw voor particulieren. Je krijgt altijd eerst een vaste prijs.
```

Er staat geen Liander-bedrag in de code, dus er komt ook geen bedrag op de pagina.

Ongewijzigd: title, H1, intro, prijstabel, FAQ's, overige secties en links.

## 5. 404's omleiden (301)

Bestand: src/routes/__root.tsx, de bestaande lijst met oude adressen.

```text
/en-gb/elektricien-amsterdam-centrum  → /en-gb/electrician-amsterdam-centre
/en-gb/elektricien-amsterdam-ijburg   → /en-gb/elektricien-amsterdam
/en-gb/elektricien-amsterdam-de-pijp  → /en-gb/elektricien-amsterdam
/en-gb/perilex-stekker                → /en-gb/perilex-amsterdam
/en-gb/blog                           → /en-gb
/en-gb/contact-us                     → /en-gb/contact
```

Voor IJburg en De Pijp bestaat geen Engelse wijkpagina; alleen Centrum heeft er een. /feed/atom en het oude blogbericht blijven 404.

## 6. Onderzoek: worden aanvragen in GA4 gemeten?

Alleen onderzocht, niets gewijzigd.

Wat de code doet:

| Moment | /groepenkast-amsterdam | /perilex-amsterdam |
|---|---|---|
| Klik op de aanvraagknop | Stuurt `request_quote` naar GA4 | Knoppen op de pagina sturen alleen `cta_clicked` naar de tagcontainer, niet `request_quote`. Alleen de vaste knop onderaan op mobiel stuurt `request_quote`. |
| Aanvraag verzonden | Stuurt `schedule_request_success` naar de tagcontainer. Er gaat geen `generate_lead` naar GA4. | Stuurt `quote_submitted` naar de tagcontainer en `generate_lead` naar GA4. |

Wat de eigen registratie van de site laat zien (laatste 28 dagen, bots uitgesloten, onafhankelijk van cookietoestemming):
- /groepenkast-amsterdam: 7 keer `request_quote`, 0 verzonden aanvragen.
- /perilex-amsterdam: 3 keer `request_quote`, 0 verzonden aanvragen.

Conclusie:
- Er is in die periode via beide pagina's geen online aanvraag afgerond. Nul afgeronde aanvragen in GA4 klopt dus met de werkelijkheid.
- De 10 klikken zijn wel naar GA4 gestuurd maar tellen daar niet als key event. Dat komt door een van twee dingen die ik vanuit de code niet kan zien: `request_quote` is in GA4 niet als key event gemarkeerd, of deze bezoekers gaven geen cookietoestemming.
- Twee echte gaten in de meting: een verzonden groepenkastaanvraag bereikt GA4 alleen als de tagcontainer `schedule_request_success` doorzet, en de gewone knoppen op de Perilex-pagina sturen geen `request_quote`.

Punt 1 van de oplossing ligt in GA4 zelf: controleren dat `request_quote` en `generate_lead` daar als key event staan gemarkeerd. Dat kan ik niet vanuit de code doen.

De 2 seconden betrokkenheid op de groepenkastpagina verklaart dit onderzoek niet.

## 7. Meetfixes (alleen deze twee)

Verzonden groepenkastaanvraag — src/lib/analytics.ts en src/components/groepenkast-booking.tsx:
- Na een geslaagde groepenkastaanvraag gaat naast het bestaande `schedule_request_success` ook één keer `generate_lead` naar GA4, met hetzelfde aanvraagnummer als bij Perilex.
- Dit geldt alleen voor de groepenkastaanvraag. De afspraakplanner op andere pagina's blijft zoals hij is.

Aanvraagknoppen op /perilex-amsterdam — src/components/perilex-page.tsx:
- Elke aanvraagknop op de pagina stuurt bij een klik `request_quote`, met de plek van de knop erbij, naast het bestaande `cta_clicked`.
- De vaste mobiele knop stuurt nu al `request_quote`; ik zorg dat die klik niet dubbel telt.

Gevolgen om te kennen:
- `request_quote` op de Perilex-pagina gaat via dezelfde weg als op de groepenkastpagina. Dat betekent dat ook het bijbehorende Google Ads-klikevent meegaat en dat de klik in de eigen registratie van de site komt. De tellingen voor Perilex gaan daardoor omhoog ten opzichte van eerdere weken.
- Als `generate_lead` uit GA4 in Google Ads als conversie is geïmporteerd, telt een groepenkastaanvraag daar straks mee. In Google Ads zelf wijzig ik niets.

Verder verandert er niets aan tracking: geen nieuwe eventnamen, geen wijziging aan toestemming, tagcontainer of Google Ads.

## 8. Onderzoek voor het eindverslag: waar haken bezoekers af?

Alleen lezen, geen wijziging aan de aanvraagflow. Uit de eigen registratie van de site (laatste 28 dagen, bots uitgesloten) tel ik per pagina hoeveel bezoekers elke stap van de aanvraagflow bereikten: klik op de knop, flow gestart, elke voltooide stap, aanvraag verzonden. In het eindverslag staat de telling per stap en de stap met de grootste uitval. Als de stappen niet per stap in de registratie staan, meld ik dat en geef ik wat wel beschikbaar is.

## Technische details

- Gewijzigde bestanden: src/lib/groepenkast-seo.ts, src/components/groepenkast-page.tsx, src/lib/groepenkast.ts, src/data/locations.ts, src/components/location-page.tsx, src/routes/elektricien-amsterdam.tsx, src/routes/3-fase-aansluiting-amsterdam.tsx, src/routes/__root.tsx, en voor de meetfixes src/lib/analytics.ts, src/components/groepenkast-booking.tsx, src/components/perilex-page.tsx.
- Bestaande tests die op de oude title, H1 of het aantal FAQ's controleren werk ik bij; ik voeg een kleine test toe voor de zes nieuwe omleidingen als de lijst al getest wordt.
- Meetfixes: een optionele vlag op de bestaande lead-melding zodat alleen de groepenkastaanvraag `generate_lead` meestuurt; op de Perilex-pagina de bestaande klikmelding aanroepen in `start()`, met de bestaande dedupe voor de mobiele knop. Beide krijgen een kleine test.
- Controle: build-log, bestaande tests, en in de preview op 390 px en 1280 px de nieuwe titles, H1's, koppen en linktekst; de zes oude adressen moeten met 301 op het doel uitkomen.
- Eén commit, niet publiceren.
