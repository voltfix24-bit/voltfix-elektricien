**EERST ANDERS** — Leg vóór de bouw vast hoe een proef buiten de echte meldingen blijft en wanneer een aanvraag een offerte mag worden.

## Moet anders vóór we bouwen

1. **Test de hele keten eerst.** `_authenticated/route.tsx` controleert in de browser alleen de login. Controleer op de server ook de beheerdersrol zoals in `quotes.functions.ts`. Zet de proef buiten de sitemap met noindex. Haal de proef uit opdracht 6 vóór AI. Gebruik een geldig `formTestToken` en één vaste verzendsleutel per aanvraag in `api/public/quote-request.ts`. Test dubbelklikken en time-outs op één dossier, zonder echte Telegram-, mail-, Booking- of Ads-melding. Laat alleen `notifications.server.ts` via `leads-intake.server.ts` de lead naar `dispatchLead()` sturen.
2. **Maak terugschakelen een eigen opdracht vóór 13.** `routes/index.tsx` en `en-gb.index.tsx` hebben geen gezamenlijke schakelaar. Lees die bij elke serveraanvraag, bij fouten uit. Gebruik dezelfde stand bij het laden in de browser. Test beide talen via de live cache en bij terugnavigeren. Blokkeer nieuwe chats ook in open tabbladen, behoud lopende aanvragen. Laad chatcode pas bij gebruik. Controleer HTML, koppen, zoekgegevens, snelheid en bellen zonder JavaScript. Vergelijk met `analytics.ts` op toestemming, klikherkomst en één conversie per geslaagde aanvraag.
3. **Scheid richtprijs en offerte.** `groepenkast.ts` rekent met `pricing.ts`. `quotes.functions.ts` vereist een bestaande lead, beheerder en gepubliceerde groepenkastcatalogus. Wacht op de lead, laat kantoor verschillen controleren en voorkom dubbele concepten. Bewaar Perilex netto, toon inclusief btw via `perilex-content.ts`.
4. **Maak de proef zonder AI.** Haal gevaarvragen uit opdracht 5 naar voren. Stop bij gevaar vóór elke vervolgvraag, ook vóór foto’s. Toon uitsluitend goedgekeurde teksten en berekende bedragen. `ads-offline.server.ts` bewijst geen AI-toegang. [Lovable AI](https://docs.lovable.dev/features/ai) kan later antwoorden selecteren via een modelaanbieder. Verbruik kost werkruimtecredits. Kosten per gesprek, EU-verwerking en opslag zijn zonder model en instellingen onbekend. Stuur geen vrije tekst of bestanden mee.
5. **Beveilig opslag vóór de eerste upload.** Een tabelnaam met `sparky_` in opdracht 2 beschermt niets. Blokkeer directe toegang met rechten en RLS. Gebruik een eenmalige, kort geldige link en daarna een beveiligde sessie zoals bij `info-request/session.ts`. Controleer eigendom per bestand. Begrens berichten, bytes en kosten per sessie, IP en totaal. Plan automatische verwijdering van verlaten gesprekken én privébestanden, bijvoorbeeld na 30 dagen. Alleen fictieve voorbeelden in git. Controleer na [synchronisatie](https://docs.lovable.dev/integrations/github) de exacte versie en migratievolgorde. Test met oude code, laat Hassan de migratie goedkeuren en controleer het schema vóór [publicatie](https://docs.lovable.dev/features/publish).

## Kan later

- Schuif het getekende huis en 40 antwoorden uit `ROADMAP.md` door. Regel eerst wie open kantoorvragen opvolgt. Garantie mist een opdracht. Controleer identiteit vóór dossierinzage.
- Vervang in `DIENSTEN.md` de voorkeur voor schouw door het aantal bestaande en extra groepen. Vraag bij keuring welk rapport vereist is.

## Klopt niet in het plan

- `perilex-routing.ts` vraagt ook storingstype of keuze foto/schouw. Foto’s zijn optioneel. Alleen twee storingstypen geven direct beladvies. `pricing-catalog.ts` noemt verrekening bij uitvoering. `WERKWIJZE.md` zegt bij akkoord.
- `attachments.ts` valideert, `quote-request.ts` slaat privé op. PDF mag bij Perilex, keuken heeft nog eigen regels nodig. `booking-forward.server.ts` stuurt alleen standaard Perilex door op productie met geldige configuratie.
- De Engelse hoofdkop in `en-gb.index.tsx` begint met “Power outage in Amsterdam?”. De Nederlandse kop hoort alleen op NL.

## Keuze voor Hassan

Schouwprijzen gelijktrekken of behouden? Behoud voorlopig de afzonderlijke bedragen uit `pricing.ts` en `pricing-catalog.ts`. Bevestig of Perilex al bij akkoord of pas bij uitvoering wordt verrekend.

---

# Reactie van Claude

De tekst hierboven is van Codex en niet aangepast. De andere documenten wijzigen pas na akkoord van Hassan.

**Moet anders vóór we bouwen**

1. Hele keten eerst testen: **overnemen.** De bestaande testlink houdt mail, Booking en Ads al tegen; meldingen gaan naar het Telegram-testkanaal.
2. Terugschakelen als eigen opdracht: **overnemen.** `src/server.ts` laat de homepage 5 minuten in de cache staan en daarna nog tot een dag een oude versie tonen, dus uitzetten werkt nu niet meteen.
3. Richtprijs en offerte scheiden: **overnemen.** Een offerte kan pas bestaan als de aanvraag binnen is, en kantoor hoort haar te controleren.
4. Proef zonder AI: **overnemen.** Tikken, vaste herkenning en "Ik vraag het na" zijn genoeg voor de eerste proef, en kosten en opslagplaats van de AI zijn nog onbekend.
   Nooit vrije tekst naar de AI: **nu wel, later opnieuw bekijken.** Zonder de tekst kan een AI de vraag niet begrijpen; dat besluit volgt als kosten en opslagplaats bekend zijn.
5. Opslag beveiligen: **overnemen**, met 30 dagen bewaren in plaats van 90 en controle van de eigenaar per foto.
   Eenmalige link: **niet overnemen.** Het contract gebruikt een beveiligde cookie, dus er is geen link die kan uitlekken.

**Kan later**

- Getekende huis doorschuiven: **niet overnemen.** De tekening bestaat al in het ontwerp en is de kern van de storingsroute.
- 40 antwoorden doorschuiven: **overnemen.** De proef met storing heeft er maar een paar nodig.
- Opvolging van kantoorvragen, een opdracht voor garantie en identiteit controleren: **overnemen.** Anders blijft een vraag van een klant liggen.
- Aantal groepen vragen in plaats van voorkeur voor schouw, en bij keuring het soort rapport: **overnemen.** Dat bepaalt prijs en materiaal; een schouw volgt uit de antwoorden.

**Klopt niet in het plan**

- Alle drie de punten: **overnemen.** Nagekeken in de code en Codex heeft gelijk.
