import { afterEach, expect, it, vi } from "vitest";
import { checkout, creditTopup } from "./topup.server";
import { TRANSACTION_LABEL } from "./contractor-ledger";

const { create, sendMessage, rpc } = vi.hoisted(() => ({
  create: vi.fn().mockResolvedValue({ url: "https://example.test/pay" }),
  sendMessage: vi.fn().mockResolvedValue(null),
  rpc: vi.fn().mockResolvedValue({
    data: { ok: true, balance_cents: 15000, telegram_user_id: 1 },
  }),
}));
vi.mock("@/lib/stripe.server", () => ({
  createStripeClient: () => ({
    prices: { list: async () => ({ data: [{ product: "test", currency: "eur" }] }) },
    checkout: { sessions: { create } },
  }),
}));
vi.mock("@/lib/telegram.server", () => ({ sendMessage, euro: (n: number) => "€" + n / 100 }));
vi.mock("@/lib/email-templates/send-email", () => ({ sendTemplateEmail: async () => null }));
vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: {
    rpc,
    from: () => ({
      select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null }) }) }),
    }),
  },
}));
afterEach(() => {
  vi.clearAllMocks();
  vi.unstubAllEnvs();
});
const account = { id: "test", name: "Test", email: null };

it.each([100, 200])("Booking keert terug zonder sessiegegevens bij €%i", async (euros) => {
  await checkout(account, euros, 1, "actie");
  expect(create).toHaveBeenCalledWith(
    expect.objectContaining({
      success_url: "https://booking.voltfix.nl/pilot?monteur=1&opwaardering=terug",
      cancel_url: "https://booking.voltfix.nl/pilot?monteur=1",
      metadata: expect.objectContaining({ amount_cents: String(euros * 100) }),
      automatic_tax: { enabled: true },
    }),
    { idempotencyKey: "booking-topup-test-actie" },
  );
});

it("Telegram blijft op de website", async () => {
  vi.stubEnv("PUBLIC_SITE_URL", "https://www.voltfix.nl");
  await checkout(account, 100, 1);
  expect(create.mock.calls[0][0]).toMatchObject({
    success_url: "https://www.voltfix.nl/topup-klaar?session_id={CHECKOUT_SESSION_ID}",
    cancel_url: "https://www.voltfix.nl/topup-klaar?canceled=1",
  });
});

it.each([10000, 10500, null])("Telegram gebruikt alleen het ontvangen totaal %s", async (total) => {
  await creditTopup({
    id: "test",
    amount_total: total,
    metadata: { kind: "contractor_topup", contractor_id: "test", amount_cents: "10000" },
  });
  const text = sendMessage.mock.calls[0][0].text;
  expect(text).not.toMatch(/btw|21%/i);
  expect(text).toContain("Opgewaardeerd: €100");
  if (total === null) expect(text).not.toContain("Betaald:");
  else expect(text).toContain("Betaald: €" + total / 100);
  expect(rpc.mock.calls[0][1]._amount_cents).toBe(10000);
});

it("herkent reviewbonussen in de historie", () => {
  expect(TRANSACTION_LABEL.review_bonus).toBe("Reviewbonus");
});
