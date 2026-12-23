# Opdrachten

| Nr | Wie | Doel | Niet | Klaar als | Controle |
|---|---|---|---|---|---|
| 1 | Claude | `docs/sparky/CONTRACT.md`: berichten, werkbon, foto's, vraag aan kantoor en antwoord, en één vaste vorm voor elke dienst uit `DIENSTEN.md` | Code | Een dienst toevoegen kan zonder het gesprek te verbouwen | Codex |
| 2 | Codex | Schakelaar voor de homepage (standaard uit) en `sparky_`-tabellen: gesprekken, vragen, antwoorden met versies, kennisgaten; bewaartermijnen | Bestaande tabellen wijzigen; migratie zelf toepassen | Met de schakelaar uit is de homepage onveranderd; een bezoeker kan alleen zijn eigen gesprek lezen | Claude |
| 3 | Claude | Testpagina achter de beheerderslogin, uit `ontwerp.html`, als losse componenten en met proefantwoorden | De echte homepage aanraken | Alle routes werken op 320, 375 en 402 px en met open toetsenbord, NL en EN | Codex |
| 4 | Codex | AI-aanroep: eerst gevaarregel, dan kennisbank, dan antwoord met prijscontrole; limiet per bezoeker | Sleutel in de browser. Kijk eerst of de AI van Lovable via de bestaande `LOVABLE_API_KEY` volstaat; noem kosten en waar de gegevens heen gaan | Een verzonnen prijs en een gevaarvraag komen er aantoonbaar niet door | Claude |
| 5 | Claude | 40 conceptantwoorden met bron en 100 testvragen, ook lastige en reclame | Zelf goedkeuren | Hassan kan ze op zijn telefoon goedkeuren of aanpassen | Codex |
| 6 | Codex | Werkbon en foto's als aanvraag via de bestaande weg; dubbel versturen geeft één aanvraag; meting blijft kloppen | Een tweede route naar monteurs | Een proefaanvraag staat volledig in de backoffice, met foto's en werkbon | Claude |
| 7 | Claude | Kantoorscherm: vragen beantwoorden, voorstel goedkeuren | Mail of WhatsApp versturen | Een antwoord van kantoor verschijnt in de chat van de klant | Codex |
| 8 | Samen | Proef met storing op de telefoon van Hassan, op de testpagina | De homepage | Een proefstoring staat compleet in de backoffice | Hassan |
| 9 | Claude | Groepenkast en perilex: vragen, uitleg en schermen uit `DIENSTEN.md` | Prijsregels wijzigen | Alle keuzes lopen door, ook "Weet ik niet", NL en EN | Codex |
| 10 | Codex | Groepenkast en perilex op de bestaande prijsregels en beslisregels; groepenkast als concept-offerte | Een tweede prijslijst | Dezelfde antwoorden geven dezelfde prijs en route als de bestaande aanvraag | Claude |
| 11 | Claude | Laadpaal, keuken, renovatie, stopcontacten en verlichting, keuring | Prijzen bedenken | Drie proefaanvragen per dienst kloppen | Codex |
| 12 | Codex | Die diensten in de bestaande aanvraagroute, met tekening als PDF of foto | Bestaande diensten wijzigen | Elke dienst staat met de juiste naam en route in de backoffice | Claude |
| 13 | Samen | Alles testen: 100 testvragen, telefoon, snelheid, meting, schakelaar aan en weer uit | Nieuwe wensen | De lijst met fouten in veiligheid, geld en privacy is leeg | Hassan |
| 14 | Hassan | Livegang: schakelaar aan en publiceren | – | Sparky staat op de homepage; de oude is met de schakelaar terug te halen | – |

Tegelijk mag: 2 met 3, 3 met 4, 4 met 5, 6 met 7, 9 met 10, 11 met 12.

## Bekend over het ontwerp

- De AI-antwoorden, de foto-uitleg en het toetsenbord zijn alleen nagebootst getest, niet op een echte telefoon.
- Adressen, verhalen, vermoedens en materiaallijsten zijn voorbeelden. Hassan loopt vermoedens en materiaal na.
- Haal in het gesprek de verwijzingen naar bellen weg die geen gevaar betreffen, zoals "Haast? Bellen gaat sneller".
- Lange teksten en logica staan nu in één bestand. Neem het gedrag en uiterlijk over, niet de opbouw.
