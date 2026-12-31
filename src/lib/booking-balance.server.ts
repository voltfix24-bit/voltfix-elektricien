import { createHmac, timingSafeEqual } from "node:crypto";

import { z } from "zod";

/**
 * Monteurssaldo voor VoltFix Booking: leadkosten afschrijven, terugboeken en het saldo lezen.
 *
 * - Alleen server-naar-server, ondertekend met een eigen geheim en een tijdstempel.
 * - Standaard UIT: zonder schakelaar en geldig geheim bestaat deze ingang niet (503).
 * - Alles wat het saldo raakt gebeurt in de database (booking_charge, booking_reverse). Een sleutel van
 *   Booking schrijft hoogstens één keer af. Hier staat alleen de controle van de aanroep.
 * - Nooit een e-mailadres of saldo loggen.
 */

const MAX_BODY = 32_000;
const MAX_AGE_MS = 5 * 60_000;

type Env = Record<string, string | undefined>;

/** Alles moet kloppen, anders staat de koppeling uit. */
export function bookingBalanceSecret(env: Env): string | null {
  if (env["BOOKING_BALANCE_ENABLED"] !== "true" || env["VOLTFIX_TEST_MODE"] === "true") return null;
  const secret = env["BOOKING_BALANCE_SECRET"] ?? "";
  return secret.length >= 32 ? secret : null;
}

export function signBookingBalance(secret: string, timestamp: string, body: string): string {
  return createHmac("sha256", secret).update(`balance.${timestamp}.${body}`, "utf8").digest("hex");
}

function signed(secret: string, headers: Headers, body: string, now: number): boolean {
  const timestamp = headers.get("x-vf-balance-timestamp") ?? "";
  const signature = headers.get("x-vf-balance-signature") ?? "";
  if (!/^\d{13}$/.test(timestamp) || !/^[0-9a-f]{64}$/.test(signature)) return false;
  if (Math.abs(now - Number(timestamp)) > MAX_AGE_MS) return false;
  return timingSafeEqual(
    Buffer.from(signature, "hex"),
    Buffer.from(signBookingBalance(secret, timestamp, body), "hex"),
  );
}

const email = z.string().trim().min(3).max(200);
const reference = z.string().regex(/^[A-Za-z0-9-]{1,60}$/);
const callSchema = z.discriminatedUnion("action", [
  z
    .object({
      action: z.literal("office"),
      email: z.string().email().max(200),
      technician: z.string().uuid(),
      actor: z.string().uuid(),
      actorLabel: z.string().email().max(254).optional(),
      change: z
        .object({
          key: z.string().uuid(),
          account: z.string().uuid(),
          before: z.number().int().min(-2147483648).max(2147483647),
          amount: z
            .number()
            .int()
            .min(-999999999)
            .max(999999999)
            .refine((n) => n !== 0),
          kind: z.enum(["credit", "correction"]),
          reason: z.string().trim().min(1).max(200),
        })
        .strict()
        .optional(),
    })
    .strict(),
  z.object({
    action: z.literal("charge"),
    key: z.string().uuid(),
    email,
    amountCents: z.number().int().min(1).max(100_000),
    reference,
  }),
  z.object({
    action: z.literal("wallet"),
    email: z.string().email().max(200),
    purchase: z
      .object({ euros: z.union([z.literal(100), z.literal(200)]), key: z.string().uuid() })
      .optional(),
  }),
  z.object({ action: z.literal("reverse"), key: z.string().uuid(), reference }),
  z.object({ action: z.literal("balances"), emails: z.array(email).max(200) }),
]);

type Rpc = (
  fn: string,
  args: Record<string, unknown>,
) => PromiseLike<{ data: unknown; error: { code?: string } | null }>;

const reply = (status: number, body: Record<string, unknown>) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

/**
 * 200 is een uitkomst van de database (`ok` waar of onwaar). Elke andere status betekent voor Booking dat
 * de uitkomst onbekend is; Booking sluit dan de sleutel.
 */
export async function handleBookingBalance(
  request: Request,
  rpc: Rpc,
  env: Env = process.env,
  now = Date.now(),
): Promise<Response> {
  const secret = bookingBalanceSecret(env);
  if (!secret) return reply(503, { ok: false, error: "disabled" });
  const body = await request.text();
  if (body.length > MAX_BODY) return reply(400, { ok: false, error: "invalid" });
  if (!signed(secret, request.headers, body, now))
    return reply(401, { ok: false, error: "unauthorized" });

  let json: unknown;
  try {
    json = JSON.parse(body);
  } catch {
    return reply(400, { ok: false, error: "invalid" });
  }
  const parsed = callSchema.safeParse(json);
  if (!parsed.success) return reply(400, { ok: false, error: "invalid" });
  const call = parsed.data;

  if (call.action === "office") {
    if (env["BOOKING_OFFICE_BALANCE_ENABLED"] !== "true")
      return reply(503, { ok: false, error: "disabled" });
    const change = call.change;
    if (
      change &&
      ((change.kind === "credit" && change.amount < 0) ||
        change.before + change.amount < 0 ||
        change.before + change.amount > 2147483647)
    )
      return reply(400, { ok: false, error: "invalid" });
    try {
      const { data, error } = await rpc("booking_office_balance", { _request: call });
      if (!error && data) return reply(200, data as Record<string, unknown>);
      console.error("Office balance failed", error?.code ?? "empty");
    } catch {
      console.error("Office balance failed", "no answer");
    }
    return reply(500, { ok: false, error: "failed" });
  }
  if (call.action === "wallet") {
    try {
      const { data, error } = await rpc("booking_balances", { _emails: [call.email] });
      if (error || !Array.isArray(data) || data.length !== 1 || data[0]?.status !== "ok")
        return reply(200, { ok: false });
      const { wallet } = await import("./wallet.server");
      return reply(200, await wallet(call.email, call.purchase));
    } catch {
      return reply(500, { ok: false });
    }
  }

  const [fn, args] =
    call.action === "charge"
      ? ([
          "booking_charge",
          {
            _key: call.key,
            _email: call.email,
            _amount_cents: call.amountCents,
            _reference: call.reference,
          },
        ] as const)
      : call.action === "reverse"
        ? (["booking_reverse", { _key: call.key, _reference: call.reference }] as const)
        : (["booking_balances", { _emails: call.emails }] as const);
  try {
    const { data, error } = await rpc(fn, args);
    if (!error && data)
      return reply(
        200,
        call.action === "balances"
          ? { ok: true, balances: data }
          : (data as Record<string, unknown>),
      );
    // Alleen de foutcode: de melding zelf kan gegevens bevatten.
    console.error("Booking balance failed", call.action, error?.code ?? "empty");
  } catch {
    console.error("Booking balance failed", call.action, "no answer");
  }
  return reply(500, { ok: false, error: "failed" });
}
