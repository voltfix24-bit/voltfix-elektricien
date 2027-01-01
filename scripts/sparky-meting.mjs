import { createServer } from "vite";
import { resolve } from "node:path";
import { readFile } from "node:fs/promises";
import { setTimeout as wacht } from "node:timers/promises";

if (
  process.env.SPARKY_METING !== "echte-api" ||
  process.env.SPARKY_AI !== "aan" ||
  !process.env.OPENAI_API_KEY?.trim()
) {
  throw Error(
    "Handmatige meting vereist SPARKY_METING=echte-api, SPARKY_AI=aan en een serversleutel.",
  );
}
const set = JSON.parse(await readFile(new URL("./sparky-vragen.json", import.meta.url), "utf8"));
const server = await createServer({
  configFile: false,
  envFile: false,
  resolve: { alias: { "@": resolve("src") } },
  server: { middlewareMode: true, hmr: false, watch: null },
});
try {
  const { behandelBericht } = await server.ssrLoadModule("/src/lib/sparky/bericht.server.ts");
  const request = new Request("https://voorbeeld.invalid/", {
    headers: {
      origin: "https://voorbeeld.invalid",
      "user-agent": "Mozilla/5.0 Sparky meting",
      "accept-language": "nl",
    },
  });
  const scores = {};
  let aantal = 0;
  for (const [verwacht, vragen] of Object.entries(set)) {
    const soort = ["gevaar", "weet_niet"].includes(verwacht) ? verwacht : "dienst";
    const score = (scores[soort] ??= { goed: 0, totaal: 0 });
    for (const [i, tekst] of vragen.entries()) {
      if (aantal++ && aantal % 20 === 1) await wacht(61000);
      const uit = await behandelBericht(request, {
        tekst,
        taal: i < vragen.length / 2 ? "nl" : "en",
      });
      score.totaal++;
      if ((uit.soort === "dienst" ? uit.dienst : uit.soort) === verwacht) score.goed++;
    }
  }
  console.table(scores);
} finally {
  await server.close();
}
