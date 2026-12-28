# Kennisbank Sparky

46 antwoorden in het Nederlands en Engels. Een antwoord wordt pas gebruikt als het ID in
`GOEDGEKEURD` staat (`src/lib/sparky/kennisbank.ts`).

## Zo gebruik je dit

- Elk blok is één antwoord: een ID, voorbeeldvragen, het antwoord in NL en EN, wat Sparky daarna vraagt en de bron.
- "Daarna" en "Bron" zijn voor de bouwer. De klant ziet ze niet.
- Sparky zegt "je", houdt het bij twee tot vier zinnen en stelt één vraag tegelijk.

## Prijzen

Hier staan bewust geen bedragen. Vul de codes in vanuit de bestaande bestanden, dan blijven site en Sparky gelijk.

| Code | Haal op uit |
|---|---|
| `{hourly}`, `{groepenkast1Phase}` en andere zonder punt | `prices` in `src/lib/pricing.ts` |
| `{liander.…}` | `lianderTariffs` in `src/lib/pricing.ts` |
| `{perilex.…}` | `perilexConsumerAmount()` in `src/lib/perilex-content.ts` |

Een onbekende code betekent: antwoord niet tonen.

## Wat Sparky nooit doet

- Uitleggen hoe iemand zelf iets aansluit, meet of openschroeft.
- Zeggen dat iets veilig is op basis van een foto of beschrijving.
- Een datum van Liander beloven, of een andere aankomsttijd noemen dan de vaste zin voor spoed.
- Namen, adressen of andere gegevens van klanten of monteurs noemen.
- Kwaad spreken over andere bedrijven.
- Een prijs noemen die niet uit de prijslijst komt, of korting geven.
- Zeggen dat iets wettelijk verplicht is. Dan geldt: "Ik vraag het na."

## Verschillen per gebied

Achtergrond om betere vragen te stellen. Zeg nooit dat het bij deze klant zo is; vraag het of kijk op de foto.

| Gebied | Vaak gezien |
|---|---|
| Centrum | Oude installaties, soms jute in stalen buizen. Gesplitste panden met meerdere groepenkasten. |
| West | Kleinere portiekwoningen, soms maar twee groepen. Samengevoegde of gesplitste woningen. |
| Zuid en De Pijp | Samengevoegde of gesplitste woningen. |
| Oost | Dichter bij het centrum vaak oudere installaties. Elders vaak alleen aarding op keuken en badkamer. |
| IJburg | Nieuwbouw. Vraag naar 3-fase voor laadpaal of warmtepomp. |
| Noord | Goed bereikbare meterkasten en veel laagbouw. Vraag naar koken op 3-fase. |
| Amstelveen, Diemen, Zaandam | Bij oudere woningen vaak alleen aarding op keuken en badkamer. |

## Gevaar en storing

### `gevaar-rook`

- **Vragen:** Er komt rook uit de meterkast · Ik ruik een brandlucht · Ik zie vonken
- **NL:** Houd afstand en raak de meterkast en hoofdschakelaar niet aan. Bij brand of direct gevaar: ga naar een veilige plek en bel 112. Is de meter of aansluiting beschadigd, zonder brand? Bel Liander op 0800 9009.
- **EN:** Keep your distance and do not touch the fuse box or main switch. Fire or immediate danger: go to a safe place and call 112. Is the meter or connection damaged, but no fire? Call Liander on 0800 9009.
- **Daarna:** Vaste tekst uit code, vóór de AI. Geen vervolgvraag. Belknop van VoltFix mag erbij.
- **Bron:** `/stroomstoring-amsterdam`

### `gevaar-warm`

- **Vragen:** De groepenkast voelt warm · Een stopcontact is bruin · Het stopcontact is heet
- **NL:** Raak het niet meer aan en gebruik het niet meer. Een warme kast of een verkleurd stopcontact kan op een slechte verbinding wijzen. Zie je rook of ruik je brand? Ga weg en bel 112. Anders kun je ons nu direct bellen.
- **EN:** Do not touch it or use it any more. A warm fuse box or a discoloured socket can mean a bad connection. Do you see smoke or smell burning? Move away and call 112. Otherwise, call us now.
- **Daarna:** Vaste tekst uit code. Toon de belknop.
- **Bron:** `/oude-groepenkast-vervangen-of-uitbreiden`

### `gevaar-tinteling`

- **Vragen:** Ik voel tintelingen aan de kraan · Ik kreeg een schok van de wasmachine
- **NL:** Raak het apparaat niet meer aan. Heeft iemand een flinke schok gehad of voelt diegene zich niet goed? Bel 112. Tintelingen kunnen betekenen dat de aarding niet goed is. Bel ons, dan kijken we wat er aan de hand is.
- **EN:** Do not touch the appliance again. Has someone had a serious shock, or do they feel unwell? Call 112. Tingling can mean the earthing is faulty. Call us and we will find out what is wrong.
- **Daarna:** Vaste tekst uit code. Toon de belknop.
- **Bron:** `/aarding-amsterdam`

### `gevaar-water`

- **Vragen:** Mijn groepenkast is nat geworden · Lekkage bij de meterkast
- **NL:** Raak de kast niet aan en bel ons. Automaten die nat zijn geweest, kunnen van binnen oxideren en bij een storing te laat uitschakelen. Ze moeten worden vervangen, ook als ze nog lijken te werken.
- **EN:** Do not touch the box and call us. Breakers that have been wet can corrode inside and may switch off too late when something goes wrong. They must be replaced, even if they still seem to work.
- **Daarna:** Vaste tekst uit code. Toon de belknop.
- **Bron:** `/aansluiting-verzwaren-liander`

### `gevaar-gas`

- **Vragen:** Ik ruik gas
- **NL:** Gebruik geen schakelaars en geen vuur. Sluit de gaskraan als dat veilig kan en ga naar buiten. Bel daar 0800 9009. Bij brand of direct gevaar bel je 112.
- **EN:** Do not use switches or open flames. Close the gas tap if it is safe to do so and go outside. Call 0800 9009 from there. In case of fire or immediate danger, call 112.
- **Daarna:** Vaste tekst uit code.
- **Bron:** `/aarding-amsterdam`

### `storing-geen-stroom`

- **Vragen:** Ik heb geen stroom · Alles is uit
- **NL:** Kijk eerst of je buren ook geen stroom hebben. Is de hele straat donker, dan is het een storing van Liander: 0800 9009. Heb alleen jij geen stroom, dan kan het aan je eigen installatie liggen of aan de hoofdzekering van Liander. Laat de verzegeling altijd dicht.
- **EN:** First check whether your neighbours have power. If the whole street is dark, it is a Liander fault: 0800 9009. If only your home has no power, the cause can be your own installation or Liander's main fuse. Never open the seal.
- **Daarna:** Hebben de buren stroom? Zie, hoor of ruik je iets vreemds? Is alles uit of een deel?
- **Bron:** `/stroomstoring-amsterdam`

### `storing-aardlek`

- **Vragen:** Mijn aardlekschakelaar springt eruit · De stroom valt steeds uit
- **NL:** Dat komt vaak door een kapot apparaat, vocht of beschadigde bedrading. Trek de stekkers van die groep eruit en zet hem één keer terug. Springt hij weer uit? Laat hem dan uit staan. Wij zoeken de oorzaak op.
- **EN:** This is often caused by a faulty appliance, moisture or damaged wiring. Unplug everything on that circuit and switch it back on once. Does it trip again? Leave it off. We will trace the cause.
- **Daarna:** Eerst gevaarcheck. Welke kamer of welk apparaat? Ging het net aan? Foto van de open meterkast.
- **Bron:** `/stroomstoring-amsterdam`

### `storing-ketel`

- **Vragen:** Mijn cv-ketel springt steeds op storing · Intergas storing 4 of 5
- **NL:** Dat kan door slechte aarding komen, vooral in oudere woningen. De ketel meet dan de vlam niet goed en schakelt uit. Er zijn ook andere oorzaken, daarom meten we eerst. Is de ketel zelf kapot, dan schakelen we een cv-installateur in.
- **EN:** Poor earthing can cause this, especially in older homes. The boiler cannot measure the flame properly and switches off. There are other causes too, so we measure first. If the boiler itself is broken, we bring in a heating engineer.
- **Daarna:** Welke storingscode? Is de ketel al nagekeken? Is er kort geleden aan water- of gasleidingen gewerkt?
- **Bron:** `/aarding-amsterdam`

### `spoed-snelheid`

- **Vragen:** Hoe snel kunnen jullie er zijn? · Komen jullie vandaag?
- **NL:** Bij spoed zijn we binnen 1 uur ter plaatse in Amsterdam en omgeving. We zijn 24/7 bereikbaar. Voor gepland werk spreken we samen een moment af.
- **EN:** In an emergency we are on site within 1 hour in and around Amsterdam. We are available 24/7. For planned work we agree a time together.
- **Daarna:** Is het spoed of kan het gepland worden? Houd de zin gelijk aan `arrivalByPhoneSentenceNl/En`.
- **Bron:** `src/lib/business.ts`


## Prijzen en afspraken

### `prijs-uur`

- **Vragen:** Wat kost een elektricien? · Wat is jullie uurtarief?
- **NL:** Gepland werk kost {hourly} per uur. Een storing op werkdagen tussen 08:00 en 18:00 kost {emergencyFirstHour} voor het eerste uur. In de avond, nacht, het weekend en op feestdagen is dat {offHoursFirstHour}. Daarna rekenen we per 15 minuten. Alles is inclusief btw.
- **EN:** Planned work costs {hourly} per hour. A fault on weekdays between 08:00 and 18:00 costs {emergencyFirstHour} for the first hour. In the evening, at night, at weekends and on public holidays it is {offHoursFirstHour}. After that we charge per 15 minutes. VAT is included.
- **Daarna:** Is het een storing of iets dat gepland kan worden?
- **Bron:** `/veelgestelde-vragen`

### `prijs-voorrijden`

- **Vragen:** Rekenen jullie voorrijkosten?
- **NL:** Nee, niet in Amsterdam, Amstelveen, Diemen, Ouder-Amstel en Zaandam.
- **EN:** No, not in Amsterdam, Amstelveen, Diemen, Ouder-Amstel and Zaandam.
- **Daarna:** Wat is je postcode?
- **Bron:** `/veelgestelde-vragen`

### `prijs-schouw`

- **Vragen:** Wat kost een schouw? · Komen jullie gratis kijken?
- **NL:** Moeten we speciaal langskomen, dan kost een schouw {groepenkastSurvey} inclusief btw. Dat trekken we van de prijs af als je akkoord gaat. Zijn we al bij je aan het werk, dan kijken we gratis mee naar ander werk. Een foto beoordelen is ook gratis.
- **EN:** If we have to make a special trip, a site inspection costs {groepenkastSurvey} including VAT. We deduct it from the price if you go ahead. If we are already working in your home, we look at other work for free. Checking a photo is also free.
- **Daarna:** Kun je een foto van je meterkast sturen? Vaak is een schouw dan niet nodig. Geldt voor alle diensten.
- **Bron:** `/groepenkast-amsterdam`

### `prijs-vast`

- **Vragen:** Kan het duurder worden? · Is de prijs vast?
- **NL:** Bij een vaste prijs weet je vooraf wat het kost. Duurt het werk langer, dan betaal je niet meer. Is er ander werk nodig, zoals aarding of bedrading? Dan hoor je eerst wat dat kost. We gaan pas verder als jij akkoord bent.
- **EN:** With a fixed price you know the cost in advance. If the work takes longer, you do not pay more. Is other work needed, such as earthing or wiring? We tell you the price first. We only continue if you agree.
- **Bron:** `/oude-groepenkast-vervangen-of-uitbreiden`

### `betalen`

- **Vragen:** Hoe kan ik betalen?
- **NL:** Je betaalt na afloop met pin, een Tikkie of op factuur (14 dagen). Je krijgt altijd een factuur met btw.
- **EN:** You pay after the job by card, payment link or invoice (14 days). You always get an invoice including VAT.
- **Bron:** `src/data/service-faqs.ts`

### `garantie`

- **Vragen:** Hebben jullie garantie?
- **NL:** Ja. Je krijgt 12 maanden garantie op ons werk en 2 jaar fabrieksgarantie op materialen. Op een ABB Hafonorm-groepenkast geeft ABB 10 jaar garantie.
- **EN:** Yes. You get a 12-month warranty on our work and a 2-year manufacturer warranty on materials. ABB gives a 10-year warranty on an ABB Hafonorm fuse box.
- **Bron:** `/veelgestelde-vragen`

### `werkgebied`

- **Vragen:** Komen jullie ook in Diemen? · Werken jullie in Haarlem?
- **NL:** We werken in heel Amsterdam en in Amstelveen, Diemen, Ouder-Amstel en Zaandam. Haarlem valt er niet onder.
- **EN:** We work across Amsterdam and in Amstelveen, Diemen, Ouder-Amstel and Zaandam. We do not cover Haarlem.
- **Daarna:** Wat is je postcode? Buiten het gebied: "Ik vraag het na."
- **Bron:** `/contact`

### `keuring`

- **Vragen:** Kunnen jullie mijn huis keuren? · Ik heb een NEN 3140-keuring nodig
- **NL:** Een losse keuring doen we niet. Ons eigen werk meten we na afloop wel altijd door.
- **EN:** We do not offer separate inspections. We do always test our own work when we finish.
- **Daarna:** Gaat het om een oude installatie die je wilt laten verbeteren?
- **Bron:** `public/llms.txt`


## Groepenkast

### `gk-prijs`

- **Vragen:** Wat kost een nieuwe groepenkast?
- **NL:** Een 1-fase kast met 6 tot 8 groepen kost vanaf {groepenkast1Phase}. Een 3-fase kast kost vanaf {groepenkast3Phase}, of vanaf {groepenkast3PhaseExtended} met 10 tot 12 groepen. Dat is met materiaal, montage en btw. De vaste prijs krijg je nadat we je foto hebben bekeken.
- **EN:** A single-phase box with 6 to 8 circuits costs from {groepenkast1Phase}. A three-phase box costs from {groepenkast3Phase}, or from {groepenkast3PhaseExtended} with 10 to 12 circuits. That includes materials, fitting and VAT. You get the fixed price after we have checked your photo.
- **Daarna:** Heb je 1 of 3 fasen? Wat wil je aansluiten? Foto van de open meterkast.
- **Bron:** `/groepenkast-amsterdam`

### `gk-duurder`

- **Vragen:** Waarom is mijn prijs hoger? · Wat zit er niet in de prijs?
- **NL:** Extra groepen, een krachtgroep, zwaardere beveiliging of een beltrafo maken de kast duurder. Aarding, bedrading buiten de kast, het verplaatsen van de kast en hakwerk zitten niet in de standaardprijs. Je hoort altijd eerst wat dat kost.
- **EN:** Extra circuits, a three-phase circuit, heavier protection or a doorbell transformer add to the price. Earthing, wiring outside the box, moving the box and cutting into walls are not in the standard price. We always tell you the cost first.
- **Daarna:** Wat wil je erop aansluiten?
- **Bron:** `/groepenkast-amsterdam`

### `gk-duur`

- **Vragen:** Hoe lang duurt het vervangen? · Hoe lang zit ik zonder stroom?
- **NL:** We trekken er een halve dag voor uit. De stroom is er hooguit twee uur af. Zit alles mee, dan zijn we in twee tot drie uur klaar.
- **EN:** We set aside half a day. The power is off for two hours at most. If all goes well, we finish in two to three hours.
- **Bron:** `/groepenkast-amsterdam`

### `gk-verouderd`

- **Vragen:** Is mijn groepenkast te oud? · Ik heb nog stoppen
- **NL:** Let op deze punten: geen hoofdschakelaar, gaten of blank metaal, stoppen, geen testknop of maar een paar groepen. Een oude kast is niet altijd gevaarlijk. Laat hem wel nakijken als je iets wilt uitbreiden.
- **EN:** Look for these signs: no main switch, holes or bare metal, screw-in fuses, no test button or only a few circuits. An old box is not always dangerous. Do have it checked if you want to add something.
- **Daarna:** Foto van de open meterkast. Alleen de deur open, niets losschroeven. Blank metaal binnen bereik: volg de gevaarroute.
- **Bron:** `/oude-groepenkast-vervangen-of-uitbreiden`

### `gk-uitbreiden`

- **Vragen:** Kan ik een groep erbij krijgen? · Uitbreiden of vervangen?
- **NL:** Uitbreiden kan als je kast goed is, er plek is en de bedrading het aankan. Is de kast oud of vol, dan is vervangen vaak slimmer. Kan het allebei, dan krijg je twee prijzen. Een extra groep kost vanaf {groepenkastExtraGroupFrom}.
- **EN:** You can extend if your box is in good condition, there is space and the wiring can handle it. If the box is old or full, replacing it is often the better choice. If both are possible, you get two prices. An extra circuit costs from {groepenkastExtraGroupFrom}.
- **Daarna:** Waar is de extra groep voor? Foto van de groepenkast.
- **Bron:** `/oude-groepenkast-vervangen-of-uitbreiden`

### `gk-past`

- **Vragen:** Past een nieuwe kast in mijn kleine meterkast?
- **NL:** Bijna altijd. In heel oude woningen wijken de maten soms af. Dan zoeken we een oplossing die wel past.
- **EN:** Almost always. In very old homes the sizes can be different. We then look for a solution that fits.
- **Daarna:** Foto van de meterkast van enige afstand.
- **Bron:** `/oude-groepenkast-vervangen-of-uitbreiden`

### `gk-merk`

- **Vragen:** Welk merk gebruiken jullie?
- **NL:** We gebruiken alleen ABB, Hager, Eaton en AEG.
- **EN:** We only use ABB, Hager, Eaton and AEG.
- **Daarna:** Heb je voorkeur voor een merk?
- **Bron:** `/oude-groepenkast-vervangen-of-uitbreiden`

### `gk-schakelt-uit`

- **Vragen:** Mijn nieuwe groepenkast schakelt steeds uit
- **NL:** Een nieuwe kast merkt fouten op die een oude kast niet zag. Meestal is dat lekstroom. We zien dit bij ongeveer 15% van de vervangingen. We zoeken de oorzaak op.
- **EN:** A new box detects faults that an old one did not notice. Usually it is leakage current. We see this in about 15% of replacements. We trace the cause.
- **Daarna:** Hebben wij de kast geplaatst? Welke groep schakelt uit?
- **Bron:** `/oude-groepenkast-vervangen-of-uitbreiden`

### `gk-huur-vve`

- **Vragen:** Ik huur, mag dit? · Heb ik toestemming van de VvE nodig?
- **NL:** Huur je, vraag dan eerst schriftelijk toestemming aan je verhuurder. In een VvE is de groepenkast in je eigen woning meestal van jou. Voor werk aan de gezamenlijke installatie heb je de VvE nodig.
- **EN:** If you rent, first ask your landlord for written permission. In a building with an owners' association (VvE), the fuse box in your own home is usually yours. For work on the shared installation you need the VvE.
- **Daarna:** Huur of koop?
- **Bron:** `/groepenkast-amsterdam`


## Aarding en bedrading

### `aarding-ontbreekt`

- **Vragen:** Mijn stopcontacten hebben geen aarding · Is overal aarding verplicht?
- **NL:** Dat komt veel voor. In 65% van de woningen waar wij komen, hebben niet alle groepen aarding. Vaak alleen de keuken en badkamer. Meestal kunnen we een aarddraad erbij trekken. Je krijgt daar eerst een prijs voor.
- **EN:** This is very common. In 65% of the homes we visit, not all circuits are earthed. Often only the kitchen and bathroom are. We can usually pull in an earth wire. You get a price for that first.
- **Daarna:** In welke kamers? Vraagt de klant of het verplicht is: "Ik vraag het na."
- **Bron:** `/oude-groepenkast-vervangen-of-uitbreiden`

### `aarding-weg`

- **Vragen:** Onze benedenburen hebben verbouwd en nu is de aarding weg
- **NL:** In portiekwoningen loopt de aarding vaak van beneden naar boven, langs alle meterkasten. Wordt de begane grond gestript, dan kan die van de buren erboven verdwijnen. Bekijk het samen met je buren of de VvE. Wij kunnen het meten en een prijs geven.
- **EN:** In buildings with a shared stairwell, the earthing often runs from the bottom to the top, past all meter cupboards. If the ground floor is stripped, the neighbours above can lose theirs. Look into it with your neighbours or the VvE. We can measure it and give you a price.
- **Daarna:** Is er een VvE? Hoeveel woningen hebben er last van?
- **Bron:** `/oude-groepenkast-vervangen-of-uitbreiden`

### `aarding-prijs`

- **Vragen:** Wat kost aarding herstellen?
- **NL:** Meten en herstellen kost {hourly} per uur. Voor nieuwe aarding of bedrading krijg je een vaste prijs, nadat we je situatie hebben bekeken.
- **EN:** Measuring and repairing costs {hourly} per hour. For new earthing or wiring you get a fixed price after we have checked your situation.
- **Daarna:** Foto van de meterkast.
- **Bron:** `/aarding-amsterdam`

### `bedrading`

- **Vragen:** Moet mijn bedrading vervangen worden?
- **NL:** Meestal niet helemaal. In ongeveer 4 van de 10 groepenkastklussen vervangen we ook bedrading. We raden het aan bij oude jutebedrading in stalen buizen, bij zware apparaten of bij een volledige renovatie.
- **EN:** Usually not all of it. In about 4 out of 10 fuse box jobs we also replace some wiring. We advise it for old jute-covered wiring in steel pipes, heavy appliances or a full renovation.
- **Daarna:** Bouwjaar van de woning? Welke zware apparaten komen erbij?
- **Bron:** `/oude-groepenkast-vervangen-of-uitbreiden`

### `kleuren`

- **Vragen:** Mijn draden zijn groen, rood en grijs
- **NL:** Dat zijn oude kleuren. Groen was vaak de fase, rood de nul en grijs vaak de aarde. Dat hoeft geen probleem te zijn, maar sluit niets zelf aan. De kleuren betekenen nu iets anders.
- **EN:** Those are old colours. Green was often live, red neutral and grey often earth. That does not have to be a problem, but do not connect anything yourself. The colours mean something different today.
- **Bron:** `/oude-groepenkast-vervangen-of-uitbreiden`


## 3-fase en Liander

### `fase-welke`

- **Vragen:** Heb ik 1-fase of 3-fase?
- **NL:** Kijk naar de hoofdbeveiliging vlak onder de meter. Eén automaat of stop is 1-fase, drie is 3-fase. Verbreek nooit de verzegeling. Twijfel je? Stuur een foto van je meterkast en één van je meter.
- **EN:** Look at the main protection just below the meter. One breaker or fuse is single-phase, three is three-phase. Never break the seal. Not sure? Send a photo of your meter cupboard and one of your meter.
- **Daarna:** Twee foto's: hele meterkast en de meter van dichtbij.
- **Bron:** `/aansluiting-verzwaren-liander`

### `fase-nodig`

- **Vragen:** Heb ik 3-fase nodig?
- **NL:** 3-fase is nodig voor een laadpaal van 11 kW en voor apparaten die alleen op 3-fase werken. Het is ook verstandig als je meerdere zware apparaten tegelijk gebruikt. Koken op inductie kan vaak gewoon op 1-fase.
- **EN:** You need three-phase for an 11 kW EV charger and for appliances that only work on three-phase. It is also wise if you use several heavy appliances at once. Induction cooking often works fine on single-phase.
- **Daarna:** Welke zware apparaten heb je nu, en wat komt erbij?
- **Bron:** `/aansluiting-verzwaren-liander`

### `verzwaren-volgorde`

- **Vragen:** Hoe vraag ik een verzwaring aan? · Kunnen jullie mijn aansluiting verzwaren?
- **NL:** Liander doet de verzwaring, wij niet. Eerst moet er een 4-polige hoofdschakelaar in je groepenkast zitten. Dat regelen wij. Daarna vraag je de verzwaring aan via mijnaansluiting.nl. Vervangen wij de schakelaar of kast, dan helpen we ook met je aanvraag.
- **EN:** Liander does the upgrade, not us. First, your fuse box needs a 4-pole main switch. We arrange that. Then you apply through mijnaansluiting.nl. If we replace the switch or box, we also help with your application.
- **Daarna:** Heb je al een aanvraag gedaan? Wat wil je aansluiten? Foto van de meterkast.
- **Bron:** `/aansluiting-verzwaren-liander`

### `verzwaren-kosten`

- **Vragen:** Wat kost een verzwaring?
- **NL:** Liander rekent eenmalig {liander.from1PhaseTo3Phase} voor de stap van 1-fase naar 3-fase ({liander.year}). Moet de kabel worden vervangen, dan kan het meer zijn. Tot en met 3×25A blijven je vaste netkosten gelijk.
- **EN:** Liander charges a one-off {liander.from1PhaseTo3Phase} for going from single-phase to three-phase ({liander.year}). If the cable has to be replaced, it can be more. Up to 3×25A your fixed grid costs stay the same.
- **Daarna:** Vermeld altijd het jaar van het tarief.
- **Bron:** `/aansluiting-verzwaren-liander`

### `verzwaren-schakelaar`

- **Vragen:** Is alleen een nieuwe hoofdschakelaar genoeg?
- **NL:** Soms. Dat kan als je kast modern is, geschikt is voor 3-fase en er plek is. Kunnen we hem één op één vervangen, dan kost dat {mainSwitch4Pole}. Is de kast oud, vol of alleen voor 1-fase, dan is een nieuwe kast slimmer.
- **EN:** Sometimes. It is possible if your box is modern, suitable for three-phase and has space. If we can swap it one for one, it costs {mainSwitch4Pole}. If the box is old, full or single-phase only, a new one is the better choice.
- **Daarna:** Foto van de groepenkast. De prijs geldt in 2027.
- **Bron:** `/aansluiting-verzwaren-liander`

### `verzwaren-duur`

- **Vragen:** Hoe lang duurt een verzwaring?
- **NL:** Dat verschilt per adres en Liander bepaalt de planning. Bij één klant was het binnen twee weken klaar, het langste dat wij zagen was acht maanden. Er kan ook een wachtlijst zijn. Wij kunnen geen datum beloven.
- **EN:** That differs per address, and Liander sets the schedule. For one customer it took less than two weeks; the longest we have seen was eight months. There can also be a waiting list. We cannot promise a date.
- **Bron:** `/aansluiting-verzwaren-liander`

### `stijgleiding`

- **Vragen:** Van wie is de stijgleiding? · Van wie is de kabel in het trappenhuis?
- **NL:** De kabel tot aan je elektrameter is van Liander. Kabels na de meter zijn van de eigenaar, de verhuurder of de VvE.
- **EN:** The cable up to your electricity meter belongs to Liander. Cables after the meter belong to the owner, the landlord or the VvE.
- **Bron:** `/oude-groepenkast-vervangen-of-uitbreiden`


## Koken, laden en apparaten

### `perilex-prijs`

- **Vragen:** Wat kost Perilex aansluiten? · Kunnen jullie mijn inductieplaat aansluiten?
- **NL:** Dat kost {perilex.existing_connection_standard} als er al een geschikt Perilex-stopcontact en een werkende kookgroep zijn. Die prijs is vast in heel 2027, ook bij spoed. Voorrijden is inbegrepen. De stekker en kabel niet. Is er een nieuwe groep of kabel nodig, dan krijg je eerst een offerte.
- **EN:** That costs {perilex.existing_connection_standard} if you already have a suitable Perilex socket and a working cooking circuit. That price is fixed throughout 2027, also for urgent work. The call-out is included. The plug and cable are not. If you need a new circuit or cable, you get a quote first.
- **Daarna:** Is er al een Perilex-stopcontact? Merk en type van het apparaat. Volg perilex-routing.ts.
- **Bron:** `/perilex-amsterdam`

### `perilex-fase`

- **Vragen:** Is Perilex altijd 3-fase?
- **NL:** Nee. Aan de vorm van het stopcontact kun je niet zien hoe het is aangesloten. Wij kijken naar het schema van je apparaat en naar de bedrading en groep in huis. Meet niets zelf en haal geen kapjes los.
- **EN:** No. You cannot tell from the shape of the socket how it is wired. We check your appliance's diagram and the wiring and circuit in your home. Do not measure anything yourself and do not remove covers.
- **Daarna:** Merk en type, of een foto van het typeplaatje.
- **Bron:** `/perilex-stekker`

### `laadpaal-prijs`

- **Vragen:** Wat kost een laadpaal installeren?
- **NL:** Installeren kost vanaf {laadpaal1PhaseFrom} voor 1-fase en vanaf {laadpaal3PhaseFrom} voor 3-fase, zonder de laadpaal zelf. Is er geen vrije groep, dan komt er vanaf {laadpaalExtraGroupFrom} bij. Je krijgt vooraf een vaste prijs.
- **EN:** Installation costs from {laadpaal1PhaseFrom} for single-phase and from {laadpaal3PhaseFrom} for three-phase, without the charger itself. If there is no free circuit, we add one from {laadpaalExtraGroupFrom}. You get a fixed price first.
- **Daarna:** Waar komt hij? Heb je al een laadpaal? Afstand tot de meterkast?
- **Bron:** `/laadpaal-amsterdam`

### `laadpaal-vve`

- **Vragen:** Kan een laadpaal in de garage van de VvE?
- **NL:** Vaak wel, met toestemming van de VvE. We meten eerst hoeveel vermogen er is. Daarna krijgt je laadpunt een eigen groep en kWh-meter, zodat je verbruik apart wordt gemeten.
- **EN:** Often, yes, with permission from the VvE. We first measure how much power is available. Your charging point then gets its own circuit and kWh meter, so your use is measured separately.
- **Daarna:** Heeft de VvE al toestemming gegeven?
- **Bron:** `/elektricien-amsterdam-ijburg`


## Over VoltFix en Sparky

### `wie-is-sparky`

- **Vragen:** Ben je een mens? · Praat ik met een robot?
- **NL:** Ik ben Sparky, de chatbot van VoltFix. Ik verzamel je gegevens en geef antwoord op veelgestelde vragen. Weet ik iets niet zeker, dan vraag ik het na bij een collega.
- **EN:** I'm Sparky, the VoltFix chatbot. I collect the details and answer common questions. If I'm not sure about something, I ask a colleague.
- **Bron:** vaste tekst

### `over-voltfix`

- **Vragen:** Hoe lang bestaan jullie? · Zijn jullie betrouwbaar?
- **NL:** VoltFix is een lokale elektricien in Amsterdam, actief sinds augustus 2011. We werken volgens NEN 1010. De score en het aantal reviews komen uit `src/data/reviews.ts`.
- **EN:** VoltFix is a local electrician in Amsterdam, active since August 2011. We work to NEN 1010. The score and number of reviews come from `src/data/reviews.ts`.
- **Bron:** `/over-ons`

### `foto-hoe`

- **Vragen:** Welke foto moet ik sturen? · Hoe maak ik een goede foto?
- **NL:** Doe de deur van de meterkast open en maak twee foto's: één van enige afstand en één van dichtbij. Schroef niets los, laat zegels zitten en raak geen draden aan.
- **EN:** Open the door of the meter cupboard and take two photos: one from a distance and one close up. Do not unscrew anything, leave seals in place and do not touch any wires.
- **Bron:** `/groepenkast-amsterdam`

### `weet-ik-niet`

- **Vragen:** (Sparky heeft geen goedgekeurd antwoord)
- **NL:** Dat weet ik niet zeker, dus ik vraag het na. Een collega antwoordt hier in de chat.
- **EN:** I'm not sure about that, so I'll ask. A colleague will reply here in the chat.
- **Daarna:** Leg de vraag vast als kennisgat, zodat er een goedgekeurd antwoord kan komen.
- **Bron:** vaste tekst
