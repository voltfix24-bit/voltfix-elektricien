import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Route } from "@/routes/api/public/quote-request";
import { alsAanvraag, isSpoed, keurAanvraag, leesAanvraag, voorKlant } from "./aanvraag";
import type { Antwoorden, Dienst, Voorkeur, Werkbon } from "./contract";
import { DIENSTEN, isSchouw, volgendeVraag } from "./diensten";
import { andereDagen, opMoment, overDagen, tijdblokken } from "./moment";
import { prijsMetExtras } from "./prijs";
import { leesSchakelaar } from "./schakelaar";

/** Zoals de chat hem maakt, met steeds het eerste veilige antwoord. */
function werkbon(dienst: Dienst, voorkeur: Voorkeur = { soort: "zsm" }): Werkbon {
  const def = DIENSTEN[dienst];
  const antwoorden: Antwoorden = {};
  const klaar: string[] = [];
  for (let v = volgendeVraag(def, antwoorden, klaar); v; ) {
    const eerste = v.opties?.find((o) => !o.gevaar)?.code ?? "";
    antwoorden[v.code] =
      v.soort === "foto"
        ? { soort: "foto", overgeslagen: true }
        : v.soort === "meer"
          ? { soort: "meer", codes: [eerste] }
          : v.soort === "aantal"
            ? { soort: "aantal", aantallen: { [eerste]: 1 } }
            : v.soort === "huis"
              ? {
                  soort: "huis",
                  alles: false,
                  plekken: [{ kamer: v.huis!.kamers[0], alles: true, apparaten: [], anders: "" }],
                }
              : v.soort === "tekst"
                ? { soort: "tekst", tekst: "x" }
                : { soort: "keuze", code: eerste };
    klaar.push(v.code);
    v = volgendeVraag(def, antwoorden, klaar);
  }
  const u = opMoment(def.uitkomst(antwoorden, new Date()), voorkeur);
  return {
    versie: 1,
    dienst,
    dienstVersie: def.versie,
    taal: "nl",
    antwoorden,
    check: null,
    extras: [],
    eigenWoorden: "",
    voorkeur,
    getoond: { route: u.route, prijs: prijsMetExtras({ dienst, extras: [] }, u) },
    whatsapp: false,
  };
}
const adres = { straat: "Teststraat", huisnummer: "1", plaats: "Amsterdam" };
const klant = { naam: "Test Klant", telefoon: "0612345678", email: null, postcode: "1012JS" };
const ruw = (w: Werkbon) => JSON.stringify({ werkbon: w, adres });
const lees = (w: Werkbon) => {
  const r = leesAanvraag(ruw(w));
  if (!r.ok) throw Error(r.code);
  return r.aanvraag;
};
const alle = Object.keys(DIENSTEN) as Dienst[];

describe("de server controleert de werkbon", () => {
  it.each(alle)("neemt een gewone aanvraag aan: %s", (d) => {
    expect(keurAanvraag(lees(werkbon(d)).werkbon)).toBeNull();
  });
  it.each(alle)("rekent hetzelfde uit bij een gekozen dag: %s", (d) => {
    const schouw = isSchouw(werkbon(d));
    const datum = andereDagen(d, new Date(), schouw)[0];
    const blok = tijdblokken(d, datum, new Date(), schouw)[0];
    const w = werkbon(d, { soort: "datum", datum, blok });
    expect(keurAanvraag(lees(w).werkbon)).toBeNull();
  });
  it("weigert een ander bedrag", () => {
    const w = werkbon("storing");
    w.getoond.prijs!.totaalCenten = 100;
    expect(keurAanvraag(w)).toBe("price_changed");
  });
  it("weigert onbekende codes, extra's en velden", () => {
    const w = werkbon("perilex");
    expect(keurAanvraag({ ...w, extras: ["gratis"] })).toBe("ongeldig");
    expect(keurAanvraag({ ...w, antwoorden: { nep: { soort: "keuze", code: "x" } } })).toBe(
      "ongeldig",
    );
    expect(leesAanvraag(JSON.stringify({ werkbon: { ...w, korting: 50 }, adres })).ok).toBe(false);
    expect(leesAanvraag("{").ok).toBe(false);
  });
  it("weigert een oude vragenlijst en een dag die niet kan", () => {
    const w = werkbon("perilex");
    expect(keurAanvraag({ ...w, dienstVersie: 0 })).toBe("vragen_gewijzigd");
    const voorkeur = { soort: "datum", datum: overDagen(-3), blok: "10-12" } as const;
    expect(keurAanvraag({ ...w, voorkeur })).toBe("moment");
    expect(keurAanvraag({ ...w, voorkeur: { ...voorkeur, datum: overDagen(400) } })).toBe("moment");
  });
  it("laat gevaar nooit door als gewone aanvraag", () => {
    const r = leesAanvraag(ruw({ ...werkbon("storing"), eigenWoorden: "ik ruik brandlucht" }));
    expect(r).toEqual({ ok: false, code: "gevaar" });
  });
});

describe("wat kantoor en de monteur krijgen", () => {
  it.each(alle)("zet geen contactgegevens in de omschrijving: %s", (d) => {
    const v = alsAanvraag(lees(werkbon(d)), { ...klant, email: "sam@example.com" }, 2);
    for (const geheim of ["Test Klant", "0612345678", "1012", "Teststraat", "sam@"]) {
      expect(v.message).not.toContain(geheim);
      expect(JSON.stringify(v.opslag)).not.toContain(geheim);
    }
    expect(v.message.length).toBeLessThanOrEqual(2000);
    expect(v.jobType.length).toBeLessThanOrEqual(80);
  });
  it("noemt alleen een storing die nu moet spoed", () => {
    expect(isSpoed(werkbon("storing"))).toBe(true);
    expect(isSpoed({ ...werkbon("storing"), voorkeur: { soort: "later" } })).toBe(false);
    expect(isSpoed(werkbon("perilex"))).toBe(false);
  });
  it("geeft de klant zijn eigen taal", () => {
    expect(voorKlant(werkbon("groepenkast"), "en").jobType).toBe("New fuse box");
  });
});

describe("de schakelaar", () => {
  it("staat uit als er niets of iets onbekends staat", () => {
    for (const x of [undefined, "", "uit", "aan", "true", "alles,x"])
      expect(leesSchakelaar(x)).toEqual([]);
  });
  it("kan per pagina aan", () => {
    expect(leesSchakelaar(" Perilex, groepenkast")).toEqual(["groepenkast", "perilex"]);
    expect(leesSchakelaar("alles")).toHaveLength(5);
  });
});

/* ---------- De echte route, met een nagebootste database ---------- */
const post = (
  Route.options as unknown as {
    server: { handlers: { POST: (ctx: { request: Request }) => Promise<Response> } };
  }
).server.handlers.POST;
type Rij = Record<string, unknown>;
let tabellen: Record<string, Rij[]>;
let mails: number;
let pdok: number;
let piek: boolean;
let foutTabel: string;
let botsingen: number;
let opslag: string[];
const SLEUTEL = "herhaalsleutel0001";
function stuur(w: Werkbon | null, extra: Record<string, string> = {}, sleutel = SLEUTEL) {
  const form = new FormData();
  const velden = {
    turnstileToken: "test",
    name: "Test Klant",
    phone: "0612345678",
    email: "",
    postalCode: "1012JS",
    hp: "",
    sourcePath: "/",
    ...(w ? { sparkyBooking: ruw(w) } : { jobType: "Verlichting", message: "Lamp ophangen" }),
    idempotencyKey: sleutel,
    ...extra,
  };
  for (const [k, v] of Object.entries(velden)) form.set(k, v);
  return post({
    request: new Request("https://voltfix.nl/api/public/quote-request", {
      method: "POST",
      body: form,
    }),
  });
}
beforeEach(() => {
  tabellen = {};
  mails = 0;
  pdok = 0;
  vi.stubEnv("BOOKING_FORMS_FORWARD_ENABLED", "");
  piek = false;
  foutTabel = "";
  botsingen = 0;
  opslag = [];
  vi.stubEnv("VITE_SUPABASE_URL", "http://localhost:54321");
  vi.stubEnv("SUPABASE_URL", "http://localhost:54321");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "test");
  vi.stubEnv("TURNSTILE_SECRET_KEY", "test");
  vi.stubEnv("BOOKING_SPARKY_FORWARD_ENABLED", "");
  vi.stubEnv("SPARKY_PAGINAS", "alles");
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(input instanceof Request ? input.url : String(input));
      if (url.host === "challenges.cloudflare.com") return Response.json({ success: true });
      if (url.host === "api.pdok.nl") {
        pdok++;
        return Response.json({
          response: {
            docs: [
              {
                postcode: "1012JS",
                huisnummer: 12,
                straatnaam: "Teststraat",
                woonplaatsnaam: "Teststad",
              },
            ],
          },
        });
      }
      if (url.host !== "localhost:54321") {
        mails++;
        throw new Error(`Geen netwerk in deze test: ${url.host}`);
      }
      const methode = init?.method ?? "GET";
      const naam = url.pathname.split("/").pop()!;
      const rijen = (tabellen[naam] ??= []);
      if (methode === "HEAD") {
        const buiten = url.searchParams.get("notification_status")?.replace("neq.", "");
        const aantal = rijen.filter((x) => !buiten || x.notification_status !== buiten).length;
        return new Response(null, { headers: { "content-range": `*/${piek ? 15 : aantal}` } });
      }
      if (
        methode === "POST" &&
        url.pathname.includes("/rest/v1/") &&
        !url.pathname.includes("/rpc/")
      ) {
        const nieuw = [JSON.parse(String(init?.body))].flat() as Rij[];
        if (naam === foutTabel) return Response.json({ code: "XX000" }, { status: 500 });
        const uniek =
          naam === "leads" ? "external_ref" : naam === "quote_requests" ? "idempotency_key" : null;
        if (uniek && nieuw[0][uniek] && rijen.some((r) => r[uniek] === nieuw[0][uniek])) {
          if (naam === "quote_requests") botsingen++;
          return Response.json({ code: "23505" }, { status: 409 });
        }
        if (naam === "notification_outbox") {
          for (const r of nieuw) {
            if (!rijen.some((x) => x.kind === r.kind && x.quote_request_id === r.quote_request_id))
              rijen.push(r);
          }
          return Response.json([], { status: 201 });
        }
        for (const r of nieuw)
          rijen.push({
            id:
              r.job_type === "Anders"
                ? "00000000-0000-4000-8000-000000000022"
                : `rij-${rijen.length + 1}`,
            ...r,
          });
        const enkel = new Headers(init?.headers).get("accept")?.includes("object");
        return Response.json(enkel ? rijen.at(-1) : rijen, { status: 201 });
      }
      if (url.pathname.includes("/storage/v1/object/")) {
        opslag.push(`${methode} ${url.pathname.split("/object/")[1]}`);
        return methode === "GET" && !url.pathname.includes("/sign/")
          ? new Response(new Uint8Array([1, 2, 3]))
          : Response.json({ Key: "x", signedURL: "/x" });
      }
      if (naam === "quote_request_attachments") {
        if (methode === "PATCH")
          for (const r of rijen) Object.assign(r, JSON.parse(String(init?.body)));
        return Response.json(rijen);
      }
      const ref = url.searchParams.get("external_ref")?.slice(3);
      if (ref) return Response.json(rijen.filter((r) => r.external_ref === ref));
      const sleutel = url.searchParams.get("idempotency_key")?.slice(3);
      return Response.json(sleutel ? rijen.filter((r) => r.idempotency_key === sleutel) : []);
    }),
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

function metBooking() {
  vi.stubEnv("BOOKING_SPARKY_FORWARD_ENABLED", "true");
  vi.stubEnv("BOOKING_SPARKY_FORWARD_URL", "https://booking.example.test/api/public/web-intake/sparky");
  vi.stubEnv("WEB_INTAKE_SECRET", "x".repeat(32));
  vi.stubEnv("VOLTFIX_TEST_MODE", "");
}

it("zet alleen de gecontroleerde werkbon klaar bij ingeschakelde koppeling", async () => {
  metBooking();
  const w = werkbon("storing");
  expect((await stuur(w)).status).toBe(200);
  expect(tabellen.notification_outbox.find(r => r.kind === "internal_lead")).toMatchObject({
    payload: { bookingFields: { contract: "sparky-v1", urgent: "true", sparkyService: "storing",
      shownPriceInclVatCents: String(w.getoond.prijs!.totaalCenten), idempotencyKey: SLEUTEL } },
  });
});

describe("opslaan via de echte route", () => {
  it("bewaart spam één keer zonder opvolging of filterdetails", async () => {
    metBooking();
    const w = werkbon("storing");
    w.eigenWoorden = "backlink";
    for (let i = 0; i < 2; i++)
      expect(await (await stuur(w)).json()).toEqual({ success: true, stored: true });
    expect(tabellen.leads).toMatchObject([{ status: "blocked_spam" }]);
    expect(tabellen.notification_outbox ?? []).toHaveLength(0);
    expect(mails).toBe(0);
  });
  it.each<Record<string, string>>([
    { name: "x".repeat(81) },
    { phone: "123456789" },
    { postalCode: "1234" },
    { email: "a..b@test.nl" },
    { phone: "1".repeat(21) },
  ])("weigert ongeldige contactgegevens %o", async (velden) => {
    expect((await stuur(werkbon("storing"), velden)).status).toBe(400);
    expect(tabellen.quote_requests ?? []).toHaveLength(0);
  });
  it("geeft alleen de actuele getoonde prijs terug", async () => {
    const w = werkbon("storing");
    const { vorm, totaalCenten } = w.getoond.prijs!;
    w.getoond.prijs!.totaalCenten++;
    const r = await stuur(w);
    expect(r.status).toBe(409);
    expect((await r.json()).nieuwePrijs).toEqual({ vorm, totaalCenten });
  });
  it("bewaart de aanvraag één keer, ook na twee keer versturen", async () => {
    const w = werkbon("storing");
    const een = await stuur(w);
    expect(een.status).toBe(200);
    const { id } = await een.json();
    expect(id).toBe("rij-1");
    const twee = await stuur(w);
    expect(await twee.json()).toMatchObject({ success: true, id, duplicate: true });
    expect(tabellen.quote_requests).toHaveLength(1);
    expect(tabellen.quote_requests[0]).toMatchObject({
      job_type: "Storing",
      street: "Teststraat",
      house_number: "1",
      city: "Amsterdam",
      booking_service: null,
      price_total_cents: w.getoond.prijs!.totaalCenten,
      service_answers: { sparky: { versie: 1, spoed: true, werkbon: { dienst: "storing" } } },
    });
    expect(
      tabellen.notification_outbox.find((r) => r.kind === "internal_lead")?.payload,
    ).not.toHaveProperty("bookingFields");
    expect(tabellen.notification_outbox.map((r) => r.kind)).toContain("internal_lead");
    expect(tabellen.notification_outbox.map((r) => r.kind)).not.toContain("booking_forward");
  });
  it("geeft een oude aanvraag terug, ook als het moment intussen voorbij is", async () => {
    const datum = andereDagen("perilex", new Date(), isSchouw(werkbon("perilex")))[0];
    const w = werkbon("perilex", { soort: "datum", datum, blok: "10-12" });
    expect((await stuur(w)).status).toBe(200);
    vi.useFakeTimers({ now: Date.now() + 40 * 86_400_000, toFake: ["Date"] });
    try {
      expect((await stuur(w)).status).toBe(200);
      expect((await stuur(w, {}, "een-nieuwe-sleutel")).status).toBe(409);
      expect(tabellen.quote_requests).toHaveLength(1);
    } finally {
      vi.useRealTimers();
    }
  });
  it("weigert dezelfde sleutel met andere gegevens", async () => {
    await stuur(werkbon("storing"));
    expect((await stuur(werkbon("perilex"))).status).toBe(409);
    expect(tabellen.quote_requests).toHaveLength(1);
  });
  it.each([
    ["een ander bedrag", 409, "price_changed", (w: Werkbon) => void (w.getoond.prijs = null)],
    ["gevaar", 422, "gevaar", (w: Werkbon) => void (w.eigenWoorden = "er komt rook uit")],
    ["een onbekende extra", 400, "ongeldig", (w: Werkbon) => void w.extras.push("x")],
  ])("slaat niets op bij %s", async (_n, status, code, doe) => {
    const w = werkbon("storing");
    doe(w);
    const r = await stuur(w);
    expect(r.status).toBe(status);
    expect((await r.json()).code).toBe(code);
    expect(tabellen.quote_requests ?? []).toHaveLength(0);
    expect(mails).toBe(0);
  });
  it.each([true, false])(
    "herstelt de oorspronkelijke taak inclusief fotokoppeling (Booking %s)",
    async (booking) => {
      if (booking) metBooking();
      const attachment_id = "01234567-abcd-4123-a456-000000000001";
      tabellen.quote_request_attachments = [
        {
          attachment_id,
          category: "other",
          quote_request_id: null,
          size_bytes: 123,
          mime_type: "image/jpeg",
        },
      ];
      const foto = {
        attachmentDraftId: "01234567-abcd-4123-a456-000000000002",
        attachmentSelection: JSON.stringify([{ id: attachment_id, category: "other" }]),
      };
      const w = werkbon("storing");
      await stuur(w, foto);
      const taken = structuredClone(tabellen.notification_outbox);
      if (booking)
        expect(taken.find((t) => t.kind === "internal_lead")?.payload).toMatchObject({
          bookingFields: { idempotencyKey: SLEUTEL, photoCount: "1", name: "Test Klant" },
        });
      expect(taken.find((t) => t.kind === "internal_lead")?.payload).toMatchObject({
        imagePaths: [expect.stringContaining(attachment_id)],
      });
      tabellen.notification_outbox = [];
      if (!booking) metBooking();
      tabellen.quote_request_attachments[0].quote_request_id = null;
      expect((await stuur(w, { ...foto, name: "Andere naam" })).status).toBe(409);
      expect(tabellen.notification_outbox).toHaveLength(0);
      const origineel = DIENSTEN.storing.vragen[0];
      try {
        DIENSTEN.storing.vragen[0] = { ...origineel, code: "gewijzigd" };
        for (let i = 0; i < 2; i++) expect((await stuur(w, foto)).status).toBe(200);
      } finally {
        DIENSTEN.storing.vragen[0] = origineel;
      }
      expect(tabellen.notification_outbox).toEqual(taken);
      expect(tabellen.quote_request_attachments[0].quote_request_id).toBe("rij-1");
      expect(tabellen.quote_requests).toHaveLength(1);
    },
  );
  it("koppelt foto's en geeft ze door aan monteur en kantoor", async () => {
    const id = (n: number) => `01234567-abcd-4123-a456-${String(n).padStart(12, "0")}`;
    const rij = (n: number, mime: string) => ({
      attachment_id: id(n),
      category: "consumer_unit",
      quote_request_id: null,
      size_bytes: 123,
      mime_type: mime,
    });
    tabellen.quote_request_attachments = [rij(1, "image/jpeg"), rij(2, "application/pdf")];
    const foto = {
      attachmentDraftId: id(100),
      attachmentSelection: JSON.stringify([1, 2].map((n) => ({ id: id(n), category: "other" }))),
    };
    const w = werkbon("storing");
    expect((await stuur(w, foto)).status).toBe(200);
    const paden = [`perilex/${id(100)}/${id(1)}.jpg`, `perilex/${id(100)}/${id(2)}.pdf`];
    expect(tabellen.quote_requests[0].attachment_paths).toEqual(paden);
    // De monteur krijgt alleen de foto, kantoor ook de PDF.
    const lead = tabellen.notification_outbox.find((r) => r.kind === "internal_lead")!;
    expect(lead.payload).toEqual({ imagePaths: [paden[0]] });
    expect(opslag).toContain(`POST lead-attachments/${paden[0]}`);
    expect(tabellen.quote_request_attachments.map((r) => r.quote_request_id)).toEqual([
      "rij-1",
      "rij-1",
    ]);
    // Nog een keer versturen geeft dezelfde aanvraag, met dezelfde foto's.
    expect(await (await stuur(w, foto)).json()).toMatchObject({ id: "rij-1", duplicate: true });
  });
  it("doet niets als de schakelaar uit staat", async () => {
    vi.stubEnv("SPARKY_PAGINAS", "");
    const r = await stuur(werkbon("storing"));
    expect(r.status).toBe(403);
    expect(tabellen.quote_requests ?? []).toHaveLength(0);
  });
});

describe("piekcontrole zonder formuliertestlink", () => {
  const bewaard = { success: true, stored: true };
  const contact = { email: "klant@example.com" };
  beforeEach(() => {
    metBooking();
    piek = true;
  });
  afterEach(() => {
    expect(tabellen.notification_outbox ?? []).toEqual([]);
    expect(opslag).toEqual([]);
    expect(mails).toBe(0);
  });

  it("bewaart de werkbon en gekozen privéfoto bij één dossier, ook na de piek", async () => {
    const w = werkbon("storing");
    const id = "01234567-abcd-4123-a456-000000000001";
    const draft = "01234567-abcd-4123-a456-000000000002";
    tabellen.quote_request_attachments = [
      {
        attachment_id: id,
        category: "consumer_unit",
        quote_request_id: null,
        size_bytes: 123,
        mime_type: "image/jpeg",
      },
    ];
    const foto = {
      ...contact,
      attachmentDraftId: draft,
      attachmentSelection: JSON.stringify([{ id, category: "other" }]),
    };
    for (piek of [true, true, false]) {
      expect(await (await stuur(w, foto)).json()).toEqual(bewaard);
    }
    expect(tabellen.quote_requests).toHaveLength(1);
    expect(tabellen.quote_requests[0]).toMatchObject({
      service_answers: {
        sparky: alsAanvraag(lees(w), { ...klant, email: contact.email }, 1).opslag,
        sparky_review: expect.any(String),
      },
      attachment_paths: [`perilex/${draft}/${id}.jpg`],
      notification_status: "spam_review",
    });
    expect(tabellen.quote_request_attachments[0]).toMatchObject({
      quote_request_id: "rij-1",
      category: "other",
    });
    expect(tabellen.leads).toHaveLength(1);
    expect(tabellen.leads[0]).toMatchObject({
      status: "spam_review",
      external_ref: "quote:rij-1",
      image_urls: [],
      address: "Teststraat 1",
    });
    expect((await stuur(w, contact)).status).toBe(409);
  });

  it("herstelt beide unieke-sleutelconflicten bij gelijktijdige verzending", async () => {
    const w = werkbon("storing");
    const reacties = await Promise.all([stuur(w, contact), stuur(w, contact)]);
    expect(botsingen).toBe(1);
    for (const r of reacties) expect(await r.json()).toEqual(bewaard);
    expect(tabellen.quote_requests).toHaveLength(1);
    expect(tabellen.leads).toHaveLength(1);
    expect((await stuur(werkbon("perilex"), contact)).status).toBe(409);
  });

  it.each(["quote_requests", "leads"])("bevestigt geen schrijffout in %s", async (tabel) => {
    const w = werkbon("storing");
    foutTabel = tabel;
    expect((await stuur(w, contact)).status).toBe(503);
    expect(tabellen.leads ?? []).toHaveLength(0);
    foutTabel = "";
    if (tabel === "leads") piek = false;
    expect(await (await stuur(w, contact)).json()).toEqual(bewaard);
    expect(tabellen.quote_requests).toHaveLength(1);
    expect(tabellen.leads).toHaveLength(1);
  });

  it("laat vastgehouden aanvragen niet meetellen voor de volgende piek", async () => {
    // Meer dan de grens per afzender (3) en de grens voor de hele site (12).
    for (let i = 0; i < 13; i++) await stuur(werkbon("storing"), contact, `herhaalsleutel-${i}`);
    expect(tabellen.quote_requests).toHaveLength(13);
    piek = false;
    // Zonder mail, zodat deze gewone aanvraag buiten de controles hieronder blijft.
    foutTabel = "quote_requests";
    expect((await stuur(werkbon("storing"), contact, "herhaalsleutel-nieuw")).status).toBe(500);
  });

  it("houdt een gewoon formulier als los tekstdossier zonder stored", async () => {
    expect(await (await stuur(null, contact)).json()).toEqual({ success: true });
    expect(tabellen.quote_requests).toEqual([]);
    expect(tabellen.leads).toHaveLength(1);
    expect(tabellen.leads[0].status).toBe("spam_review");
    expect(tabellen.leads[0]).not.toHaveProperty("external_ref");
  });
});

it.each([
  ["", "", "Lamp", false],
  ["true", "", "Spoed", false],
  ["true", "true", "Spoed", true],
  ["true", "", "Lamp", true],
] as const)(
  "bevriest één kanaal bij herhaling (%s, %s, %s)",
  async (aan, spoed, message, booking) => {
    metBooking();
    vi.stubEnv("BOOKING_FORMS_FORWARD_ENABLED", aan);
    vi.stubEnv("BOOKING_FORMS_FORWARD_URGENT_ENABLED", spoed);
    const fields = { jobType: "Anders", message, email: "test@example.com" };
    expect((await stuur(null, { ...fields, houseNumber: "12B" })).status).toBe(200);
    vi.stubEnv("BOOKING_FORMS_FORWARD_ENABLED", aan ? "" : "true");
    expect(await (await stuur(null, fields)).json()).toMatchObject({ duplicate: true });
    expect(pdok).toBe(booking ? 1 : 0);
    expect(tabellen.notification_outbox.map((r) => r.kind).sort()).toEqual([
      "customer_email",
      "internal_lead",
      "owner_email",
    ]);
    const task = tabellen.notification_outbox.find((r) => r.kind === "internal_lead")!;
    if (booking)
      expect(task.payload).toMatchObject({
        bookingFields: {
          urgent: String(message === "Spoed"),
          sparkyService: "overig",
        },
      });
    else expect(task.payload).not.toHaveProperty("bookingFields");
  },
);
