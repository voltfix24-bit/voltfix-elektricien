# Week 1 SEO-stappenplan: drie wijzigingen

Alleen de onderstaande teksten en links. Geen publicatie. Geen wijzigingen aan title, meta, schema, prijzen, tracking, formulieren, menu, footer, Engelse pagina's of andere routes.

## Wat ik in de huidige code aantrof

- Homepage-H1 is nu "Storing in Amsterdam? / Bel direct, 24/7 bereikbaar." (src/routes/index.tsx, regel 275-279). De title is al "Elektricien Amsterdam | 24/7 spoed & installatie | VoltFix".
- De homepage heeft geen enkele link naar /3-fase-aansluiting-amsterdam.
- /groepenkast-amsterdam linkt al naar die pagina, in het uitlegblok "1-fase of 3-fase — wat heb ik nodig?", met linktekst "3-fase aansluiting Amsterdam" (src/lib/groepenkast.ts, regel 153).
- /perilex-amsterdam linkt er ook al naar, in de alinea "Meer achtergrond", met linktekst "3-fase aansluiting" (src/components/perilex-page.tsx).
- /perilex-amsterdam bevat geen stappenplan meer. De zeven stappen staan nog wel in de schema-data van /perilex-zelf-aansluiten (noindex) en in de wizard.
- /perilex-stekker linkt al vier keer naar /perilex-amsterdam, maar nergens met de linktekst "perilex aansluiten in Amsterdam".

Gevolg voor wijziging 2: op groepenkast en perilex komt er geen tweede link bij; ik pas daar alleen de linktekst aan. Zo blijft het één link per pagina.

## 1. Homepage-H1

Bestand: src/routes/index.tsx

Nieuwe H1, twee regels, zelfde opmaak en kleuren als nu:

```text
Regel 1 (donker):  Elektricien Amsterdam
Regel 2 (kleur):   Storing? Bel direct, 24/7 bereikbaar.
```

Ongewijzigd: de alinea eronder, bel- en WhatsApp-knoppen, title, meta description, schema, alle andere pagina's (ook /en-gb).

## 2. Links naar /3-fase-aansluiting-amsterdam

Homepage — src/routes/index.tsx, sectie Tarieven, de inleidende zin onder de kop. Nieuw:

```text
Je krijgt altijd een vaste prijs vooraf, afgestemd op jouw situatie. Heb je meer
vermogen nodig voor inductie, een laadpaal of een warmtepomp? Lees dan eerst over
een [3-fase aansluiting in Amsterdam].
```

/groepenkast-amsterdam — src/lib/groepenkast.ts, uitlegblok "1-fase of 3-fase — wat heb ik nodig?". Linktekst wordt:

```text
3-fase aansluiting in Amsterdam        (was: 3-fase aansluiting Amsterdam)
```

/perilex-amsterdam — src/components/perilex-page.tsx, alinea "Meer achtergrond". Linktekst wordt:

```text
3-fase aansluiting in Amsterdam        (was: 3-fase aansluiting)
```

Ongewijzigd: menu, footer, dienstenkaarten, tariefkaarten, de Engelse linkteksten, de pagina /3-fase-aansluiting-amsterdam zelf.

## 3. Perilex-stappenplan terug op /perilex-amsterdam

Bestand: src/components/perilex-page.tsx. Nieuwe sectie, alleen op de Nederlandse pagina, tussen "Stekker, wandcontactdoos, kookgroep en netaansluiting" en de veelgestelde vragen. Gewone tekst, geen HowTo-schema, geen wizard.

Kop (H2):

```text
Perilex aansluiten: stap voor stap (2-fase en 3-fase)
```

Inleiding:

```text
Een Perilex aansluiten gaat in zeven stappen. De volgorde is dezelfde bij een
2-fase en een 3-fase aansluiting; het verschil zit in het aantal fasen dat
werkelijk is aangesloten en in de bruggen op het aansluitblok van het apparaat.
```

Veiligheidswaarschuwing (opvallend blok direct onder de inleiding):

```text
Let op: stap 1 gebeurt onder spanning en een fout in de bruggen kan het apparaat
of de installatie beschadigen. Heb je geen ervaring met elektra, geen goedgekeurde
dubbelpolige spanningstester of geen aardlekschakelaar op de groep? Sluit dan niet
zelf aan. Bij een warme aansluiting, brandlucht of vonken: gebruik het apparaat
niet en bel ons.
```

De zeven stappen (genummerde lijst, tekst overgenomen uit de versie van vóór 26 juli):

1. Meet de configuratie — met een dubbelpolige spanningstester vaststellen welke contacten fase (L) en nul (N) zijn; bedrading markeren.
2. Spanning eraf — de juiste groep uitschakelen en met de tester controleren dat de aansluiting spanningsloos is.
3. Kabel voorbereiden — buitenmantel en aders op lengte strippen; aardader (geel-groen) iets langer laten.
4. Aders op kleurcode aansluiten — elke ader op de gemarkeerde klem in de stekker; geen blank koper buiten de klem.
5. Trekontlasting vastzetten — kabelklem op de buitenmantel, nooit op losse aders.
6. Bruggen op het apparaat instellen — volgens het fabrikantschema voor 1-, 2- of 3-fase, passend bij de gemeten configuratie.
7. Sluiten en controleren — stekker dichtschroeven, alles controleren, dan pas de groep inschakelen en testen.

Korte alinea eronder:

```text
2-fase of 3-fase? Bij 2-fase wordt het vermogen over twee fasen verdeeld; dat is
bij de meeste inductiekookplaten voldoende. Bij 3-fase wordt de belasting over drie
fasen verdeeld, wat een zwaar fornuis of een grote kookplaat kan vragen. Het
fabrikantschema van je apparaat en de aanwezige bedrading bepalen welke variant
geldt, niet de vorm van de stekker.
```

CTA onder de sectie: de bestaande knop voor de standaardaanvraag (zelfde knop en tarief als elders op de pagina), met de regel:

```text
Liever laten doen? VoltFix sluit je Perilex aan voor een vast tarief.
```

Tegenstrijdigheid om over te beslissen: de pagina zegt nu, één sectie hoger, "Daarom vragen wij je nooit zelf onder spanning te meten of een afdekking te verwijderen", en /perilex-stekker zegt "Meet niet zelf onder spanning". Stap 1 van het oude stappenplan is juist meten onder spanning. Mijn voorstel: de stappen ongewijzigd terugzetten zoals gevraagd, en die ene zin hoger op de pagina aanpassen naar:

```text
Voor een aanvraag bij VoltFix hoef je niets onder spanning te meten of open te maken.
```

Dan spreekt de pagina zichzelf niet meer tegen. /perilex-stekker laat ik op dit punt ongemoeid. Wil je stap 1 liever herschreven zien als "laat de configuratie vaststellen" zonder meetinstructie, keur het plan dan af met die opmerking.

/perilex-stekker — src/routes/perilex-stekker.tsx, sectie "Veiligheid: wat mag je zelf en wat niet?", één zin erbij aan het eind van de eerste alinea:

```text
Het stappenplan en de tarieven staan op de pagina [perilex aansluiten in Amsterdam].
```

Ongewijzigd: /perilex-zelf-aansluiten (blijft noindex met wizard), de Engelse Perilex-pagina, prijzen en prijsweergave, aanvraagdialoog, FAQ en schema van /perilex-amsterdam, overige links op /perilex-stekker.

## Technische details

- Gewijzigde bestanden: src/routes/index.tsx, src/lib/groepenkast.ts (alleen het NL-label), src/components/perilex-page.tsx, src/routes/perilex-stekker.tsx.
- De nieuwe Perilex-sectie rendert alleen bij `lang === 'nl'`; de staptekst komt als constante in perilex-page.tsx (of perilex-content.ts) en wordt niet aan `howToSchema` gekoppeld.
- Controle na de bouw: build-log, en in de preview op 390 px en 1280 px: H1 van /, de drie 3-fase-links met exacte linktekst, de nieuwe H2 met zeven stappen op /perilex-amsterdam, afwezigheid ervan op /en-gb/perilex-amsterdam, en de nieuwe link op /perilex-stekker.
- Eén commit, niet publiceren.
