# Contract Sparky, versie 2

Dit spreekt het scherm (Claude) af met de achterkant (Codex). Wie iets wil wijzigen, wijzigt eerst dit bestand in een eigen PR.
De vaste regels in `WERKWIJZE.md` en `AGENTS.md` gaan voor. Namen van velden zijn Nederlands, vaste waarden zijn codes. Teksten worden nooit als code gebruikt.

## 1. Keuzes in het kort

1. **Tikken werkt zonder server.** Het huis, de vragen, de check en de prijs lopen in de browser. Alleen eigen tekst, een vraag aan kantoor en de aanvraag gaan naar de server.
2. **De AI schrijft niets aan klanten.** Hij herkent alleen wat de klant bedoelt en kiest een goedgekeurd antwoord. De klant ziet letterlijk de goedgekeurde tekst.
3. **Bedragen staan niet in antwoorden.** Er staat een prijssleutel, code vult het bedrag in.
4. **Foto's gaan in stap 1 niet naar de AI**, want er kan een naam of adres op staan. Ze gaan mee met de aanvraag. De foto-uitleg uit het ontwerp vervalt dus voorlopig.
5. **Er komt geen tweede aanvraagroute.** Een aanvraag gaat naar het bestaande `/api/public/quote-request`.
6. **Elke dienst heeft dezelfde vorm.** Zie paragraaf 8. Een dienst erbij verandert het gesprek niet.
7. **De homepage zelf wijzigt pas bij de livegang.** Tot dan staat alles op de testpagina. Opdracht 2 levert de schakelaar los, met tests.

## 2. Wie maakt welke bestanden

| Bestand | Maker |
|---|---|
| `src/lib/sparky/contract.ts`: types en codes uit dit document, plus zod-schema's | Claude, opdracht 3 |
| `src/lib/sparky/gevaar.ts`: `vindGevaar(tekst): GevaarSoort \| null`, zonder netwerk, voor browser en server | Claude, opdracht 3 |
| `src/lib/sparky/diensten/*`: één definitie per dienst | Claude, opdracht 3, 9 en 11 |
| `src/lib/sparky/tarief.ts`: kantooruren en bedragen, voor browser en server | Claude, opdracht 3 |
| `src/lib/sparky/` overige gespreksregels en NL/EN-teksten | Claude, opdracht 3 |
| `src/components/sparky/*`, `src/routes/_authenticated/admin.sparky.tsx`, `src/routeTree.gen.ts` | Claude, opdracht 3 |
| `src/lib/sparky/schakelaar.server.ts`, `src/lib/sparky/schakelaar.functions.ts` | Codex, opdracht 2 |
| `src/lib/sparky/gesprek.server.ts`: gesprek maken, eigenaar controleren, lezen en schrijven | Codex, opdracht 2 |
| `scripts/migrations-pending/<datum>-sparky.sql` | Codex, opdracht 2 |
| `src/routes/api/public/sparky/*`, AI, maskeren en prijscontrole | Codex, opdracht 4 |
| Aanvraagroute, omzetting naar bestaande diensten en concept-offerte | Codex, opdracht 6, 10 en 12 |

In opdracht 2 wijzigt Codex `src/routes/index.tsx`, `src/routes/en-gb.index.tsx`, `routeTree.gen.ts` en bestaande tabellen niet. De migratie staat in `migrations-pending`, zodat mergen niets op de echte database uitvoert.

## 3. Schakelaar

- Servergeheim `SPARKY_HOMEPAGE`. Alleen exact `aan` is aan. Ontbreekt hij, is hij anders of gaat er iets fout: uit.
- `isSparkyAan(): boolean` op de server. `getSparkyAan()` is de server-functie voor een latere homepage-loader. Zij geeft `{ aan: boolean }`, gooit nooit een fout en wordt niet in een cache bewaard.
- Staat hij uit, dan geven alle `/api/public/sparky/*`-routes 404, behalve voor een ingelogde beheerder (`Authorization: Bearer`, `has_role` = `admin`). Zo werkt de testpagina wel.
- Ingelogd zijn is niet genoeg: ook de testpagina zelf controleert de beheerdersrol.

## 4. Gesprek en eigenaar

- De browser maakt vóór het eerste bericht of de eerste vraag één gesprek met `POST /api/public/sparky/gesprek` (body `{ "taal": "nl" }`, antwoord 204) en wacht daarop. Gelijktijdige aanroepen in de browser delen dezelfde belofte. Is er al een geldige cookie, dan blijft dat gesprek staan. `/bericht` en `/vraag` maken nooit zelf een gesprek: zonder geldige cookie is het 409 `geen_gesprek`.
- Wie alleen tikt, laat niets achter tot de aanvraag.
- De server maakt een willekeurige sleutel van 32 bytes en zet die in cookie `sparky_gesprek`: `HttpOnly; Secure; SameSite=Lax; Path=/api/public; Max-Age=2592000`. In de database staat alleen de SHA-256 ervan. Op `localhost` mag `Secure` weg.
- Het pad is `/api/public`, zodat ook de aanvraagroute de cookie krijgt.
- Alleen deze cookie geeft toegang. Een gesprek-id uit de browser wordt nooit gebruikt om iets op te zoeken. Zonder geldige cookie is er geen gesprek, ook geen melding dat het bestaat.
- Elke POST vereist een `Origin` van deze site.
- Statussen: `open`, `gevaar`, `aangevraagd`, `gesloten`.

## 5. Berichten

Alle routes geven JSON en `Cache-Control: no-store`. Fouten: `{ "code": "...", "opnieuwNaSeconden"?: number }`. De browser maakt er zelf een tekst van.

### `POST /api/public/sparky/bericht`

```ts
type BerichtVraag = {
  berichtId: string        // UUID uit de browser; herhalen geeft hetzelfde antwoord
  tekst: string            // 1 t/m 400 tekens
  taal: 'nl' | 'en'
  context: { stap: Stap; dienst: Dienst | null; vraag: string | null }  // geen contactgegevens
}

type BerichtAntwoord = { berichtId: string } & (
  | { soort: 'gevaar'; gevaar: GevaarSoort }
  | { soort: 'dienst'; dienst: Dienst; ingevuld: Antwoorden }   // zie paragraaf 8
  | { soort: 'antwoord'; antwoordId: string; versie: number; tekst: string }
  | { soort: 'nagevraagd'; vraagId: string }
  | { soort: 'reclame' }
)
```

Volgorde op de server, zonder uitzondering:

1. Toegang, `Origin`, lengte en limiet.
2. `vindGevaar(tekst)`. Raak: status `gevaar`, antwoord `gevaar`, klaar. Er is geen AI-aanroep.
3. Maskeren (paragraaf 9). Alleen de gemaskeerde tekst wordt bewaard en gaat verder.
4. Vaste herkenning en kennisbank, daarna zo nodig de AI. De AI geeft alleen codes en een `antwoordId` terug. Onbekende codes vervallen. Geeft de AI `gevaar`, dan is het antwoord `gevaar`.
5. Controle van het gekozen antwoord: goedgekeurd, juiste taal, bedragen kloppen, geen aankomsttijd.
6. Lukt stap 4 of 5 niet, dan `nagevraagd`. De server maakt zelf de vraag aan kantoor en een kennisgat.

- Een gesprek met status `gevaar` geeft op elk nieuw bericht weer `gevaar`, tot de klant bewust opnieuw begint (`DELETE /gesprek`).
- Bij `reclame` wordt de tekst niet bewaard, niet geleerd en niet doorgestuurd.
- `ingevuld` bevat alleen antwoorden met bekende codes van die dienst. Het scherm vult daarmee aan wat nog leeg is en overschrijft nooit wat de klant zelf tikte.
- Uitval van de AI is geen fout voor de klant: het antwoord wordt `nagevraagd`.
- Dezelfde `berichtId` met andere tekst: 409 `ander_bericht`.
- De browser mag eerst zelf herkennen met dezelfde functie als de server. Lukt dat, dan gaat er niets naar de server.
- De browser controleert `vindGevaar` ook zelf, vóór het versturen. Het gevaarscherm werkt dus zonder internet. Tikken op een antwoord met `gevaar` geeft hetzelfde scherm.

| Code | HTTP | Browser doet |
|---|---|---|
| `ongeldig` | 400 | Tekst laten staan, vragen om het korter of anders te typen |
| `geen_toegang` | 404 | Sparky-invoer verbergen, knoppen blijven |
| `geen_gesprek` | 409 | Gesprek maken, één keer opnieuw met dezelfde `berichtId` |
| `ander_bericht` | 409 | Nieuwe `berichtId`, één keer opnieuw |
| `te_veel` | 429 | Melding, knoppen blijven werken |
| `storing` | 503 | Melding, tekst laten staan, knoppen blijven werken |

Limiet: 20 berichten per gesprek per 10 minuten en 60 per bezoeker (gehasht IP) per uur. Daarnaast een dagmaximum voor AI-aanroepen; daarboven wordt het `nagevraagd`.

### `GET /api/public/sparky/gesprek`

Voor herladen en voor antwoorden van kantoor. Geen gesprek: `{ "gesprek": null }`.

```ts
type GesprekAntwoord = {
  gesprek: null | {
    status: 'open' | 'gevaar' | 'aangevraagd' | 'gesloten'
    taal: 'nl' | 'en'
    berichten: { id: string; van: 'klant' | 'sparky' | 'kantoor'; tekst: string; op: string }[]
    vragen: { id: string; status: 'open' | 'beantwoord'; antwoord: string | null; beantwoordOp: string | null }[]
  }
}
```

Herladen herstelt alleen de chatgeschiedenis en open vragen, niet de aangetikte stappen of foto's.
De browser vraagt dit op bij openen, en bij een open vraag elke 15 seconden zolang de pagina zichtbaar is. Na 5 minuten elke minuut.

### `DELETE /api/public/sparky/gesprek`

Sluit het gesprek en wist de cookie. Verwijdert geen gegevens. Antwoord: 204.

## 6. Vraag aan kantoor

`POST /api/public/sparky/vraag` is voor een lopende klus of garantie, en als de klant zelf een vraag wil stellen.

```ts
type VraagVraag = { vraagId: string; tekst: string; taal: 'nl' | 'en'; kenmerk?: string }
type VraagAntwoord = { vraagId: string; status: 'open' } | { soort: 'gevaar'; gevaar: GevaarSoort }
```

- `tekst` is 1 t/m 1000 tekens. `kenmerk` is een naam of offertenummer, hoogstens 80 tekens. Het wordt apart bewaard en gaat nooit naar de AI.
- Gevaarregel, limiet en herhalen werken als bij een bericht.
- De klant ziet: "Ik vraag het na. Het antwoord komt hier in de chat." Geen tijd erbij en geen belaanbod.
- Kantoor antwoordt via beheerfuncties (opdracht 7): `beantwoordVraag({ id, tekst })`. `id` is altijd de wereldwijd unieke `sparky_vragen.id`. De `vraagId` uit de browser dient alleen om herhalen te herkennen. Eén vraag heeft één antwoord; een tweede poging krijgt een nette melding.
- Bij opslaan controleert de server bedragen en aankomsttijden. Klopt iets niet, dan ziet kantoor welk stuk en wordt niets verstuurd.
- Een antwoord van kantoor geldt alleen voor die klant. "Gebruik voortaan ook" maakt een **voorstel**; pas na goedkeuring van Hassan is het een antwoord van Sparky.
- Een melding buiten de backoffice (mail, Telegram, WhatsApp) zit hier niet in. Dat is een keuze voor Hassan.

## 7. Antwoorden en prijzen

- Een antwoord heeft een vaste `code`, zoals `storing_prijs`, en versies. Een versie heeft `tekst_nl`, `tekst_en`, `bron`, `voorbeeldvragen` en status `voorstel`, `goedgekeurd`, `afgewezen` of `vervallen`.
- Er is hoogstens één goedgekeurde versie per antwoord. Goedkeuren laat de vorige vervallen. De inhoud van een goedgekeurde of vervallen versie kan niet meer wijzigen (databaseregel). Wie en wanneer wordt bewaard.
- Een bedrag staat er als `{{prijs:emergencyFirstHour}}`. Toegestaan zijn de sleutels van `prices` in `src/lib/pricing.ts` en `perilex:<sleutel>` via `perilexConsumerAmount`. De opmaak volgt de taal.
- Een los bedrag in de tekst (`€`, `euro`, `EUR`, `,-`) of een onbekende sleutel wordt bij opslaan geweigerd en bij tonen nogmaals tegengehouden.
- Aankomsttijden worden geweigerd met de patronen uit `scripts/check-response-promise.mjs`, als gedeelde functie in `src/lib/sparky/`. Dat script zelf controleert alleen bestanden. "Factuur binnen 14 dagen" mag.

## 8. Diensten, werkbon en aanvraag

### Eén vorm voor elke dienst

Elke dienst is één bestand in `src/lib/sparky/diensten/` met een `DienstDefinitie`. Het gesprek, het scherm, de opslag en de aanvraag kennen alleen deze vorm. Een dienst toevoegen is: zo'n bestand maken, hem in de lijst zetten en testen. Het gesprek verandert dan niet.

```ts
type Dienst = 'storing' | 'groepenkast' | 'perilex' | 'laadpaal' | 'keuken' | 'renovatie' | 'stopcontact_verlichting' | 'keuring'
type Tekst = { nl: string; en: string }

type DienstDefinitie = {
  dienst: Dienst
  versie: number                       // omhoog bij andere vragen of codes
  naam: Tekst
  actief: boolean                      // uit: Sparky biedt hem niet aan en de server weigert hem (403)
  vragen: Vraag[]                      // in volgorde
  controle?: (a: Antwoorden) => Controle | null   // veilige check vooraf, nu alleen bij storing
  uitkomst: (a: Antwoorden, nu: Date) => Uitkomst
  extras?: Optie[]                     // "Handig erbij", pas ná de prijs
}

type Vraag = {
  code: string
  titel: Tekst
  uitleg?: Tekst                       // één zin: waarom dit telt
  soort: 'keuze' | 'meer' | 'huis' | 'tekst' | 'foto'
  opties?: Optie[]                     // bij keuze en meer
  huis?: { kamers: Kamer[]; apparaten: boolean }  // bij huis
  fotos?: FotoCategorie[]              // bij foto
  tonenAls?: (a: Antwoorden) => boolean
}
type Optie = { code: string; naam: Tekst; gevaar?: GevaarSoort }

type Antwoorden = Record<string, Antwoord>      // sleutel is Vraag.code
type Antwoord =
  | { soort: 'keuze'; code: string }            // altijd ook 'weet_niet'
  | { soort: 'meer'; codes: string[] }
  | { soort: 'huis'; alles: boolean; plekken: { kamer: Kamer; alles: boolean; apparaten: Apparaat[]; anders: string }[] }
  | { soort: 'tekst'; tekst: string }           // hoogstens 200 tekens; `anders` 80
  | { soort: 'foto'; overgeslagen: boolean }    // de bestanden zelf staan los, zie Foto's
```

Regels voor elke dienst, met één test die over alle definities loopt:

- Hoogstens vijf vragen vóór de uitkomst. Elke `keuze` en `meer` heeft `weet_niet`. Is er nog geen foto, dan volgt na `weet_niet` altijd een fotovraag.
- Een vraag die al is beantwoord, door typen of door een eerdere dienst, wordt niet gesteld. `volgendeVraag(definitie, antwoorden)` is de enige plek die dat bepaalt.
- Betekent een vraag bij twee diensten hetzelfde, dan heeft hij dezelfde code en dezelfde opties: `fasen` (`een`, `drie`, `weet_niet`), `foto_meterkast`, `wensen`. Bij wisselen van dienst blijven die antwoorden, de foto's, het adres en de naam staan. De rest vervalt.
- Een optie met `gevaar` stopt het gesprek direct. Zij komt nooit in een werkbon.
- Vragen en opties hebben vaste codes. Een bestaande code krijgt nooit een andere betekenis.
- Bestaan er al codes, dan nemen we die over: `PerilexAnswers`, `OptionId` en `PackageId`.

### Uitkomst en prijs

```ts
type Uitkomst = {
  route: 'monteur' | 'vaste_prijs' | 'offerte_op_afstand' | 'fotobeoordeling' | 'schouw'
  prijs: Prijs | null                  // null: prijs vooraf na foto, offerte of schouw
  schouwprijs: Prijs | null            // alleen als er voor deze dienst al een bedrag bestaat
  letOp: Tekst[]                       // bijvoorbeeld: laadpaal zelf niet inbegrepen
}
type Prijs = {
  vorm: 'eerste_uur' | 'vast' | 'vanaf' | 'per_uur' | 'richtprijs'
  regels: { sleutel: string; aantal: number; centen: number }[]   // inclusief btw
  totaalCenten: number
}
```

| Dienst | Route en prijs | Bron |
|---|---|---|
| `storing` | `monteur`, eerste uur: `emergencyFirstHour`, buiten kantooruren `offHoursFirstHour` | `pricing.ts` |
| `groepenkast` | `offerte_op_afstand` of `schouw`, richtprijs. Laadpaal of warmtepomp: laten beoordelen, geen bedrag | `recalculateGroepenkastPrice`, ongewijzigd |
| `perilex` | Volgt `derivePerilexBookingResult`, ongewijzigd. `safety_call` wordt het gevaarscherm | `perilexCatalog`, getoond via `perilexConsumerMoney` |
| `laadpaal` | `offerte_op_afstand`, vanaf: `laadpaal1PhaseFrom` of `laadpaal3PhaseFrom`. VvE: `schouw` | `pricing.ts` |
| `keuken` | `offerte_op_afstand` als tekening en foto er zijn, anders `schouw`. Geen bedrag | – |
| `renovatie` | `schouw`. Geen bedrag | – |
| `stopcontact_verlichting` | `fotobeoordeling`. Per uur `hourly`; een eigen groep vanaf `groepenkastExtraGroupFrom` | `pricing.ts` |
| `keuring` | `monteur`, vanaf: `keuringWoningFrom` of `keuringHerkeuringFrom` | `pricing.ts` |

- **Schouwprijs**: groepenkast toont `groepenkastSurvey`, perilex toont `site_survey` met btw. De andere diensten hebben nog geen schouwbedrag; daar staat dat de klant het bedrag vooraf hoort. Dit blijft zo tot Hassan een besluit neemt.
- **Kantooruren** zijn maandag t/m vrijdag 08:00 tot 18:00 op de klok van Amsterdam, behalve op Nieuwjaarsdag, tweede paasdag, Koningsdag, Hemelvaart, tweede pinksterdag en beide kerstdagen. Het moment van versturen telt. Het scherm noemt altijd beide storingstarieven.
- Browser en server gebruiken dezelfde `uitkomst`. De server rekent hem opnieuw uit de antwoorden en vergelijkt met `getoond`. Verschil: 409 `{ "success": false, "code": "price_changed", "error": string, "price": Prijs | null }`. Er is dan niets opgeslagen. Het scherm toont de nieuwe prijs en vraagt opnieuw akkoord.

### Werkbon

```ts
type Werkbon = {
  versie: 1
  dienst: Dienst
  dienstVersie: number
  taal: 'nl' | 'en'
  antwoorden: Antwoorden
  check: { vermoeden: Vermoeden; antwoord: 0 | 1 | null } | null   // alleen bij storing
  extras: string[]
  eigenWoorden: string                 // hoogstens 1000 tekens, mag leeg
  voorkeur: { soort: 'zsm' | 'vandaag' | 'morgen' | 'deze_week' } | { soort: 'datum'; datum: string } // JJJJ-MM-DD
  getoond: { route: Uitkomst['route']; prijs: Prijs | null }
  whatsapp: boolean
}
```

De browser stuurt codes. De server controleert elke code tegen de definitie en maakt er de Nederlandse werkbon van, bij storing met materiaalvoorstel. Onbekende dienst, vraag of code: 400. Een oude `dienstVersie`: 409 `vragen_gewijzigd`, het scherm vraagt dan alleen wat ontbreekt. Eigen tekst van de klant zit alleen in `eigenWoorden`, `tekst` en `anders`.

| Type | Codes |
|---|---|
| `Kamer` | `zolder slaapkamer badkamer woonkamer keuken washok meterkast buiten` |
| `Apparaat` | `kookplaat oven vaatwasser quooker afzuigkap koelkast wasmachine droger boiler vloer handdoek ventilator tv dimmer airco cv zon tuinhuis buitenlicht buitenstop laadpaal deurbel licht stop stops` |
| `Vermoeden` | `straat lek groep_uit stop_doorgebrand losse_draad losse_verbinding lamp vocht_buiten cv zonnepanelen apparaat_of_voeding meten` |
| `GevaarSoort` | `rook vonken brandlucht schok water hitte overig` |
| `Stap` | `begin vraag check opgelost uitkomst wanneer adres klaar antwoord nagevraagd kantoorvraag gevaar` |
| `FotoCategorie` | de bestaande `attachmentCategories` |

Vragen bij `storing`: `waar` (huis), `merkt` (`niks slaat knippert weet_niet`, en `heet` met gevaar), `meterkast` (`omlaag terug stoppen niets weet_niet`, en `gek` met gevaar), `foto_meterkast`. De vragen van de andere diensten volgen `DIENSTEN.md`; hun codes legt opdracht 9 en 11 vast in het definitiebestand.

### Versturen

Als multipart naar `/api/public/quote-request`, met de bestaande velden:

- `name`, `phone`, `postalCode`, `locale`, `sourcePath`, `turnstileToken`, `hp`, de klik- en toestemmingsvelden en `idempotencyKey`. De sleutel blijft gelijk bij opnieuw proberen en vernieuwt als de klant iets wijzigt.
- Nieuw veld `sparkyBooking`: `{ "werkbon": Werkbon, "adres": { "straat", "huisnummer", "plaats" } }`. Dit sluit `groupBooking` en `perilexBooking` uit.
- `jobType`, `message` en de voorkeur zet de server zelf uit de werkbon, vóór de bestaande veldcontrole (die `jobType` verplicht). De browser stuurt ze niet mee.
- Bij `groepenkast` en `perilex` zet de server de antwoorden om naar de bestaande `GroupBooking` of `PerilexAnswers` en loopt de aanvraag daarna als die bestaande dienst, met dezelfde prijs, opslag, beoordeling en doorgifte. De werkbon komt erbij. Zo is er één berekening en één route.
- De volledige werkbon en het adres worden opgeslagen en tellen mee in de controle op herhaling (`request_hash`).
- Een adres buiten het vaste gebied mag door. De server zet "buiten vast gebied" op de werkbon en de klant leest dat kantoor kijkt of we kunnen komen.
- Alleen een echte, opgeslagen aanvraag met id wordt via de cookie aan het gesprek gekoppeld; de status wordt dan `aangevraagd`. Spam en piekbeveiliging geven ook `success: true`, maar zonder id. Dat gedrag blijft zo en de klant ziet hetzelfde scherm. Mislukt alleen het koppelen, dan blijft de aanvraag gewoon geldig.
- Een conversie telt alleen bij een antwoord met aanvraag-id, één keer per id, via de bestaande meting. Een herhaling telt niet opnieuw.
- De gevaarregel loopt ook over alle eigen tekst van de klant. Bij gevaar wordt niets als gewone aanvraag opgeslagen; het antwoord is 422 `{ "code": "gevaar" }`.

### Foto's en tekeningen

- Elke dienst gebruikt de bestaande upload per bestand (`/api/public/perilex-attachment`) met `draftId`, `attachmentId` en categorie, en stuurt bij de aanvraag `attachmentDraftId` en `attachmentSelection` mee. Opdracht 6 laat de aanvraagroute dit ook bij `sparkyBooking` toe.
- De bestaande grenzen gelden: hoogstens 8 bestanden, JPEG, PNG, WebP of PDF. De browser verkleint foto's en zet HEIC om met `prepareAttachmentFile`. PDF is alleen voor een tekening (`kitchen_plan` of `other`).
- De server haalt metadata, zoals de locatie, uit een foto vóór het opslaan. Lukt dat niet, dan weigert hij een foto die bij Sparky hoort. Een PDF gaat ongewijzigd door.
- Een foto wordt pas geüpload als de klant hem kiest. Foto's blijven bij wisselen van dienst staan. Na herladen moet de klant ze opnieuw kiezen. Een vraag aan kantoor heeft in stap 1 geen foto.

## 9. Maskeren

Vóór opslaan en vóór de AI vervangt de server e-mail, telefoonnummer, postcode, straat met huisnummer en namen na "ik ben", "mijn naam is", "ik heet" en de Engelse vormen door `[e-mail]`, `[nummer]`, `[postcode]`, `[adres]` en `[naam]`. Contactvelden gaan nooit naar `/bericht`.

Bekende grens: een losse naam midden in een zin is niet altijd te herkennen. Het invoerveld vraagt daarom nooit om een naam of adres. Logregels bevatten geen berichttekst.

## 10. Tabellen

Alle namen beginnen met `sparky_`. RLS staat aan zonder regels voor bezoekers of ingelogde gebruikers, en hun rechten zijn ingetrokken. Alleen de server komt erbij; beheerfuncties controleren eerst de beheerdersrol.

| Tabel | Belangrijkste velden |
|---|---|
| `sparky_gesprekken` | `id`, `sleutel_hash` (uniek), `taal`, `status`, `ip_hash`, `quote_request_id`, `laatste_bericht_op`, `verloopt_op` |
| `sparky_berichten` | `id`, `gesprek_id`, `bericht_id` (uniek per gesprek), `van`, `tekst` (gemaskeerd), `tekst_hash`, `uitkomst` (JSON), `antwoord_versie_id` |
| `sparky_vragen` | `id`, `gesprek_id`, `vraag_id` (UUID uit de browser, uniek per gesprek), `tekst`, `kenmerk`, `status`, `antwoord`, `beantwoord_door`, `beantwoord_op` |
| `sparky_antwoorden` | `id`, `code` (uniek), `onderwerp` (een `Dienst` of `algemeen`, zonder vaste lijst in de database) |
| `sparky_antwoord_versies` | `id`, `antwoord_id`, `versie`, `tekst_nl`, `tekst_en`, `bron`, `voorbeeldvragen`, `status`, `goedgekeurd_door`, `goedgekeurd_op` |
| `sparky_kennisgaten` | `id`, `vraag_id` (mag leeg, `on delete set null`), `tekst` (gemaskeerd), `taal`, `aantal`, `status` (`open`, `voorstel`, `genegeerd`), `antwoord_id` |

`quote_request_id` verwijst naar `quote_requests` met `on delete set null`; die tabel zelf wijzigt niet. Alle tabellen hebben `aangemaakt_op`.

**Bewaren**: gesprek, berichten en vragen 90 dagen na het laatste bericht (`verloopt_op`). Kennisgaten 365 dagen. Antwoorden en versies blijven. Er komt een opruimfunctie, maar die wordt niet ingepland: verwijderen start pas na een ja van Hassan. Na `verloopt_op` geeft de server een gesprek niet meer aan de bezoeker.

## 11. Proef zonder achterkant

De testpagina gebruikt een nagemaakte `SparkyDienst` met dezelfde types:

```ts
type SparkyDienst = {
  bericht(v: BerichtVraag): Promise<BerichtAntwoord>
  vraag(v: VraagVraag): Promise<VraagAntwoord>
  start(taal: 'nl' | 'en'): Promise<void>
  gesprek(): Promise<GesprekAntwoord>
  sluit(): Promise<void>
  verstuur(a: { werkbon: Werkbon; contact: Contact; fotos: { categorie: FotoCategorie; bestand: File }[]; idempotencyKey: string }): Promise<{ ok: true; aanvraagId: string | null } | { ok: false; code: string; prijs?: Prijs | null }>
}
type Contact = { naam: string; telefoon: string; postcode: string; huisnummer: string; straat: string; plaats: string }
```

De proefversie verstuurt en bewaart niets, en dat staat zichtbaar op de pagina. Na opdracht 4 en 6 wordt alleen deze dienst vervangen.

## 12. Dit moet met een test bewezen zijn

- Bezoeker A kan met een geraden of gekopieerd id niets van bezoeker B lezen.
- Een gevaarvraag roept de AI nul keer aan, ook in het Engels en via `/vraag`.
- Een verzonnen bedrag of aankomsttijd bereikt de klant niet.
- Tweemaal versturen met dezelfde sleutel geeft één bericht, één vraag of één aanvraag, ook tegelijk.
- Een antwoord van kantoor komt alleen bij de juiste vraag, ook als twee klanten dezelfde `vraagId` stuurden.
- Elke dienstdefinitie voldoet aan de regels uit paragraaf 8: vijf vragen, altijd `weet_niet`, geen doodlopend scherm.
- Een foto met locatiegegevens wordt zonder die gegevens opgeslagen.
- Met de schakelaar uit, leeg of fout is de homepage gelijk aan nu.
