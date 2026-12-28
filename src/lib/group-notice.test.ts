import { createHmac } from "node:crypto";
import { it, expect, vi, beforeEach, afterEach } from "vitest";
import { handleGroupNotice } from "./group-notice.server";
import { dispatchLead, releasePriorityLeads } from "./lead-priority.server";
import { leadKeyboard } from "./telegram.server";
const insert = vi.hoisted(() => vi.fn());
vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: { from: () => ({ insert }) },
}));
const secret = "x".repeat(32);
const send = vi.fn();
const notice = {
  action: "post",
  reference: "VFW-1",
  work: "groepenkast",
  city: "Teststad",
  postcode: "1068",
  start: "2027-03-28T01:30:00+00:00",
  deadline: "2027-03-28T13:30:00Z",
  english: true,
  cents: 2000,
};
function call(data: object = notice, prefix = "group", t = String(Date.now())) {
  const body = JSON.stringify(data);
  const sig = createHmac("sha256", secret)
    .update(prefix + "." + t + "." + body)
    .digest("hex");
  return handleGroupNotice(
    new Request("https://example.test", {
      method: "POST",
      headers: { "x-vf-group-timestamp": t, "x-vf-group-signature": sig },
      body,
    }),
  );
}
beforeEach(() => {
  vi.stubEnv("BOOKING_GROUP_NOTICE_ENABLED", "true");
  vi.stubEnv("BOOKING_BALANCE_SECRET", secret);
  vi.stubEnv("TELEGRAM_CHAT_ID", "-1");
  vi.stubEnv("TELEGRAM_TEST_CHAT_ID", "-2");
  vi.stubEnv("TELEGRAM_BOT_TOKEN", "dummy");
  vi.stubEnv("VOLTFIX_TEST_MODE", "true");
  vi.stubGlobal(
    "fetch",
    send.mockImplementation(async () => Response.json({ ok: true, result: { message_id: 12 } })),
  );
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});
it("weigert balance, oude handtekeningen, extra gegevens en uitgeschakelde ingang", async () => {
  expect((await call(notice, "balance")).status).toBe(401);
  expect((await call(notice, "group", String(Date.now() - 301000))).status).toBe(401);
  expect((await call({ ...notice, name: "Voorbeeld" })).status).toBe(400);
  vi.stubEnv("BOOKING_GROUP_NOTICE_ENABLED", "TRUE");
  expect((await call()).status).toBe(503);
  expect(send).not.toHaveBeenCalled();
});
it("plaatst alleen een app-link in de testgroep en rekent met zomertijd", async () => {
  expect(await (await call()).json()).toEqual({ ok: true, message_id: 12 });
  const post = JSON.parse(send.mock.calls[0]![1].body);
  expect(post.chat_id).toBe("-2");
  expect(post.text).toContain("03:30");
  expect(post.text).toContain("Uiterlijk 15:30");
  expect(post.reply_markup.inline_keyboard).toEqual([
    [{ text: "Bekijk in de Booking-app", url: "https://booking.voltfix.nl/pilot#open-klussen" }],
  ]);
});
it("onderscheidt geweigerd, onzeker en al bijgewerkt", async () => {
  const reject = () =>
    Response.json(
      { ok: false, error_code: 400, description: "Bad Request: message is not modified" },
      { status: 400 },
    );
  send
    .mockResolvedValueOnce(reject())
    .mockRejectedValueOnce(Error("lost"))
    .mockResolvedValueOnce(reject());
  expect(await (await call()).json()).toEqual({ ok: false, refused: true });
  expect(await (await call()).json()).toEqual({ ok: false, refused: false });
  expect(
    await (
      await call({ ...notice, action: "update", message_id: 12, reason: "aangenomen" })
    ).json(),
  ).toEqual({ ok: true, message_id: 12 });
  expect(JSON.parse(send.mock.calls[2]![1].body).reply_markup.inline_keyboard).toEqual([]);
});
it("alleen exact false sluit claims en voorrang af en meldt bij kantoor", async () => {
  const lead = { id: "a", customer_name: "Voorbeeld", is_test: false } as Parameters<
    typeof dispatchLead
  >[0];
  vi.stubEnv("TELEGRAM_CLAIM_ENABLED", "False");
  expect(leadKeyboard("a", 1)).toHaveLength(1);
  vi.stubEnv("TELEGRAM_CLAIM_ENABLED", "false");
  expect(leadKeyboard("a", 1)).toEqual([]);
  vi.stubEnv("VOLTFIX_TEST_MODE", "false");
  vi.stubEnv("TELEGRAM_ADMIN_CHAT_ID", "-3");
  await dispatchLead(lead);
  await releasePriorityLeads();
  expect(send).toHaveBeenCalledTimes(1);
  expect(send.mock.calls[0]![1].body).not.toContain("Voorbeeld");
  expect(JSON.parse(send.mock.calls[0]![1].body).chat_id).toBe("-3");
  vi.stubEnv("TELEGRAM_ADMIN_CHAT_ID", "");
  await expect(dispatchLead(lead)).rejects.toThrow("Beheerchat ontbreekt");
  expect(insert).toHaveBeenCalledWith(expect.objectContaining({ status: "failed" }));
});
