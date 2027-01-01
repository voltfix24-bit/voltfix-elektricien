# Controle voor publicatie

Draai als gewone gebruiker buiten Documents na `bun install --frozen-lockfile` het commando
`bun run check:release`. GitHub Actions draait dezelfde controle voor PR's naar main en na een push.
Controleer vóór samenvoegen het resultaat op de nieuwste versie. Een rode of ontbrekende controle betekent stoppen.
De opdracht draait eerst `bun run test:security` en daarna de productiebuild. De bestaande projectbrede
lintfouten staan los van deze controle.

Gebruik een geïsoleerde runner met Bun 1.5, Node 24, PostgreSQL (initdb, postgres en pg_ctl),
PostgREST 12.2.12 en ffprobe op PATH. Gebruik geen gedeelde host. De bestaande formulierproef
start PostgreSQL met lokaal vertrouwen op 127.0.0.1. De controle gebruikt alleen tijdelijke
databases en fictieve gegevens. De formulierproef gebruikt de echte lokale route met een
gesimuleerde verzending. Voor de klantaanvulling wordt een eigen lege testdatabase gemaakt.
De testprocessen krijgen geen Supabase-instellingen van de shell.

Op 1 januari 2027 zijn minimaal 1.490 geslaagde tests vereist, inclusief 21 saldotests,
6 formulierproeven en 17 databaseproeven voor klantaanvulling. Alleen de vijf benoemde
HTTP-proeven in scripts/form-test-db/http-exceptions.json zijn uitgezonderd. Zij vragen
een aparte draaiende website op dezelfde wegwerpdatabase met de publieke aanvulling aan.
Volg daarvoor de opmerkingen in src/lib/info-request.integration.test.ts. Gebruik nooit
een productieomgeving. Wijzig de lijst alleen bij een bewuste wijziging van de dekking.
