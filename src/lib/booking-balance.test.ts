import { describe, expect, it, vi } from "vitest";

import {
  bookingBalanceSecret,
  handleBookingBalance,
  signBookingBalance,
} from "@/lib/booking-balance.server";
import { bookingSpentCents, countsAsTopup, TRANSACTION_LABEL } from "@/lib/contractor-ledger";

// Alles hier is verzonnen: testgeheim, testadres en een nagespeelde database.
const SECRET = "synthetic-test-secret-0123456789-abcdef";
const ENV = { BOOKING_BALANCE_ENABLED: "true", BOOKING_BALANCE_SECRET: SECRET };
const KEY = "00000000-0000-4000-8000-000000000001";
const NOW = Date.UTC(2026, 11, 23, 12);
const charge = {
  action: "charge",
  key: KEY,
  email: "monteur@example.test",
  amountCents: 2000,
  reference: "VFW-TEST1",
};

function call(payload: unknown, over: { secret?: string; at?: number; body?: string } = {}) {
  const body = JSON.stringify(payload);
  const timestamp = String(over.at ?? NOW);
  return new Request("https://site.example.test/api/public/booking/balance", {
    method: "POST",
    headers: {
      "x-vf-balance-timestamp": timestamp,
      "x-vf-balance-signature": signBookingBalance(over.secret ?? SECRET, timestamp, body),
    },
    body: over.body ?? body,
  });
}
const rpcOf = (data: unknown, error: { code?: string } | null = null) =>
  vi.fn(async () => ({ data, error }));

describe("saldokoppeling met Booking: schakelaar", () => {
  it.each([
    [{}, false],
    [{ BOOKING_BALANCE_SECRET: SECRET }, false],
    [{ BOOKING_BALANCE_ENABLED: "true" }, false],
    [{ BOOKING_BALANCE_ENABLED: "true", BOOKING_BALANCE_SECRET: "te-kort" }, false],
    [{ BOOKING_BALANCE_ENABLED: "1", BOOKING_BALANCE_SECRET: SECRET }, false],
    [{ ...ENV, VOLTFIX_TEST_MODE: "true" }, false],
    [ENV, true],
  ])("%j -> aan: %s", (env, on) => {
    expect(bookingBalanceSecret(env) !== null).toBe(on);
  });

  it("raakt uitgeschakeld de database nooit, ook niet met een goede handtekening", async () => {
    const rpc = rpcOf({ ok: true });
    const response = await handleBookingBalance(call(charge), rpc, {}, NOW);
    expect(response.status).toBe(503);
    expect(rpc).not.toHaveBeenCalled();
  });
});

describe("saldokoppeling met Booking: handtekening", () => {
  it("rekent precies zoals Booking", () => {
    // Dezelfde drie waarden staan in de test van Booking.
    expect(signBookingBalance("s".repeat(32), "1700000000000", '{"action":"balances"}')).toBe(
      "558a1103b7bd90ea9e500433668dc43ea619a7b320c26706109924f97b33d21a",
    );
  });

  it.each([
    ["ander geheim", call(charge, { secret: "x".repeat(40) })],
    ["te oud", call(charge, { at: NOW - 5 * 60_000 - 1 })],
    ["uit de toekomst", call(charge, { at: NOW + 5 * 60_000 + 1 })],
    ["gewijzigde inhoud", call(charge, { body: JSON.stringify({ ...charge, amountCents: 1 }) })],
    ["zonder kopregels", new Request("https://site.example.test/", { method: "POST", body: "{}" })],
  ])("weigert %s", async (_, request) => {
    const rpc = rpcOf({ ok: true });
    expect((await handleBookingBalance(request, rpc, ENV, NOW)).status).toBe(401);
    expect(rpc).not.toHaveBeenCalled();
  });
});

describe("saldokoppeling met Booking: aanroepen", () => {
  it("geeft de drie aanroepen door aan de database", async () => {
    const rpc = rpcOf({ ok: true, balance_cents: 3000 });
    const response = await handleBookingBalance(call(charge), rpc, ENV, NOW);
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toEqual({ ok: true, balance_cents: 3000 });
    expect(rpc).toHaveBeenCalledWith("booking_charge", {
      _key: KEY,
      _email: "monteur@example.test",
      _amount_cents: 2000,
      _reference: "VFW-TEST1",
    });

    await handleBookingBalance(
      call({ action: "reverse", key: KEY, reference: "VFW-TEST1" }),
      rpc,
      ENV,
      NOW,
    );
    expect(rpc).toHaveBeenLastCalledWith("booking_reverse", { _key: KEY, _reference: "VFW-TEST1" });

    const list = rpcOf([{ email: "monteur@example.test", status: "ok", balance_cents: 3000 }]);
    const balances = await handleBookingBalance(
      call({ action: "balances", emails: ["monteur@example.test"] }),
      list,
      ENV,
      NOW,
    );
    expect(await balances.json()).toEqual({
      ok: true,
      balances: [{ email: "monteur@example.test", status: "ok", balance_cents: 3000 }],
    });
  });

  it.each([
    { ...charge, amountCents: 0 },
    { ...charge, amountCents: -2000 },
    { ...charge, amountCents: 20.5 },
    { ...charge, amountCents: 100_001 },
    { ...charge, key: "geen-sleutel" },
    { ...charge, reference: "<b>tekst</b>" },
    { action: "topup", key: KEY },
  ])("weigert ongeldige inhoud: %j", async (payload) => {
    const rpc = rpcOf({ ok: true });
    expect((await handleBookingBalance(call(payload), rpc, ENV, NOW)).status).toBe(400);
    expect(rpc).not.toHaveBeenCalled();
  });

  it("meldt een databasefout zonder gegevens in het logboek", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const rpc = rpcOf(null, { code: "PGRST202" });
    expect((await handleBookingBalance(call(charge), rpc, ENV, NOW)).status).toBe(500);
    expect(JSON.stringify(log.mock.calls)).not.toContain("example.test");
    log.mockRestore();
  });
});

describe("transacties van Booking in de backoffice", () => {
  const tx = (kind: string, amount_cents: number) => ({ kind, amount_cents });

  it("telt een terugboeking niet als opwaardering en laat de rest gelijk", () => {
    expect(countsAsTopup(tx("booking_refund", 2000))).toBe(false);
    expect(countsAsTopup(tx("booking_claim", -2000))).toBe(false);
    for (const kind of ["topup", "correction", "review_bonus"])
      expect(countsAsTopup(tx(kind, 2000))).toBe(true);
    expect(countsAsTopup(tx("lead_claim", -2000))).toBe(false);
  });

  it("telt de besteding netto en heeft voor beide soorten een naam", () => {
    const rows = [
      tx("booking_claim", -2000),
      tx("booking_refund", 2000),
      tx("booking_claim", -1500),
    ];
    expect(rows.reduce((sum, row) => sum + bookingSpentCents(row), 0)).toBe(1500);
    expect(bookingSpentCents(tx("lead_claim", -2000))).toBe(0);
    expect(TRANSACTION_LABEL).toMatchObject({
      booking_claim: "Klus via Booking",
      booking_refund: "Terugboeking klus via Booking",
    });
  });
});

it("opwaarderen vereist een uniek actief account en een ondersteund bedrag", async () => {
  const rpc = rpcOf([{ status: "ambiguous" }]);
  const input = { action: "wallet", email: charge.email, purchase: { key: KEY, euros: 100 } };
  expect(
    (
      await handleBookingBalance(
        call({ ...input, purchase: { key: KEY, euros: 1 } }),
        rpc,
        ENV,
        NOW,
      )
    ).status,
  ).toBe(400);
  expect(rpc).not.toHaveBeenCalled();
  expect(await (await handleBookingBalance(call(input), rpc, ENV, NOW)).json()).toEqual({
    ok: false,
  });
  expect(rpc).toHaveBeenCalledWith("booking_balances", { _emails: [charge.email] });
});

describe("kantoorwijzigingen", () => {
  const change = {
    account: KEY,
    key: KEY,
    kind: "correction",
    amount: -500,
    before: 500,
    reason: "Voorbeeld",
  };
  const action = {
    action: "office",
    technician: KEY,
    actor: KEY,
    actorLabel: "kantoor@example.test",
    email: "voorbeeld@example.test",
    change,
  };
  const env = { ...ENV, BOOKING_OFFICE_BALANCE_ENABLED: "true" };
  it("vereist de afzonderlijke schakelaar en een ondertekende opdracht", async () => {
    const rpc = rpcOf({ ok: true });
    expect((await handleBookingBalance(call(action), rpc, ENV, NOW)).status).toBe(503);
    expect(
      (await handleBookingBalance(call(action, { secret: "wrong" }), rpc, env, NOW)).status,
    ).toBe(401);
    expect(rpc).not.toHaveBeenCalled();
  });
  it.each([
    { amount: -501 },
    { amount: 0 },
    { amount: 2.5 },
    { kind: "credit" },
    { reason: " " },
    { account: "" },
  ])("weigert %j", async (wrong) => {
    const rpc = rpcOf({ ok: true });
    expect(
      (
        await handleBookingBalance(
          call({ ...action, change: { ...change, ...wrong } }),
          rpc,
          env,
          NOW,
        )
      ).status,
    ).toBe(400);
    expect(rpc).not.toHaveBeenCalled();
  });
  it("geeft het ondertekende verzoek precies eenmaal door", async () => {
    const rpc = rpcOf({ ok: true });
    const result = await handleBookingBalance(call(action), rpc, env, NOW);
    expect(result.status).toBe(200);
    expect(rpc).toHaveBeenCalledTimes(1);
    expect(rpc).toHaveBeenCalledWith("booking_office_balance", { _request: action });
  });
});
