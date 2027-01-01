# Kritische controle van de roadmap, door Codex

Je controleert het plan, je bouwt niets. Claude heeft het plan geschreven, dus zoek naar wat Claude over het hoofd zag. Beleefd instemmen helpt Hassan niet.

Lees `ROADMAP.md`, `DIENSTEN.md`, `OPDRACHTEN.md` en `WERKWIJZE.md` in deze map en de `AGENTS.md` van de repo. Controleer beweringen in de code van `origin/main`. Noem bij elk punt het bestand.

## Beantwoord deze vragen

1. **Klopt het met de code?** Bestaan de genoemde onderdelen en doen ze wat het plan zegt? Denk aan de prijslijst, `perilex-routing.ts`, foto-upload, offertes, `dispatchLead()` en de doorgifte naar Booking.
2. **Blijft de site heel?** Kan de testpagina achter de beheerderslogin zonder gevolgen voor bezoekers? Werkt de schakelaar echt per direct, met server-rendering, cache en NL en EN? Wat gebeurt er met Google, laadsnelheid en de advertentiemeting?
3. **Lovable:** wat gaat er mis bij merges, migraties en publiceren? Mag een tabel met `sparky_` ernaast zonder risico?
4. **AI:** is de AI van Lovable via `LOVABLE_API_KEY` geschikt, wat kost die en waar gaan de gegevens heen? Zo niet, wat is het eenvoudigste alternatief?
5. **Veiligheid en privacy:** misbruik, limieten, foto's met persoonsgegevens, toegang tot een gesprek via een link, bewaartermijnen, en wat er in deze openbare repo komt te staan.
6. **Volgorde en omvang:** wat is te groot, dubbel of te vroeg? Welke opdracht moet eerder? Wat kan eruit zonder dat een klant het merkt?
7. **Diensten:** welke vraag ontbreekt voor een goede offerte of voor het juiste materiaal, en welke vraag kan weg?
8. **Wat vergeet het plan helemaal?**

## Zo lever je het op

Schrijf `CONTROLE-UITKOMST.md` in deze map, in eenvoudig Nederlands, hooguit één A4:

- Bovenaan één regel: **AKKOORD**, **AKKOORD NA AANPASSING** of **EERST ANDERS**, met de reden.
- **Moet anders vóór we bouwen:** hooguit vijf punten. Per punt: wat er mis is, bewijs uit de code, en een concreet voorstel.
- **Kan later:** korte lijst.
- **Klopt niet in het plan:** elke bewering die je in de code niet terugvond.
- **Keuze voor Hassan:** alleen als hij echt moet kiezen, met opties en jouw advies.

Weet je iets niet zeker, zeg dat. Wijzig geen andere bestanden, geen code en geen database.
