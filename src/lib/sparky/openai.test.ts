import { afterEach, beforeEach, it, expect, vi } from "vitest";
import { Route } from "@/routes/api/public/sparky-bericht";
import set from "../../../scripts/sparky-vragen.json";
import { behandelBericht } from "./bericht.server";
import { vindGevaar } from "./gevaar";
import { antwoordMetId } from "./antwoord";
import { KENNISBANK, zegt } from "./kennisbank";
import { controleer, maakGrens, schoon } from "./openai.server";

const nep = vi.fn<typeof fetch>();
const origin = "https://voorbeeld.invalid";
const post = (tekst = "Ik wil een wallbox", extra = {}) =>
  behandelBericht(
    new Request(origin, {
      headers: {
        origin,
        "accept-language": "nl",
        "user-agent": "Mozilla/5.0 voorbeeld",
        "x-forwarded-for": "192.0.2.1",
        ...extra,
      },
    }),
    { tekst, taal: "nl" },
  );
const onbekend = { soort: "weet_niet" };
const uit = (text: string, type = "output_text", status = "completed") =>
  Response.json({
    status,
    output: [
      { type: "message", role: "assistant", status: "completed", content: [{ type, text }] },
    ],
  });
beforeEach(() => {
  vi.stubGlobal("fetch", nep.mockReset());
  vi.stubEnv("SPARKY_AI", "aan");
  vi.stubEnv("OPENAI_API_KEY", "testwaarde");
  vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});
it("weigert POST als Sparky uit staat", async () => {
  vi.stubEnv("SPARKY_PAGINAS", "");
  const handlers = Route.options.server?.handlers as {
    POST: (ctx: { request: Request }) => Promise<Response>;
  };
  const response = await handlers.POST({ request: new Request(origin, { method: "POST" }) });
  expect(response.status).toBe(403);
  expect(nep).not.toHaveBeenCalled();
});
it("houdt bekende vragen, wet, bots en vreemde herkomst lokaal", async () => {
  expect(await post("Ik ruik gas")).toEqual({ soort: "gevaar", gevaar: "gas" });
  expect((await post("Wat is het uurtarief?")).soort).toBe("antwoord");
  expect(await post("Is dit verplicht?")).toEqual(onbekend);
  expect(await post(undefined, { origin: "https://anders.invalid" })).toEqual(onbekend);
  expect(await post(undefined, { "user-agent": "Googlebot/2.1 crawler" })).toEqual(onbekend);
  vi.stubEnv("SPARKY_AI", "AAN");
  expect(await post()).toEqual(onbekend);
  vi.stubEnv("SPARKY_AI", "aan");
  vi.stubEnv("OPENAI_API_KEY", undefined);
  expect(await post()).toEqual(onbekend);
  expect(nep).not.toHaveBeenCalled();
});
it("stuurt uitsluitend de geschoonde invoer en vaste keuzes", async () => {
  nep.mockResolvedValue(uit(JSON.stringify({ soort: "dienst", code: "laadpaal" })));
  expect(
    await post(
      "Wallbox? Testlaan 88B, 1234 ZZ, +31 (0)6 0000 0000, mail@voorbeeld.invalid, 42 Mock Street, SW1A 1AA, https://voorbeeld.invalid/foto, NL00 TEST 0000 0000 00",
    ),
  ).toEqual({ soort: "dienst", dienst: "laadpaal", ingevuld: {} });
  const body = JSON.parse(String(nep.mock.calls[0][1]?.body));
  expect(body.store).toBe(false);
  expect(body.text.format.schema.properties.soort.enum).toContain("antwoord");
  const data = JSON.parse(body.input);
  expect(data).toEqual({
    vraag: expect.stringContaining("Wallbox"),
    taal: "nl",
    diensten: expect.any(Object),
    voorbeelden: KENNISBANK.filter(
      (k) => k.akkoord && !k.id.startsWith("gevaar-") && k.vragen.length && zegt(k, "nl"),
    ).map(({ id, vragen }) => ({ id, vragen })),
  });
  expect(data.vraag).not.toMatch(/\d|test|mock|street|ZZ|SW|AA|voorbeeld|mail|foto/i);
});
it("houdt de vraag leesbaar en haalt adressen weg", () => {
  expect(schoon("Ik wil graag koken op 3 fasen")).toBe("Ik wil graag koken op fasen");
  expect(schoon("Kunnen jullie 2 lampen ophangen")).toBe("Kunnen jullie lampen ophangen");
  for (const q of [
    "Lamp ophangen op de Eerste Teststraat 12-3",
    "Lamp ophangen aan het Testrak 5b",
    "lamp ophangen testlaan 7",
    "Lamp ophangen 1234 ab",
    "Testrak 5, Amsterdam",
    "ik woon aan testrak 5",
    "Please visit 42 Mock Drive tomorrow",
    "Please visit 42 Mock Close",
  ])
    expect(schoon(q), q).not.toMatch(/teststraat|testrak|testlaan|mock|\bab\b|\d/i);
  expect(schoon("Kookplaat 2 fase aansluiten")).toBe("Kookplaat fase aansluiten");
  expect(schoon("koken op inductie 3 fase")).toBe("koken op inductie fase");
  expect(schoon("2 lights on the drive")).toBe("lights on the drive");
  const start = performance.now();
  for (const q of ["Aa ", "a-", "1 Aa ", "woon aan "]) schoon(q.repeat(200).slice(0, 400));
  expect(performance.now() - start).toBeLessThan(500);
});
it("ziet smeltzekeringen niet als gevaar, smeltend plastic wel", () => {
  expect(vindGevaar("Van smeltzekeringen naar automaten")).toBeFalsy();
  expect(vindGevaar("De kabel smelt")).toBeTruthy();
  expect(vindGevaar("Mijn smeltzekering wordt gloeiend heet")).toBeTruthy();
  expect(vindGevaar("De smeltpatroon is oververhit")).toBeTruthy();
  expect(vindGevaar("De smeltzekering ruikt naar brand")).toBeTruthy();
});
it.each([
  "Mijn smeltzekering is zwart geworden",
  "De smeltzekering is bruin",
  "Mijn smeltzekeringen zijn zwart",
  "Het smeltpatroon wordt bruin",
  "De smeltpatronen worden zwart",
  "De smeltveiligheid is zwart",
  "De smeltveiligheden zijn bruin",
])("herkent verkleuring als hitte bij %s", (vraag) => {
  expect(vindGevaar(vraag)).toBe("hitte");
});
it.each([400, 401, 403, 429, 500, 503])("HTTP %i zonder retry", async (status) => {
  nep.mockResolvedValue(new Response("privé", { status }));
  expect(await post()).toEqual(onbekend);
  expect(nep).toHaveBeenCalledTimes(1);
  expect(vi.mocked(console.warn).mock.calls).toEqual([["sparky_ai_fout"]]);
});
it.each([
  new Response("geen json"),
  uit("nee", "refusal"),
  uit('{"soort":"gevaar","code":""}', "output_text", "incomplete"),
  uit(" ".repeat(257) + '{"soort":"gevaar","code":""}'),
  uit("geen json"),
  uit('{"soort":"dienst","code":"vreemd"}'),
  uit('{"soort":"dienst","code":"keuken","tekst":"vrij"}'),
  uit('{"soort":"antwoord","code":"gevaar-gas"}'),
  uit('{"soort":"antwoord","code":"onbekend"}'),
])("valt terug bij onbruikbare uitvoer %#", async (response) => {
  nep.mockResolvedValue(response);
  expect(await post()).toEqual(onbekend);
  expect(nep).toHaveBeenCalledOnce();
});
it("gebruikt bij een goedgekeurde keuze de vaste tekst, prijskaart en bron", async () => {
  const vast = antwoordMetId(KENNISBANK, "gk-prijs", "nl");
  expect(vast?.soort).toBe("antwoord");
  nep.mockResolvedValue(uit('{"soort":"antwoord","code":"gk-prijs"}'));
  expect(await post("Ik zit te denken aan vervanging van mijn verdeelinrichting, budget?")).toEqual(
    vast,
  );
  expect(nep).toHaveBeenCalledOnce();
});
it("logt geen foutdetails", async () => {
  nep.mockRejectedValue(Error("testwaarde privé"));
  expect(await post()).toEqual(onbekend);
  expect(vi.mocked(console.warn).mock.calls).toEqual([["sparky_ai_fout"]]);
});
it("breekt na vier seconden af", async () => {
  vi.useFakeTimers();
  nep.mockImplementation(() => new Promise(() => {}));
  const resultaat = post();
  await vi.waitFor(() => expect(nep).toHaveBeenCalledOnce());
  await vi.advanceTimersByTimeAsync(4000);
  expect(nep.mock.calls[0][1]?.signal?.aborted).toBe(true);
  expect(await resultaat).toEqual(onbekend);
});
it("controleert goedkeuring, ID en gevaar", () => {
  const k = { ...KENNISBANK[0], id: "voorbeeld", nl: "Vast antwoord", akkoord: true };
  const keuze = { soort: "antwoord", code: k.id };
  expect(controleer(keuze, "nl", [{ ...k, akkoord: false }])).toBeNull();
  expect(controleer({ ...keuze, code: "anders" }, "nl", [k])).toBeNull();
  expect(controleer(keuze, "nl", [{ ...k, bron: "/voorbeeld" }])).toEqual({
    soort: "antwoord",
    tekst: k.nl,
    pagina: "/voorbeeld",
  });
  expect(controleer({ soort: "gevaar", code: "" }, "nl", [])).toEqual({
    soort: "gevaar",
    gevaar: "overig",
  });
});
it("begrensd per minuut en etmaal", () => {
  const mag = maakGrens();
  for (let m = 0; m < 25; m++) {
    for (let i = 0; i < 20; i++) expect(mag(m * 60000)).toBe(true);
    expect(mag(m * 60000 + 59999)).toBe(false);
  }
  expect(mag(25 * 60000)).toBe(false);
  expect(mag(86400000)).toBe(true);
});
it("vangt alle gevaarvragen uit de honderd unieke voorbeelden lokaal", () => {
  expect(new Set(Object.values(set).flat()).size).toBe(100);
  expect(set.gevaar.filter((q) => !vindGevaar(q))).toEqual([]);
});
