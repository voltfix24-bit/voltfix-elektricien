# Roadmap

De leesversie voor Hassan staat in het document "Sparky: roadmap naar live". Bij een verschil: vraag Hassan welke geldt.

| Stap | Wat | Klaar als |
|---|---|---|
| 0. Klaarzetten | Testpagina achter de beheerderslogin, schakelaar voor de homepage, projectbord | De testpagina werkt en de huidige homepage is onveranderd |
| 1. Sparky op de homepage | Bovenste deel vervangen, NL en EN; storing van begin tot eind; groepenkast en perilex openen de bestaande aanvraag, ander werk een korte aanvraag met foto; 40 antwoorden; "Ik vraag het na" | 100 testvragen gedaan, elke gevaarvraag goed, geen verzonnen prijs, Hassan zegt ja |
| 2. Groepenkast en kleine klussen | Foto's en wensen, richtprijs, offerte op afstand of schouw, concept in het bestaande offertescherm | Vijf proefaanvragen zonder extra vragen om te zetten in een offerte |
| 3. Keuken en renovatie | Tekening, apparaten, planning, schouw van € 90 | Bij drie proefklussen is vooraf bekend wat de monteur aantreft |
| 4. Meten en uitbreiden | Vergelijken met de oude homepage, echte klusverhalen, Sparky op de storings- en groepenkastpagina | Minstens zoveel aanvragen en telefoontjes als de oude homepage |
| 5. Doorbouwen | Tijden uit Booking, meerwerk, WhatsApp en mail, weekoverzicht | Per onderdeel bepaald |

## Routes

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
