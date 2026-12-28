import { bewaar, lees, pogingVoor, zendingVan } from "./bewaar";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { VOLTFIX } from "@/components/sparky/klant";
import { Bewaard, Klaar, type Omgeving } from "@/components/sparky/schermen";
import { trackLeadSuccess } from "@/lib/analytics";
import { leegContact, type Foto, type Taal, type Werkbon } from "./contract";
import { maakEchteDienst } from "./echte-dienst";
import { doe, nieuwGesprek } from "./gesprek";
import { metingen, type Meting } from "./meting";
import { uitslagVan } from "./uitslag";

vi.mock("@/lib/analytics", async (echt) => ({
  ...(await echt<typeof import("@/lib/analytics")>()),
  trackLeadSuccess: vi.fn(),
}));

const werkbon = {
  versie: 1,
  taal: "nl",
  dienst: "storing",
  antwoorden: {},
  extras: [],
  voorkeur: { soort: "zsm" },
  getoond: { route: "monteur", prijs: null },
} as unknown as Werkbon;
const contact = {
  ...leegContact,
  naam: "Test Persoon",
  telefoon: "0612345678",
  straat: "Teststraat",
  huisnummer: "1",
  postcode: "1012AB",
  plaats: "Amsterdam",
};

describe("wat de server antwoordt", () => {
  const antwoordt = (body: unknown, status = 200) => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_: unknown, init?: RequestInit) =>
        init?.method === "POST" ? Response.json(body, { status }) : Response.json([]),
      ),
    );
    return maakEchteDienst({ controle: async () => "token" }).verstuur({
      werkbon,
      contact,
      fotos: [],
      idempotencyKey: "sleutel",
    });
  };
  beforeEach(() => {
    vi.mocked(trackLeadSuccess).mockClear();
    vi.stubGlobal("location", { pathname: "/", search: "", href: "http://localhost/" });
  });
  afterEach(() => vi.unstubAllGlobals());

  it("markeert pas na voorbereiding en direct voor POST", async () => {
    const stappen: string[] = [];
    vi.stubGlobal("fetch", async (_: string, init?: RequestInit) => {
      if (init?.method === "POST") stappen.push("post");
      return Response.json({ success: true, id: "abc" });
    });
    const dienst = maakEchteDienst({ controle: async () => {
      stappen.push("controle");
      return "token";
    }});
    await dienst.verstuur({ werkbon, contact, fotos: [], idempotencyKey: "sleutel",
      voorPost: () => { stappen.push("bewaar"); return true; } });
    expect(stappen).toEqual(["controle", "bewaar", "post"]);
  });

  it.each([true, false])("herhaalt exact dezelfde uploadlijst zonder lokale bestanden (opslag %s)", async (opslag) => {
    const geheugen = new Map<string, string>();
    vi.stubGlobal("sessionStorage", {
      getItem: (k: string) => geheugen.get(k) ?? null,
      removeItem: (k: string) => geheugen.delete(k),
      setItem(k: string, v: string) {
        if (!opslag) throw Error("vol");
        geheugen.set(k, v);
      },
    });
    const id = "01234567-abcd-4123-a456-000000000001";
    const foto = { id, url: "", naam: "a.jpg", categorie: "other" as const, pdf: false,
      bestand: new File(["x"], "a.jpg", { type: "image/jpeg" }) };
    const posts: string[] = [];
    let uploads = 0;
    vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
      if (url.endsWith("attachment")) {
        uploads++;
        expect(lees()).toBeNull();
        return Response.json({ ok: true, attachmentId: id });
      }
      if (!url.endsWith("quote-request")) return Response.json([]);
      const form = init!.body as FormData;
      posts.push(String(form.get("idempotencyKey")) + ":" + String(form.get("attachmentSelection")));
      return Response.json({}, { status: 500 });
    });
    const dienst = maakEchteDienst({ controle: async () => "token" });
    let p = pogingVoor(null, werkbon, contact, [id], () => "vaste-sleutel");
    await expect(dienst.verstuur({ werkbon, contact, fotos: [foto], idempotencyKey: p.sleutel,
      voorPost(selectie) {
        p = { ...p, onbekend: true, selectie };
        expect(bewaar({ poging: p, fotos: [id], id: "gesprek", taal: "nl", gesprek: nieuwGesprek(),
          contact, controle: true, bewerk: null, mijn: [], gelezen: [] })).toBe(opslag);
        return true;
      },
    })).rejects.toThrow("geen antwoord");
    const terug = opslag ? lees()!.poging! : p;
    expect(terug.onbekend).toBe(true);
    const zending = zendingVan<Foto>(terug, [])!;
    await expect(dienst.verstuur({ ...zending, idempotencyKey: terug.sleutel,
      selectie: terug.selectie })).rejects.toThrow("geen antwoord");
    expect(uploads).toBe(1);
    expect(posts).toEqual(Array(2).fill("vaste-sleutel:" + JSON.stringify([{ id, category: "other" }])));
  });

  it("een mislukte of verlopen voorbereiding doet geen aanvraag", async () => {
    const post = vi.fn(() => true);
    const netwerk = vi.fn(async () => Response.json([]));
    vi.stubGlobal("fetch", netwerk);
    const dienst = maakEchteDienst({ controle: async () => { throw Error("controle"); } });
    const a = { werkbon, contact, fotos: [], idempotencyKey: "sleutel", voorPost: post };
    expect(await dienst.verstuur(a)).toEqual({ ok: false, code: "controle" });
    expect(post).not.toHaveBeenCalled();
    const laat = maakEchteDienst({ controle: async () => "token" });
    expect(await laat.verstuur({ ...a, voorPost: () => false })).toMatchObject({ ok: false });
    expect(netwerk).toHaveBeenCalledTimes(2); // Alleen de twee kennisbankvragen
  });

  it("met nummer: ontvangen, en het telt één keer", async () => {
    const r = await antwoordt({ success: true, id: "abc" });
    expect(r.ok && uitslagVan(r)).toEqual({ soort: "ontvangen", id: "abc" });
    expect(trackLeadSuccess).toHaveBeenCalledTimes(1);
  });
  it("bewaard zonder nummer: tussenstatus, en het telt niet", async () => {
    const r = await antwoordt({ success: true, stored: true });
    expect(r.ok && uitslagVan(r)).toEqual({ soort: "bewaard" });
    expect(trackLeadSuccess).not.toHaveBeenCalled();
  });
  it("geen nummer en niet bewaard: onbekend", async () => {
    for (const body of [{ success: true }, { success: true, stored: false }, null]) {
      const r = await antwoordt(body ?? {});
      expect(r.ok && uitslagVan(r)).toEqual({ soort: "onbekend" });
    }
    expect(trackLeadSuccess).not.toHaveBeenCalled();
  });
  it("een storing op de server blijft onbekend: dan gooit versturen een fout", async () => {
    await expect(antwoordt({}, 503)).rejects.toThrow();
    expect(trackLeadSuccess).not.toHaveBeenCalled();
  });
});

describe("meten na versturen", () => {
  const na = (stap: "klaar" | "bewaard"): Meting[] =>
    metingen(
      doe(doe(nieuwGesprek(), { type: "dienst", dienst: "storing" }), { type: "naar", stap }),
      new Set(),
    );
  it("telt alleen met een nummer als verzonden", () => {
    expect(na("klaar").map((m) => m.soort)).toContain("verzonden");
    expect(na("bewaard")).toEqual([]);
  });
});

describe("wat de klant ziet", () => {
  const o = (taal: Taal) =>
    ({ klant: VOLTFIX, taal, fotos: [], sluit() {}, nieuw() {}, bel() {} }) as unknown as Omgeving;
  const tekst = (html: string) =>
    html
      .replace(/<[^>]+>/g, " ")
      .replaceAll("&#x27;", "'")
      .replace(/\s+/g, " ");
  const bewaard = (taal: Taal) =>
    tekst(renderToStaticMarkup(createElement(Bewaard, { o: o(taal), werkbon, contact })));
  const klaar = (taal: Taal) =>
    tekst(
      renderToStaticMarkup(createElement(Klaar, { o: o(taal), werkbon, contact, kenmerk: "ABC1" })),
    );

  it("meldt Aanvraag ontvangen alleen met een nummer", () => {
    expect(klaar("nl")).toContain("Aanvraag ontvangen");
    expect(klaar("nl")).toContain("ABC1");
    expect(klaar("en")).toContain("Request received");
    expect(bewaard("nl")).not.toMatch(/ontvangen|Kenmerk/);
    expect(bewaard("en")).not.toMatch(/received|Reference/);
  });
  it("zegt in beide talen wat er wel en niet is, met de gegevens erbij", () => {
    for (const deel of [
      "Je gegevens zijn bewaard",
      "Kantoor kijkt ze eerst na",
      "nog geen aanvraagnummer en nog geen afspraak",
      "niets opnieuw te versturen",
      "Bel ons",
    ])
      expect(bewaard("nl")).toContain(deel);
    for (const deel of [
      "Your details are saved",
      "The office will check them first",
      "no request number and no appointment yet",
      "don't need to send anything again",
      "Call us",
    ])
      expect(bewaard("en")).toContain(deel);
    for (const taal of ["nl", "en"] as const) {
      expect(bewaard(taal)).toContain("Teststraat 1, Amsterdam");
      expect(bewaard(taal)).toContain("0612345678");
      expect(bewaard(taal)).not.toMatch(/minu|\buur\b|\buren\b|\bhours?\b/i);
    }
  });
});
