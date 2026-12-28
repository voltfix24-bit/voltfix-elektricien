import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import * as tg from "./telegram.server";

const work = {
  groepenkast: "Groepenkast vervangen",
  storing: "Storing",
  perilex: "Perilex-aansluiting",
  overig: "Overige klus",
  laadpaal: "Laadpaal",
  keuken: "Keuken",
  renovatie: "Renovatie",
  stopcontact_verlichting: "Stopcontact en verlichting",
};
const headings = {
  aangenomen: "Al aangenomen",
  vervallen: "Vervallen",
  gewijzigd: "Gewijzigd, zie het nieuwe bericht",
};
const instant = z.string().datetime({ offset: true });
const fields = {
  reference: z.string().regex(/^[A-Za-z0-9-]{1,60}$/),
  work: z.enum([
    "groepenkast",
    "storing",
    "perilex",
    "overig",
    "laadpaal",
    "keuken",
    "renovatie",
    "stopcontact_verlichting",
  ]),
  city: z
    .string()
    .max(80)
    .regex(/^[\p{L}\p{M} .’'()-]+$/u)
    .nullable(),
  postcode: z
    .string()
    .regex(/^\d{4}$/)
    .nullable(),
  start: instant,
  deadline: instant.nullable(),
  english: z.boolean(),
  cents: z.number().int().nonnegative(),
};
const schema = z.discriminatedUnion("action", [
  z.object({ ...fields, action: z.literal("post") }).strict(),
  z
    .object({
      ...fields,
      action: z.literal("update"),
      reason: z.enum(["aangenomen", "vervallen", "gewijzigd"]),
      message_id: z.number().int().positive(),
    })
    .strict(),
]);

function textOf(n: z.infer<typeof schema>) {
  const time = { timeZone: "Europe/Amsterdam", hour: "2-digit", minute: "2-digit" } as const;
  const date = new Intl.DateTimeFormat("nl-NL", {
    ...time,
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date(n.start));
  const title = n.action === "post" ? "Nieuwe klus" : headings[n.reason];
  return [
    "<b>" + title + ": " + (n.deadline ? "Spoed · " : "") + work[n.work] + "</b>",
    [n.city && tg.escapeHtml(n.city), n.postcode].filter(Boolean).join(" · "),
    date.charAt(0).toUpperCase() + date.slice(1),
    n.deadline &&
      "Uiterlijk " + new Intl.DateTimeFormat("nl-NL", time).format(new Date(n.deadline)),
    n.english && "Engelstalig",
    "Lead € " + (n.cents / 100).toFixed(2).replace(".", ","),
    n.action === "post" && "Aannemen kan alleen in de Booking-app.",
  ]
    .filter(Boolean)
    .join("\n");
}

const refuse = (status: number) => Response.json({ ok: false, refused: true }, { status });
export async function handleGroupNotice(request: Request) {
  const secret = process.env["BOOKING_BALANCE_SECRET"] ?? "";
  if (process.env["BOOKING_GROUP_NOTICE_ENABLED"] !== "true" || secret.length < 32)
    return refuse(503);
  const t = request.headers.get("x-vf-group-timestamp") ?? "";
  const sig = request.headers.get("x-vf-group-signature") ?? "";
  if (
    !/^\d{13}$/.test(t) ||
    Math.abs(Date.now() - Number(t)) > 300000 ||
    !/^[a-f0-9]{64}$/.test(sig)
  )
    return refuse(401);
  const body = await request.text();
  if (body.length > 4000) return refuse(400);
  const expected = createHmac("sha256", secret).update(`group.${t}.${body}`).digest();
  if (!timingSafeEqual(expected, Buffer.from(sig, "hex"))) return refuse(401);
  let n: z.infer<typeof schema>, chat_id: string;
  try {
    n = schema.parse(JSON.parse(body));
    chat_id = tg.groupChatId();
  } catch {
    return refuse(400);
  }
  const options = {
    chat_id,
    text: textOf(n),
    routing: { event: "booking_group", productionSafe: true },
  };
  try {
    if (n.action === "update") {
      await tg.editMessageText({
        ...options,
        message_id: n.message_id,
        reply_markup: { inline_keyboard: [] },
      });
      return Response.json({ ok: true, message_id: n.message_id });
    }
    const { message_id } = await tg.sendMessage({
      ...options,
      reply_markup: {
        inline_keyboard: [
          [
            {
              text: "Bekijk in de Booking-app",
              url: "https://booking.voltfix.nl/pilot#open-klussen",
            },
          ],
        ],
      },
    });
    if (Number.isSafeInteger(message_id) && message_id > 0)
      return Response.json({ ok: true, message_id });
  } catch (err) {
    if (err instanceof tg.TelegramRefusal) {
      if (n.action === "update" && err.unchanged)
        return Response.json({ ok: true, message_id: n.message_id });
      return refuse(200);
    }
  }
  return Response.json({ ok: false, refused: false }, { status: 502 });
}
