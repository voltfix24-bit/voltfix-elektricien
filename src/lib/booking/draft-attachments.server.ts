import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import {
  attachmentRulesFor,
  isAttachmentCategory,
  normaliseDeclaredMime,
  uuidPattern,
  validateAttachmentSet,
  type AttachmentChoice,
  type AttachmentMime,
} from "./attachments";

type Client = SupabaseClient<Database>;
type StoredChoice = AttachmentChoice & { linkedTo: string | null; mime: AttachmentMime };
const rules = attachmentRulesFor("perilex");

// Eén selectie voor de dossiergegevens, ontbrekende informatie en koppeling.
// Alleen oude pagina's zonder lijst krijgen alle losse bestanden van het concept.
export async function readDraftAttachments(
  client: Client,
  draftId: string,
  selection: AttachmentChoice[] | null,
): Promise<{ ok: true; files: StoredChoice[] } | { ok: false; status: 400 | 503 }> {
  const invalid = { ok: false, status: 400 } as const;
  if ((draftId && !uuidPattern.test(draftId)) || (!draftId && selection?.length)) return invalid;
  if (!draftId || selection?.length === 0) return { ok: true, files: [] };
  const query = client
    .from("quote_request_attachments")
    .select("attachment_id, category, quote_request_id, size_bytes, mime_type")
    .eq("draft_id", draftId)
    .eq("storage_bucket", "quote-attachments")
    .eq("status", "stored")
    .is("info_request_id", null);
  const { data, error } = await (selection
    ? query.in(
        "attachment_id",
        selection.map((item) => item.id),
      )
    : query.is("quote_request_id", null));
  if (error || !data) return { ok: false, status: 503 };
  if (selection && data.length !== selection.length) return invalid;
  const sizes = data.map((row) => row.size_bytes);
  if (!validateAttachmentSet(sizes, rules).ok) return invalid;
  const files: StoredChoice[] = [];
  for (const row of data) {
    const mime = normaliseDeclaredMime(row.mime_type);
    if (!mime || !rules.allowedMimes.includes(mime)) return invalid;
    const limit = mime === "application/pdf" ? rules.maxPdfBytes : rules.maxImageBytes;
    if (row.size_bytes <= 0 || row.size_bytes > limit) return invalid;
    const id = row.attachment_id;
    const category = selection ? selection.find((item) => item.id === id)?.category : row.category;
    if (!isAttachmentCategory(category)) return invalid;
    if (row.quote_request_id && row.category !== category) return invalid;
    files.push({ id, category, linkedTo: row.quote_request_id, mime });
  }
  return { ok: true, files };
}

// Per categorie in één keer koppelen. Een herhaling mag een bestaande koppeling
// verifiëren, nooit overschrijven. Ook nul gewijzigde rijen kan een race zijn.
export async function linkDraftAttachments(
  client: Client,
  draftId: string,
  files: StoredChoice[],
  quoteRequestId: string,
): Promise<boolean> {
  if (files.some((file) => file.linkedTo && file.linkedTo !== quoteRequestId)) return false;
  const pending = files.filter((file) => !file.linkedTo);
  for (const category of new Set(pending.map((item) => item.category))) {
    const group = pending.filter((item) => item.category === category);
    for (let attempt = 0; attempt < 3; attempt++) {
      const { error, data } = await client
        .from("quote_request_attachments")
        .update({ quote_request_id: quoteRequestId, category })
        .eq("draft_id", draftId)
        .eq("storage_bucket", "quote-attachments")
        .eq("status", "stored")
        .is("info_request_id", null)
        .is("quote_request_id", null)
        .in(
          "attachment_id",
          group.map((item) => item.id),
        )
        .select("attachment_id");
      if (!error && data?.length === group.length) break;
      const check = await readDraftAttachments(client, draftId, group);
      if (check.ok && check.files.every((item) => item.linkedTo === quoteRequestId)) break;
      if (attempt === 2) return false;
      await new Promise((resolve) => setTimeout(resolve, 150 * (attempt + 1)));
    }
  }
  return true;
}
