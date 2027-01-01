# Sparky en OpenAI

Standaard uit. Alleen de server leest de instellingen. Laat de bestaande
`SPARKY_PAGINAS` gelden en zet voor gebruik `SPARKY_AI` exact op `aan` en
`OPENAI_API_KEY` in de servergeheimen. Optioneel kiest `SPARKY_AI_MODEL`
een model met Responses, Structured Outputs en reasoning effort none.
Standaard is dat [gpt-5.4-nano](https://developers.openai.com/api/docs/models/gpt-5.4-nano).
Verwijder `SPARKY_AI` en herlaad de serveromgeving om direct terug te gaan naar lokale antwoorden.

De vaste gevaarcontrole, de bestaande antwoorden en vragen over wettelijke
verplichtingen blijven lokaal. Alleen bij een onbekende vraag vraagt de server
via de [Responses API](https://developers.openai.com/api/reference/resources/responses/methods/create)
om een [vaste keuze](https://developers.openai.com/api/docs/guides/structured-outputs).
De server controleert soort en code opnieuw. Een dienst begint zonder ingevulde
velden. Gevaar wordt steeds `overig` met de algemene waarschuwing omdat de keuze
geen oorzaak bevat. Alleen goedgekeurde voorbeelden kunnen een antwoord opleveren
via `zegt()` en de prijslijst. De lijst volgt de goedgekeurde kennisbank per taal. Gevaarvragen zijn uitgesloten van de antwoordkeuze. Bij fouten, weigering,
ongeldige uitvoer of tijdsoverschrijding volgt `weet_niet`. Eén poging, vier seconden,
maximaal 96 uitvoertokens. De enige logmelding is de vaste code `sparky_ai_fout`.

Naast vaste instructies en schema gaan alleen de gefilterde vraag, taal, eventuele
dienst, de vaste namen van de diensten en goedgekeurde ID's met voorbeeldvragen mee. Geen contactformulier,
foto's, werkbon, browserheaders, IP of bezoekers-ID. Het filter verwijdert
gebruikelijke telefoonnummers, e-mailadressen, postcodes, links, IBAN's en
straatadressen met huisnummer. Vrije tekst kan nog namen en afwijkend geschreven
gegevens bevatten. Een straatnaam zonder huisnummer blijft staan. Alle cijfers gaan weg, ook nuttige.
Controleer de privacyinformatie voor ingebruikname.

Met `store: false` wordt de response niet bewaard voor later ophalen.
[OpenAI over gegevensbewaring](https://developers.openai.com/api/docs/guides/your-data)
vermeldt standaard maximaal 30 dagen voor misbruikcontrole, inclusief mogelijke
invoer en uitvoer, tenzij langer bewaren wettelijk verplicht is.

De herkomst- en botcontrole kan worden nagebootst. Maximaal 20 pogingen per
schuivende minuut en 500 per 24 uur per serverproces. Herstarts wissen de
tellers en instanties delen ze niet. Stel bij OpenAI een afdwingbare
[bestedingslimiet](https://developers.openai.com/api/docs/guides/error-codes)
in voor de echte bovengrens. Een budgetmelding alleen stopt geen verkeer.

## Handmatig meten

Alleen met een al ingestelde serversleutel en na akkoord voor betaalde aanvragen,
vanuit de projectmap met Node en de geïnstalleerde projectpakketten.

```sh
SPARKY_METING=echte-api SPARKY_AI=aan node scripts/sparky-meting.mjs
```

De meting gebruikt 100 fictieve vragen en doorloopt de serverlogica na de
paginaschakelaar. Per groep is de eerste helft Nederlands en de tweede Engels.
De score telt een dienst alleen bij de juiste dienstcode. Vaste antwoorden
en terugval tellen mee, dus dit meet het geheel. De lokale tests controleren ook dat de gekozen tekst uit de goedgekeurde kennisbank komt.
