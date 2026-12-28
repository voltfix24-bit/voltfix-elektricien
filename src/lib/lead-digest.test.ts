import { beforeEach, describe, expect, it, vi } from "vitest";

const token = "a".repeat(64);
const { rpc, from, sendMessage } = vi.hoisted(() => ({
  rpc: vi.fn(),
  from: vi.fn(),
  sendMessage: vi.fn(),
}));

vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { rpc, from } }));
vi.mock("./telegram.server", () => ({ adminChatId: () => "beheer", sendMessage }));

import { handleLeadDigest } from "./lead-digest.server";

const call = (value: string) =>
  handleLeadDigest(
    new Request("https://voorbeeld.test", {
      method: "POST",
      headers: { "x-reminder-token": value },
    }),
  );

beforeEach(() => {
  vi.clearAllMocks();
  rpc.mockResolvedValue({ error: null });
  from.mockReturnValue({
    select: () => ({ eq: () => ({ single: async () => ({ data: { token }, error: null }) }) }),
  });
});

describe("dagelijkse opruimtaak", () => {
  it("ruimt meetgegevens op en verstuurt geen ochtendlijst", async () => {
    const response = await call(token);
    expect(response.status).toBe(200);
    expect(rpc).toHaveBeenCalledWith("stappen_opschonen");
    expect(from.mock.calls).toEqual([["lead_reminder_config"]]);
    expect(sendMessage).not.toHaveBeenCalled();
  });

  it("weigert een verkeerde sleutel", async () => {
    expect((await call("b".repeat(64))).status).toBe(401);
    expect(rpc).not.toHaveBeenCalled();
  });
});
