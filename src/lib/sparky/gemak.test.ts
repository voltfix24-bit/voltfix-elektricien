import { afterEach, expect, it, vi } from "vitest";
import { maakAdresZoeker, veldFout, type Veld } from "./adres";
import { leegContact, type Foto, type Werkbon } from "./contract";
import { maakEchteDienst } from "./echte-dienst";
import { uploadAttachment } from "@/lib/booking/attachment-upload";

vi.mock("@/lib/booking/attachment-upload", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/booking/attachment-upload")>()),
  prepareAttachmentFile: async (file: File) => file,
  uploadAttachment: vi.fn(),
}));
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it.each<[Veld, string, string | null]>([
  ["naam", " a ", "te_kort"],
  ["naam", "x".repeat(81), "te_lang"],
  ["telefoon", "06.1234.5678", null],
  ["telefoon", "06 1234", "te_kort"],
  ["telefoon", "1".repeat(21), "te_lang"],
  ["email", "a..b@test.nl", "vorm"],
  ["email", "x".repeat(115) + "@test.nl", "te_lang"],
  ["email", " ", null],
  ["postcode", " 1012 js ", null],
  ["postcode", "0000AA", "vorm"],
  ["huisnummer", "A2", "vorm"],
  ["huisnummer", "2".repeat(19), "te_lang"],
  ["straat", "a".repeat(121), "te_lang"],
  ["plaats", "a".repeat(81), "te_lang"],
])("controleert %s na opschoning (%s)", (veld, waarde, fout) =>
  expect(veldFout(veld, waarde)).toBe(fout),
);

it("wacht op typen, annuleert en negeert late antwoorden en onthoudt het adres", async () => {
  vi.useFakeTimers();
  let lever!: (waarde: { straat: string; plaats: string }) => void;
  const oud = new Promise<{ straat: string; plaats: string }>((resolve) => {
    lever = resolve;
  });
  const adres = { straat: "Teststraat", plaats: "Teststad" };
  const zoekAdres = vi.fn().mockReturnValueOnce(oud).mockResolvedValue(adres);
  const toon = vi.fn();
  const z = maakAdresZoeker(zoekAdres);
  z.zoek("1012JS", "1", toon);
  z.zoek("1012JS", "12", toon);
  await vi.advanceTimersByTimeAsync(350);
  expect(zoekAdres).toHaveBeenCalledTimes(1);
  z.zoek("1012JS", "123", toon);
  expect(zoekAdres.mock.calls[0][2].aborted).toBe(true);
  await vi.advanceTimersByTimeAsync(350);
  lever({ ...adres, straat: "Oud" });
  await vi.advanceTimersByTimeAsync(0);
  expect(toon.mock.calls).toEqual([[adres]]);
  z.zoek("1012 js", " 123 ", toon);
  expect(toon).toHaveBeenCalledTimes(2);
  z.zoek("1012JS", "4", toon);
  z.stop();
  await vi.advanceTimersByTimeAsync(500);
  expect(zoekAdres).toHaveBeenCalledTimes(2);
});

it("wijst de mislukte foto aan, hergebruikt de eerste en geeft de nieuwe prijs door", async () => {
  const nieuwePrijs = { vorm: "vast", totaalCenten: 1234 };
  vi.stubGlobal("location", { pathname: "/" });
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValueOnce(Response.json([]))
      .mockResolvedValueOnce(Response.json({ code: "price_changed", nieuwePrijs }, { status: 409 }))
      .mockResolvedValueOnce(
        Response.json(
          { code: "price_changed", nieuwePrijs: { ...nieuwePrijs, vorm: "?" } },
          { status: 409 },
        ),
      ),
  );
  const dienst = maakEchteDienst({ controle: async () => "test" });
  const fotoVoortgang = vi.fn();
  const fotos: Foto[] = ["a", "b"].map((id) => ({
    id,
    pdf: false,
    naam: id,
    categorie: "other",
    url: "",
    bestand: new File(["x"], id, { type: "image/jpeg" }),
  }));
  const invoer = {
    werkbon: { taal: "nl" } as Werkbon,
    contact: leegContact,
    fotos,
    idempotencyKey: "testpoging",
    fotoVoortgang,
  };
  vi.mocked(uploadAttachment)
    .mockResolvedValueOnce({ ok: true, attachmentId: "a" })
    .mockResolvedValueOnce({ ok: false, code: "network_error" })
    .mockResolvedValueOnce({ ok: true, attachmentId: "b" });
  expect(await dienst.verstuur(invoer)).toEqual({ ok: false, code: "fotos", fotoId: "b" });
  expect(await dienst.verstuur(invoer)).toEqual({ ok: false, code: "price_changed", nieuwePrijs });
  expect(fotoVoortgang.mock.calls).toEqual([
    [1, 2],
    [1, 2],
    [2, 2],
  ]);
  expect(await dienst.verstuur(invoer)).toEqual({ ok: false, code: "price_changed" });
  expect(uploadAttachment).toHaveBeenCalledTimes(3);
});
