import { createHash, createHmac } from "node:crypto";
import { readFileSync } from "node:fs";
import { afterEach, beforeEach, it, expect, vi } from "vitest";
import { handlePhoto } from "./booking-photo.server";

const secret = "x".repeat(36);
const id = "887e01b5-9265-4efa-b4b2-cba8f56dab23";
const path = "perilex/" + id + "/fake.jpg";
const { query, download } = vi.hoisted(() => ({ query: vi.fn(), download: vi.fn() }));
vi.mock("@supabase/supabase-js", () => ({
  createClient: () => ({
    from: () => ({
      select() {
        return this;
      },
      eq() {
        return this;
      },
      is() {
        return this;
      },
      order(key: string) {
        return key === "id" ? query() : this;
      },
      maybeSingle: query,
    }),
    storage: { from: () => ({ download }) },
  }),
}));
function request(index: number, quote: string | null = id, key = "test-key", time = Date.now()) {
  const raw = JSON.stringify({
    reference: "VFW-ABCDEF01",
    quote,
    key: createHash("sha256").update(key).digest("hex"),
    index,
  });
  const sig = createHmac("sha256", secret)
    .update("photo-v1." + time + "." + raw)
    .digest("hex");
  return new Request("https://example.test", {
    method: "POST",
    headers: { "x-vf-time": String(time), "x-vf-signature": sig, "x-vf-photo": raw },
  });
}
function receipt(paths = [path], linked: string[] = []) {
  query
    .mockResolvedValueOnce({ data: { quote_request_id: id } })
    .mockResolvedValueOnce({ data: { attachment_paths: paths, idempotency_key: "test-key" } })
    .mockResolvedValueOnce({ data: linked.map((storage_path) => ({ storage_path })) });
}
beforeEach(() => {
  vi.stubEnv("WEB_INTAKE_SECRET", secret);
  vi.stubEnv("BOOKING_PHOTOS_ENABLED", "true");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetAllMocks();
});
it.each([null, id])("controleert de ontvangst en verwijdert metadata voor %s", async (quote) => {
  receipt(quote ? [path] : [], [path]);
  const bytes = readFileSync(__dirname + "/booking/__fixtures__/exif-gps.jpg");
  download.mockResolvedValue({ data: new Blob([new Uint8Array(bytes)]) });
  const res = await handlePhoto(request(0, quote));
  expect(res.status).toBe(200);
  expect(res.headers.get("cache-control")).toContain("no-store");
  expect((await res.arrayBuffer()).byteLength).toBeLessThan(bytes.length);
  expect(download).toHaveBeenCalledWith(path);
});
it("geeft alleen een aantal en laat een ontbrekende bijlage apart opnieuw proberen", async () => {
  receipt([path], [path]);
  expect(await (await handlePhoto(request(-1))).json()).toEqual({ count: 1 });
  expect(download).not.toHaveBeenCalled();
  receipt();
  download.mockResolvedValueOnce({ data: { size: 11000000 } });
  expect((await handlePhoto(request(0))).status).toBe(413);
  receipt();
  download.mockResolvedValueOnce({ error: true });
  expect((await handlePhoto(request(0))).status).toBe(404);
  receipt();
  download.mockResolvedValueOnce({ data: new Blob(["HEIC"]) });
  expect((await handlePhoto(request(0))).status).toBe(415);
});
it("weigert een verkeerd dossier, pad of nummer", async () => {
  receipt();
  expect((await handlePhoto(request(0, id, "ander"))).status).toBe(404);
  query.mockReset(); // Bij een verkeerde sleutel wordt de bijlagentabel niet gelezen.
  receipt(["https://example.test/photo"]);
  expect((await handlePhoto(request(0))).status).toBe(404);
  receipt();
  expect((await handlePhoto(request(1))).status).toBe(404);
  query.mockResolvedValueOnce({ data: { quote_request_id: "ander" } });
  expect((await handlePhoto(request(0))).status).toBe(404);
  expect(download).not.toHaveBeenCalled();
});
it("blijft gesloten zonder geldige ondertekening of schakelaar", async () => {
  const changed = request(0);
  changed.headers.set("x-vf-photo", "{}");
  expect((await handlePhoto(changed)).status).toBe(401);
  expect((await handlePhoto(request(0, id, "test-key", Date.now() - 62000))).status).toBe(401);
  vi.stubEnv("BOOKING_PHOTOS_ENABLED", "false");
  expect((await handlePhoto(request(0))).status).toBe(503);
  expect(query).not.toHaveBeenCalled();
});
