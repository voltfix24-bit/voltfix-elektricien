import { z } from "zod";
import { classifyRequest } from "../bot-filter.server";
import { isInternalPath } from "../internal-traffic";
import { APPARATEN, FORMULIEREN, HERKOMSTEN, SOORTEN } from "./contract";
import { MAX_EVENTS, STAP_VOLGORDE } from "./stappen";

const MAX_BYTES = 1024;
export const gebeurtenis = z
  .object({
    id: z.string().uuid(),
    poging: z.string().uuid(),
    volgnummer: z.number().int().min(1).max(MAX_EVENTS),
    formulier: z.enum(FORMULIEREN),
    versie: z.literal("huidig-1"),
    taal: z.enum(["nl", "en"]),
    pad: z
      .string()
      .regex(/^\/[a-z0-9/-]{0,199}$/)
      .refine((p) => !isInternalPath(p) && !p.startsWith("/api/")),
    soort: z.enum(SOORTEN),
    stap: z.string(),
    seconden: z.number().min(0).max(31536000),
    toestemming: z.boolean(),
    herkomst: z.enum(HERKOMSTEN).nullable(),
    apparaat: z.enum(APPARATEN).nullable(),
  })
  .strict()
  .refine((e) => STAP_VOLGORDE[e.formulier].includes(e.stap))
  .transform(({ toestemming, herkomst, apparaat, seconden, ...rest }) => ({
    ...rest,
    seconden: Math.round(seconden / 5) * 5,
    herkomst: toestemming ? herkomst : null,
    apparaat: toestemming ? apparaat : null,
  }));

async function bewaar(request: Request) {
  if (
    process.env.STAPPENMETING_ENABLED !== "true" ||
    !request.body ||
    Number(request.headers.get("content-length")) > MAX_BYTES ||
    classifyRequest(request).isBot
  )
    return;
  const reader = request.body.getReader();
  const bytes = new Uint8Array(MAX_BYTES);
  let lengte = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    if (lengte + value.length > MAX_BYTES) return reader.cancel();
    bytes.set(value, lengte);
    lengte += value.length;
  }
  const parsed = gebeurtenis.safeParse(
    JSON.parse(new TextDecoder().decode(bytes.subarray(0, lengte))),
  );
  if (!parsed.success) return;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { error } = await supabaseAdmin.from("stap_gebeurtenissen").insert(parsed.data);
  if (error && error.code !== "23505") console.warn("Stap opslaan mislukt", error.code);
}

export async function ontvangStap(request: Request) {
  try {
    await bewaar(request);
  } catch {
    /* Nooit invoer of foutdetails loggen. */
  }
  return new Response(null, { status: 204 });
}
