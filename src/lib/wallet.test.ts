import { afterEach, expect, it, vi } from "vitest";
import { wallet } from "./wallet.server";
const { checkout, account } = vi.hoisted(() => ({ checkout: vi.fn(), account: vi.fn() }));
vi.mock("./topup.server", () => ({ checkout, paymentsEnv: () => "live" }));
vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: {
    from: () => ({
      select() {
        return this;
      },
      ilike() {
        return this;
      },
      eq() {
        return this;
      },
      maybeSingle: account,
    }),
  },
}));
afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});
it("opwaarderen vereist de eigen actieve koppeling en de aparte schakelaar", async () => {
  const purchase = { euros: 100 as const, key: "key" };
  const user = { name: "Test", email: "a@example.test", telegram_user_id: null, id: "123" };
  account.mockResolvedValue({ data: user });
  vi.stubEnv("BOOKING_TOPUP_ENABLED", "false");
  expect(await wallet(user.email, purchase)).toEqual({ ok: false });
  vi.stubEnv("BOOKING_TOPUP_ENABLED", "true");
  expect(await wallet("b@example.test", purchase)).toEqual({ ok: false });
  expect(checkout).not.toHaveBeenCalled();
  checkout.mockResolvedValue("https://checkout.stripe.com/example");
  expect(await wallet(user.email, purchase)).toMatchObject({ ok: true });
  expect(checkout).toHaveBeenCalledWith(user, 100, null, "key");
});
