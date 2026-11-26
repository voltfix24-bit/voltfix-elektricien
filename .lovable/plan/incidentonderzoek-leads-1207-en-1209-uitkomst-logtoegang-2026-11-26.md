# Incidentonderzoek leads 1207 en 1209 – uitkomst logtoegang

Geen vervolgactie. Dit document legt alleen de bevinding vast.

## Bevinding
- Productielogs van de server zijn voor mij alleen in te zien voor het **laatste uur**. Een zoekopdracht op `quote-request` (productie en preview) gaf geen resultaten.
- Beide verzoeken (05:59:54 en 11:27:03 UTC) vallen buiten dat uur. Ik kan ze dus niet bekijken.

## Wat ontbreekt
- Historische toegangslogs van hosting en server in productie (statuscode, correlatie-ID, host productie/preview, verwerkingstijd).
- De Turnstile-uitkomst per verzoek. Die staat alleen in die logs, en alleen als de route hem logt.

## Harde feiten tegenover tijdscorrelatie
- Hard: de database-inhoud van 1207/1209, die je al hebt gecontroleerd.
- Alleen tijdscorrelatie: de eerder genoemde formulierbezoeken rond die tijdstippen. Er is geen correlatie-ID die de verzoeken aan elkaar koppelt.

## Zelf controleren in Lovable
- Open het project, ga naar **Cloud** en kies **Logs** (server- en functielogs). Filter op `/api/public/quote-request` en op de tijdvensten rond 05:59 en 11:27 UTC.
- Hoe lang logs bewaard blijven, hangt af van je abonnement. Logs die verlopen zijn, kan niemand meer opvragen.
