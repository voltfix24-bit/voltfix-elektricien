import { afterEach, expect, it, vi } from "vitest";
import { maakMeting, maakSparkyMeting } from "./meting";
import { gebeurtenis, ontvangStap } from "./ontvangst.server";
import { periode, overzicht } from "./overzicht.server";

const { insert, rpc, testsessie, consent } = vi.hoisted(() => ({
  insert: vi.fn(),
  rpc: vi.fn(),
  testsessie: vi.fn(),
  consent: vi.fn(),
}));
vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: { from: () => ({ insert }), rpc },
}));
vi.mock("../form-test-link", () => ({ isFormTestSession: testsessie }));
vi.mock("../consent", () => ({ readConsent: consent }));
vi.mock("../ad-visit-tracker", () => ({ bezoekHerkomst: () => "ads" }));
vi.mock("../analytics", () => ({ isLikelyBot: () => false }));
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});
const basis = {
  id: crypto.randomUUID(),
  poging: crypto.randomUUID(),
  volgnummer: 1,
  formulier: "perilex",
  versie: "huidig-1",
  taal: "nl",
  pad: "/perilex",
  soort: "getoond",
  stap: "situatie",
  seconden: 8,
  toestemming: false,
  apparaat: "tablet",
  herkomst: "ads",
};
it("aanvaardt uitsluitend vaste codes en paden zonder parameters", () => {
  for (const extra of [
    { email: "x" },
    { pad: "/admin" },
    { pad: "/a?gclid=1" },
    { stap: "pakket" },
    { stap: "constructor" },
    { versie: "anders" },
    { volgnummer: 201 },
    { soort: "gestart" },
  ])
    expect(gebeurtenis.safeParse({ ...basis, ...extra }).success).toBe(false);
  expect(gebeurtenis.parse(basis)).toMatchObject({ herkomst: null, apparaat: null, seconden: 10 });
  expect(gebeurtenis.parse({ ...basis, toestemming: true })).toMatchObject({
    herkomst: "ads",
    apparaat: "tablet",
  });
});
it("antwoordt ook bij uitgeschakelde meting, bots, te grote invoer en duplicaten met 204", async () => {
  const post = async (body = JSON.stringify(basis), ua = "Mozilla/5.0 (Macintosh)") => {
    const response = await ontvangStap(
      new Request("https://example.org/", {
        method: "POST",
        headers: { "user-agent": ua, "accept-language": "nl" },
        body,
      }),
    );
    expect(response.status).toBe(204);
  };
  vi.stubEnv("STAPPENMETING_ENABLED", undefined);
  await post();
  vi.stubEnv("STAPPENMETING_ENABLED", "true");
  await post(JSON.stringify(basis) + " ".repeat(1024));
  await post(undefined, "Googlebot/2.1 crawler");
  await post("{");
  expect(insert).not.toHaveBeenCalled();
  insert.mockResolvedValue({ error: { code: "23505" } });
  await post();
  expect(insert).toHaveBeenCalledWith(gebeurtenis.parse(basis));
});
function browser() {
  const events: (typeof basis)[] = [];
  vi.stubGlobal("location", { pathname: "/perilex" });
  vi.stubGlobal("navigator", {
    userAgent: "iPhone",
    sendBeacon: (_: string, s: string) => {
      events.push(JSON.parse(s));
      return true;
    },
  });
  return events;
}
it("heropenen en teruggaan tonen opnieuw, succes sluit de poging", () => {
  const events = browser();
  const m = maakMeting("perilex", "nl");
  m.start("situatie");
  m.getoond("situatie");
  m.voltooid();
  m.getoond("foto");
  m.gesloten();
  m.getoond("foto");
  m.getoond("situatie");
  m.fout();
  m.verzonden();
  m.gesloten();
  consent.mockReturnValue({ analytics_storage: "granted" });
  m.start("situatie");
  expect(events.map((e) => e.soort)).toEqual([
    "getoond",
    "voltooid",
    "getoond",
    "gesloten",
    "getoond",
    "getoond",
    "fout",
    "verzonden",
    "getoond",
  ]);
  expect(new Set(events.slice(0, -1).map((e) => e.poging)).size).toBe(1);
  expect(events[0]).toMatchObject({ herkomst: null, apparaat: null });
  expect(events.at(-1)).toMatchObject({ volgnummer: 1, herkomst: "ads", apparaat: "mobile" });
  expect(events.at(-1)?.poging).not.toBe(events[0].poging);
});
it("slaat testsessies over en stuurt geen Sparky-inhoud", () => {
  const events = browser();
  testsessie.mockReturnValueOnce(true);
  maakMeting("groepenkast", "en").start("foto");
  let taal: "nl" | "en" = "nl";
  const { meld: meet, opnieuw } = maakSparkyMeting(() => taal);
  meet({ soort: "geopend", stap: "nieuw" });
  meet({ soort: "gestart", stap: "kast_route" });
  meet({ soort: "stap", stap: "kast_route" });
  meet({ soort: "geopend", stap: "verder" });
  meet({ soort: "doorverwezen", stap: "112" });
  opnieuw();
  meet({ soort: "geopend", stap: "nieuw" });
  taal = "en";
  meet({ soort: "stap", stap: "adres" });
  meet({ soort: "verzonden", stap: "klaar" });
  expect(events.map((e) => [e.soort, e.stap, e.taal])).toEqual([
    ["getoond", "begin", "nl"],
    ["voltooid", "begin", "nl"],
    ["getoond", "kast_route", "nl"],
    ["doorverwezen", "kast_route", "nl"],
    ["getoond", "begin", "nl"],
    ["voltooid", "begin", "en"],
    ["getoond", "adres", "en"],
    ["voltooid", "adres", "en"],
    ["getoond", "klaar", "en"],
    ["verzonden", "klaar", "en"],
  ]);
  expect(new Set(events.map((e) => e.poging)).size).toBe(2);
  events.forEach((e) => gebeurtenis.parse(e));
});
it("gebruikt Amsterdamse kalenderdagen rond beide klokwissels", () => {
  expect(periode(7, new Date("2026-03-29T22:00Z"))).toEqual({
    vanaf: "2026-03-24",
    tot: "2026-03-30",
  });
  expect(periode(7, new Date("2026-10-25T22:59Z"))).toEqual({
    vanaf: "2026-10-19",
    tot: "2026-10-25",
  });
});
it("houdt eerdere cijfers zichtbaar als opslaan uit staat", async () => {
  vi.stubEnv("STAPPENMETING_ENABLED", "false");
  vi.useFakeTimers({ now: new Date("2026-12-28T12:00Z") });
  rpc
    .mockResolvedValueOnce({
      data: {
        eersteMeting: "2026-12-26T23:30:00Z",
        formulieren: [{ formulier: "perilex", gestart: 4, stappen: [], perDag: [] }],
      },
    })
    .mockResolvedValueOnce({ error: { code: "42P01" } })
    .mockResolvedValueOnce({ error: { code: "57014" } });
  const eerder = await overzicht(7);
  expect(eerder).toMatchObject({ actief: false, formulieren: [{ gestart: 4 }] });
  expect(eerder.formulieren[0].perDag.map((d) => d.dag)).toEqual(["2026-12-27", "2026-12-28"]);
  expect(await overzicht(7)).toMatchObject({ actief: false, formulieren: [] });
  await expect(overzicht(7)).rejects.toThrow();
});
