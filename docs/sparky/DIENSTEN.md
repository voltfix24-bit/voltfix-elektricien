# Vragen per dienst

Noemt een klant een dienst, dan krijgt hij de vragen van díe dienst. Geen algemene lijst.

## Voor elke dienst

- Eén vraag per scherm, antwoorden om op te tikken, en altijd "Weet ik niet". Typen en een foto toevoegen kan steeds.
- Hooguit vijf vragen vóór de prijs of uitkomst. Vraag niets wat de klant al heeft getypt of wat op de foto duidelijk te zien is.
- "Weet ik niet" leidt naar een foto, nooit naar een doodlopend scherm.
- Bij elk antwoord mag Sparky in één zin uitleggen waarom het telt.
- Voorbeeld: "Ik wil een nieuwe groepenkast, er komt inductie en een laadpaal" vult de wensen al in. Sparky vraagt dan alleen nog naar 1 of 3 fasen en een foto.
- Wisselt de klant van dienst, dan blijven adres, naam en foto's staan.
- Gevaar gaat altijd voor, ook midden in een offertevraag.
- Foto's: alleen de deur van de meterkast open. Nooit afdekkappen losschroeven of bedrading aanraken.
- Prijzen en regels komen uit de bestaande bestanden. Schrijf hier en in de code nooit een los bedrag over.

## Groepenkast

Bestaat al: `src/lib/groepenkast.ts`, `services/groepenkast.ts`, `groepenkast-booking.tsx`.

1. Waarom wil je een andere kast? Oude stoppenkast, te weinig groepen, storingen, verbouwing, keuring of verzekering
2. Wat moet erop kunnen? Inductie of koken, zonnepanelen, laadpaal, warmtepomp, extra groepen, niets extra
3. 1 of 3 fasen? Met een voorbeeldplaatje, of "Weet ik niet, kijk op mijn foto"
4. Foto van de open meterkast, van enige afstand en van dichtbij
5. Op afstand een prijs, of eerst een schouw?

Uitkomst: pakket met richtprijs, en een concept-offerte die VoltFix controleert. Extra opties zoals aardlekautomaten, beltrafo, stopcontact in de kast en overspanningsbeveiliging komen als "Handig erbij" ná de prijs, niet als vraag vooraf.
Een laadpaal of warmtepomp heeft nu geen vaste optieprijs in de lijst: laat dat beoordelen.

## Perilex en inductie

Bestaat al: `src/lib/booking/perilex-routing.ts`. Gebruik die beslisregels ongewijzigd.

1. Wat is de situatie? Apparaat aansluiten, nieuwe aansluiting, nieuwe keuken, storing, weet ik niet
2. Bij aansluiten: zijn een geschikt perilex-stopcontact én een werkende kookgroep aanwezig? Ja, twijfel, nee
3. Welk apparaat? Merk en model, of een foto van het typeplaatje
4. Foto's: het stopcontact, de buitenkant van de groepenkast
5. Wanneer? Gewoon gepland of met voorrang

Uitkomst: vaste prijs bij een geschikte bestaande aansluiting, anders gratis beoordeling op foto of een schouw. Zeg erbij dat stekker en aansluitkabel niet in de prijs zitten. Storing, hitte of brandlucht volgt de veiligheidsroute.

## Laadpaal

Dienst staat in `placeholders.ts` nog uit. Prijzen staan in `pricing.ts`.

1. Waar komt hij? Eigen oprit, garage, aan de gevel, parkeerplaats van een VvE
2. Heb je al een laadpaal gekozen? Ja met merk en model, nee
3. Hoe ver is het van de meterkast? Schatting, en of er een kruipruimte of tuin tussen zit
4. 1 of 3 fasen, met foto van de meterkast
5. Zijn er zonnepanelen of komt er een warmtepomp?

Uitkomst: vanafprijs, daarna offerte. Bij een VvE: eerst toestemming en een schouw. De laadpaal zelf zit niet in de prijs.

## Nieuwe keuken

1. Welke apparaten komen erin? Aantikken in de getekende keuken
2. Heb je de installatietekening van de keukenleverancier? PDF of foto
3. Wanneer wordt de keuken geplaatst, en is de oude er al uit?
4. Foto van de meterkast
5. Blijven de leidingen op dezelfde plek?

Uitkomst: offerte op afstand als tekening en foto compleet zijn, anders een schouw. Zeg dat elektra klaar moet zijn vóór plaatsing.

## Renovatie

1. Hele woning of een deel? Vertrekken aantikken in het huis
2. Appartement of huis, en ongeveer welk bouwjaar
3. Wat hoort erbij? Nieuwe bedrading, groepenkast, stopcontacten, verlichting, badkamer, keuken
4. In welke fase zit je? Plannen, sloop bezig, muren open
5. Tekening of foto's, en gewenste start

Uitkomst: schouw.

## Stopcontacten en verlichting

1. Wat en hoeveel? 2. Welk vertrek? 3. Is er stroom in de buurt? 4. Opbouw of weggewerkt? 5. Foto van de plek

Uitkomst: prijs per uur of offerte na foto.

## Keuring

1. Waarvoor? Koop, verhuur, verzekering, zekerheid 2. Soort woning en aantal groepen 3. Eerste keuring of herkeuring 4. Foto van de meterkast 5. Wanneer nodig?

Uitkomst: vanafprijs uit `pricing.ts`, monteur bevestigt.

## Besluit van Hassan nodig: de schouwprijs

Bij de groepenkast is de schouw € 90 inclusief btw. Bij perilex staat € 90 exclusief btw in `pricing-catalog.ts`, dus € 108,90 voor de klant. Verander dit niet zelf. Laat tot het besluit per dienst het bestaande bedrag zien.
