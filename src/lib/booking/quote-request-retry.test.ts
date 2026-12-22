import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Route } from "@/routes/api/public/quote-request";
import { emptyPerilexAnswers } from "./perilex-routing";
import { perilexService } from "./services/perilex";

/**
 * Opnieuw versturen nadat het antwoord op de eerste poging kwijtraakte, via de echte route.
 * De database is nagebootst: geen netwerk, geen opslag en geen berichten.
 */
const uuid = (n: number) => `01234567-abcd-4123-a456-${String(n).padStart(12, "0")}`;
const draft = uuid(100);
const photo = uuid(1);
const KEY = "herhaalsleutel0001";

const post = (
  Route.options as unknown as {
    server: { handlers: { POST: (ctx: { request: Request }) => Promise<Response> } };
  }
).server.handlers.POST;

let saved: Array<{ id: string; request_hash: string }>;
let writes: string[];

function send(category: string) {
  const booking = {
    answers: { ...emptyPerilexAnswers },
    postalCode: "1012JS",
    houseNumber: "1",
    street: "Dam",
    city: "Amsterdam",
    customerNote: "",
    callbackRequested: false,
    photoCount: 1,
  };
  const payload = perilexService.payload(booking, "nl");
  const form = new FormData();
  const fields = {
    name: "Test Klant",
    phone: "0612345678",
    email: "",
    postalCode: booking.postalCode,
    hp: "",
    locale: "nl",
    sourcePath: "/perilex-amsterdam",
    jobType: payload.jobType,
    bookingService: "perilex",
    message: payload.message,
    perilexBooking: JSON.stringify(booking),
    idempotencyKey: KEY,
    attachmentDraftId: draft,
    attachmentSelection: JSON.stringify([{ id: photo, category }]),
  };
  for (const [name, value] of Object.entries(fields)) form.set(name, value);
  return post({
    request: new Request("http://localhost:8080/api/public/quote-request", {
      method: "POST",
      body: form,
    }),
  });
}

beforeEach(() => {
  saved = [];
  writes = [];
  vi.stubEnv("VITE_SUPABASE_URL", "http://localhost:54321");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "test");
  vi.stubEnv("TURNSTILE_SECRET_KEY", "");
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(input instanceof Request ? input.url : String(input));
      if (url.host !== "localhost:54321") throw new Error(`Geen netwerk in deze test: ${url.host}`);
      const method = init?.method ?? "GET";
      if (method !== "GET" && method !== "HEAD") writes.push(`${method} ${url.pathname}`);
      if (url.pathname.endsWith("/quote_requests")) {
        if (method === "HEAD") return new Response(null, { headers: { "content-range": "*/0" } });
        const asked = url.searchParams.get("idempotency_key");
        return Response.json(asked === `eq.${KEY}` ? saved : []);
      }
      if (url.pathname.endsWith("/quote_request_attachments")) {
        return Response.json([
          {
            attachment_id: photo,
            category: "consumer_unit",
            quote_request_id: uuid(200),
            size_bytes: 123,
            mime_type: "image/jpeg",
          },
        ]);
      }
      return Response.json([]);
    }),
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("Perilex · opnieuw versturen na een verloren antwoord", () => {
  it("meldt een gewijzigde categorie als andere aanvraag, niet als bestandsfout", async () => {
    // De eerste poging is opgeslagen en heeft de foto gekoppeld; het antwoord kwam nooit aan.
    saved = [{ id: uuid(200), request_hash: "hash-van-de-eerste-poging" }];
    const response = await send("kitchen_plan");
    expect(response.status).toBe(409);
    expect(writes).toEqual([]);
  });

  it("blijft een foto van een andere aanvraag weigeren", async () => {
    const response = await send("consumer_unit");
    expect(response.status).toBe(400);
    expect(writes).toEqual([]);
  });
});
