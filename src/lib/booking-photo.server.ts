import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { z } from "zod";
import { sanitizeImageBytes } from "./booking/image-sanitize";

const schema = z
  .object({
    reference: z.string().regex(/^VFW-[A-F0-9]{8}$/),
    quote: z.string().uuid().nullable(),
    key: z.string().regex(/^[a-f0-9]{64}$/),
    index: z.number().int().min(-1).max(19),
  })
  .strict();
const headers = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };
const refuse = (status: number) => new Response(null, { status, headers });

async function lookup(input: z.infer<typeof schema>) {
  const db = createClient<Database>(
    import.meta.env.VITE_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
  const receipt = await db
    .from("notification_outbox")
    .select("quote_request_id")
    .eq("kind", "booking_forward")
    .eq("status", "sent")
    .eq("payload->>bookingReference", input.reference)
    .maybeSingle();
  const id = receipt.data?.quote_request_id;
  if (receipt.error || !id || (input.quote !== null && input.quote !== id)) return null;
  const result = await db
    .from("quote_requests")
    .select("attachment_paths,idempotency_key")
    .eq("id", id)
    .eq("is_test", false)
    .maybeSingle();
  const quote = result.data;
  if (
    result.error ||
    !quote ||
    createHash("sha256")
      .update(quote.idempotency_key ?? "web-" + id)
      .digest("hex") !== input.key
  )
    return null;
  // Perilex koppelt vooraf opgeslagen foto's apart. Bij Sparky staan ze soms op beide plekken.
  // Latere informatieverzoeken horen niet bij de oorspronkelijke aanvraag.
  const linked = await db
    .from("quote_request_attachments")
    .select("storage_path")
    .eq("quote_request_id", id)
    .eq("status", "stored")
    .eq("storage_bucket", "quote-attachments")
    .is("info_request_id", null)
    .order("created_at")
    .order("id");
  if (linked.error || !linked.data) return null;
  return {
    paths: [
      ...new Set([...quote.attachment_paths, ...linked.data.map((item) => item.storage_path)]),
    ],
    download: async (path: string) => {
      const { data, error } = await db.storage.from("quote-attachments").download(path);
      return error ? null : data;
    },
  };
}

// Gebruik uitsluitend de opgeslagen volgorde. Een onleesbare bijlage schuift de rest niet op.
export async function handlePhoto(request: Request, find = lookup) {
  const secret = process.env.WEB_INTAKE_SECRET ?? "";
  if (process.env.BOOKING_PHOTOS_ENABLED !== "true" || secret.length < 32) return refuse(503);
  const time = request.headers.get("x-vf-time") ?? "";
  const sig = request.headers.get("x-vf-signature") ?? "";
  const raw = request.headers.get("x-vf-photo") ?? "";
  if (
    raw.length > 350 ||
    !/^\d{13}$/.test(time) ||
    Math.abs(Date.now() - Number(time)) > 60000 ||
    !/^[a-f0-9]{64}$/.test(sig)
  )
    return refuse(401);
  const expected = createHmac("sha256", secret)
    .update("photo-v1." + time + "." + raw)
    .digest();
  if (!timingSafeEqual(expected, Buffer.from(sig, "hex"))) return refuse(401);
  try {
    const input = schema.parse(JSON.parse(raw));
    const record = await find(input);
    if (!record || record.paths.length > 20) return refuse(404);
    if (input.index === -1) return Response.json({ count: record.paths.length }, { headers });
    const path = record.paths[input.index];
    if (
      !path ||
      !/^([a-zA-Z0-9_-]+\/){2}[a-zA-Z0-9_.-]+$/.test(path) ||
      path.endsWith("/..") ||
      path.endsWith("/.")
    )
      return refuse(404);
    const blob = await record.download(path);
    if (!blob) return refuse(404);
    if (blob.size > 10 * 1024 * 1024) return refuse(413);
    const bytes = new Uint8Array(await blob.arrayBuffer());
    const magic = Buffer.from(bytes.subarray(0, 12)).toString("hex");
    const mime = magic.startsWith("ffd8ff")
      ? "image/jpeg"
      : magic.startsWith("89504e470d0a1a0a")
        ? "image/png"
        : /^52494646.{8}57454250/.test(magic)
          ? "image/webp"
          : null;
    if (!mime) return refuse(415);
    const clean = sanitizeImageBytes(bytes, mime);
    if (clean.status !== "metadata_stripped") return refuse(415);
    return new Response(new Uint8Array(clean.bytes), {
      headers: { ...headers, "Content-Type": mime },
    });
  } catch {
    return refuse(503);
  }
}
