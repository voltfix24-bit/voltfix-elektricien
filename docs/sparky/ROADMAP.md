# Roadmap

De leesversie voor Hassan staat in het document "Sparky: roadmap naar live". Bij een verschil: vraag Hassan welke geldt.

| Stap | Wat | Klaar als |
|---|---|---|
| 0. Klaarzetten | Testpagina achter de beheerderslogin, schakelaar voor de homepage, projectbord | De testpagina werkt en de huidige homepage is onveranderd |
| 1. Kern en storing | Op de testpagina: gesprek, huis, typen, foto, storing van begin tot eind, 40 antwoorden, "Ik vraag het na", NL en EN | Hassan kan op zijn telefoon een proefstoring doen die compleet in de backoffice staat |
| 2. Groepenkast en perilex | Op de testpagina: alle vragen uit `DIENSTEN.md`, bestaande prijsregels, concept in het bestaande offertescherm | Vijf proefaanvragen per dienst zonder navragen om te zetten in een offerte |
| 3. Overige diensten | Op de testpagina: laadpaal, keuken, renovatie, stopcontacten en verlichting, keuring | Drie proefaanvragen per dienst: vooraf is bekend wat de monteur aantreft |
| 4. Testen en livegang | Alles samen getest; pas daarna neemt Sparky het bovenste deel van de homepage over | 100 testvragen gedaan, elke gevaarvraag goed, geen verzonnen prijs, Hassan zegt ja |
| 5. Daarna | Vergelijken met de oude homepage, echte klusverhalen, tijden uit Booking, meerwerk, WhatsApp en mail | Minstens zoveel aanvragen en telefoontjes als de oude homepage |

**Stap 1 tot en met 3 staan naast de website.** Alleen een beheerder ziet de testpagina. Er verandert niets voor bezoekers tot stap 4.

## Routes

De vragen per dienst staan in `DIENSTEN.md`. Dit is het overzicht.

| Klant | Vragen | Uitkomst |
|---|---|---|
| Storing | Vertrek, apparaat, wat merk je; meterkast of foto als het onduidelijk is | Veilige check, dan monteur |
| Groepenkast | Foto's; inductie, laadpaal, zonnepanelen, extra groepen | Offerte op afstand of schouw |
| Keuken | Apparaten, keukentekening, foto meterkast, plaatsingsdatum | Offerte op afstand als alles compleet is, anders schouw |
| Renovatie | Soort woning, deel of geheel, tekening, wanneer de muren open zijn | Schouw |
| Perilex of laadpaal | Foto aansluiting en meterkast, plek | Vaste prijs of vanafprijs |
| Kleine klus | Wat, hoeveel, foto | Vaste prijs of uurtarief |
| Lopende klus of garantie | Naam of offertenummer, wat er speelt | Vraag naar kantoor |

## Bestaat al: hergebruiken

- Prijzen: `src/lib/pricing.ts` en de gepubliceerde prijslijst in `catalog_versions`
- Groepenkast met pakketten, opties, foto en schouw: `src/components/groepenkast-booking.tsx`
- Adres zoeken via PDOK: dezelfde component
- Foto's verkleinen en veilig opslaan: `src/lib/booking/attachments.ts`, `image-sanitize.ts`
- Aanvraag opslaan: `src/routes/api/public/quote-request.ts`
- Offertes: `src/lib/quotes.functions.ts` en `/admin/offertes`
- Doorgifte naar Booking, nu alleen perilex: `src/lib/booking-forward.server.ts`
- Checklist voor een nieuwe dienst: `docs/booking/service-onboarding.md`
