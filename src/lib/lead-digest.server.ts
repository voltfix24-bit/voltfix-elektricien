import { timingSafeEqual } from "node:crypto";

/**
 * Dagelijkse opruimtaak. Verstuurde tot 28-12-2026 ook een ochtendlijst met open
 * klussen naar Telegram; op verzoek van de eigenaar gaat er geen bericht meer uit.
 * De geplande taak en het adres blijven bestaan, omdat de bewaartermijn van de
 * stappenmeting hiervan afhangt.
 */
export async function handleLeadDigest(request: Request): Promise<Response> {
  const supplied = request.headers.get("x-reminder-token") ?? "";
  if (!/^[a-f0-9]{64}$/.test(supplied)) return new Response("Unauthorized", { status: 401 });
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: config, error: configError } = await supabaseAdmin
    .from("lead_reminder_config")
    .select("token")
    .eq("id", 1)
    .single();
  if (
    configError ||
    !config ||
    supplied.length !== config.token.length ||
    !timingSafeEqual(Buffer.from(supplied), Buffer.from(config.token))
  ) {
    return new Response("Unauthorized", { status: 401 });
  }

  // Ook bij uitgeschakelde meting blijft de bewaartermijn gelden.
  try {
    const result = await supabaseAdmin.rpc("stappen_opschonen");
    if (result.error) console.warn("Stappen opschonen mislukt", result.error.code);
  } catch {
    console.warn("Stappen opschonen mislukt");
  }

  return Response.json({ sent: 0 }, { status: 200, headers: { "Cache-Control": "no-store" } });
}
