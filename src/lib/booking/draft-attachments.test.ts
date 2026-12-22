import { afterEach, describe, expect, it, vi } from "vitest";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { attachmentSelection, uploadAttachment, type AttachmentItem } from "./attachment-upload";
import { checkDraftUpload, parseAttachmentSelection, type AttachmentChoice } from "./attachments";
import { linkDraftAttachments, readDraftAttachments } from "./draft-attachments.server";

const uuid = (n: number) => `01234567-abcd-4123-a456-${String(n).padStart(12, "0")}`;
const draft = uuid(100);
const request = uuid(200);
const choose = (n: number): AttachmentChoice => ({ id: uuid(n), category: "kitchen_plan" });
const file = (n: number) => ({
  draft_id: draft,
  attachment_id: uuid(n),
  quote_request_id: null as string | null,
  info_request_id: null as string | null,
  storage_bucket: "quote-attachments",
  status: "stored",
  category: "other",
  size_bytes: 123,
  mime_type: "image/jpeg",
  content_hash: String(n),
});

// De echte querybouwer met uitsluitend een tabel in het geheugen. Geen netwerk of opslag.
function database(rows: ReturnType<typeof file>[]) {
  const writes: string[] = [];
  const client = createClient<Database>("http://localhost:54321", "test", {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: async (url, init) => {
        const params = new URL(String(url)).searchParams;
        const matches = rows.filter((row) => {
          for (const [field, condition] of params) {
            if (field === "select") continue;
            const value = row[field as keyof typeof row];
            if (condition.startsWith("in.(")) {
              if (!condition.slice(4, -1).split(",").includes(String(value))) return false;
            } else if (condition !== (value === null ? "is.null" : `eq.${value}`)) return false;
          }
          return true;
        });
        if (init?.method === "PATCH") {
          for (const row of matches) {
            writes.push(row.attachment_id);
            Object.assign(row, JSON.parse(String(init.body)));
          }
        }
        return Response.json(matches);
      },
    },
  });
  return { client, writes };
}

function parse(raw: string) {
  const form = new FormData();
  form.set("attachmentSelection", raw);
  return parseAttachmentSelection(form);
}

afterEach(() => vi.unstubAllGlobals());

describe("Perilex · fotokeuze bij versturen", () => {
  it("koppelt alleen de zichtbare foto met de laatste categorie, ook bij opnieuw versturen", async () => {
    const rows = [file(1), file(2)];
    const { client, writes } = database(rows);
    for (let attempt = 0; attempt < 2; attempt++) {
      const result = await readDraftAttachments(client, draft, [choose(2)]);
      if (!result.ok) throw new Error("Onverwachte afwijzing");
      expect(result.files.map((item) => item.category)).toEqual(["kitchen_plan"]);
      expect(await linkDraftAttachments(client, draft, result.files, request)).toBe(true);
    }
    expect(rows[0]).toEqual(file(1));
    expect(rows[1]).toMatchObject({ category: "kitchen_plan", quote_request_id: request });
    expect(writes).toEqual([uuid(2)]);
  });

  it("onderscheidt alles verwijderd van een oudere pagina zonder lijst", async () => {
    const { client } = database([file(1), file(2)]);
    expect(parse("[]")).toEqual([]);
    expect(await readDraftAttachments(client, draft, [])).toEqual({ ok: true, files: [] });
    expect(parseAttachmentSelection(new FormData())).toBeNull();
    const old = await readDraftAttachments(client, draft, null);
    if (!old.ok) throw new Error("Oude pagina geweigerd");
    expect(old.files.map((f) => f.category)).toEqual(["other", "other"]);
    expect(await linkDraftAttachments(client, draft, old.files, request)).toBe(true);
  });

  it.each([
    { draft_id: uuid(101) },
    { status: "failed" },
    { info_request_id: uuid(111) },
    { storage_bucket: "info" },
    { mime_type: "text/html" },
    { size_bytes: 13 * 1024 * 1024 },
  ])("weigert de hele keuze bij een onbruikbaar bestand %o", async (override) => {
    const { client, writes } = database([file(1), { ...file(2), ...override }]);
    expect(await readDraftAttachments(client, draft, [choose(1), choose(2)])).toEqual({
      ok: false,
      status: 400,
    });
    expect(writes).toEqual([]);
  });

  it("neemt geen koppeling over als iemand tussen lezen en koppelen eerder was", async () => {
    const row = file(1);
    const { client, writes } = database([row]);
    const read = await readDraftAttachments(client, draft, [choose(1)]);
    if (!read.ok) throw new Error("Onverwachte afwijzing");
    row.quote_request_id = uuid(300);
    expect(await linkDraftAttachments(client, draft, read.files, request)).toBe(false);
    expect(writes).toEqual([]);
    expect(row.quote_request_id).toBe(uuid(300));
  });

  it("herkent een verloren antwoord en maakt alleen de ontbrekende koppeling af", async () => {
    const rows = [file(1), file(2)];
    const { client, writes } = database(rows);
    const read = await readDraftAttachments(client, draft, [
      choose(1),
      { ...choose(2), category: "other" },
    ]);
    if (!read.ok) throw new Error("Onverwachte afwijzing");
    Object.assign(rows[0], { quote_request_id: request, category: "kitchen_plan" });
    expect(await linkDraftAttachments(client, draft, read.files, request)).toBe(true);
    expect(writes).toEqual([uuid(2)]);
  });

  it("behandelt een kapotte of dubbele keuze nooit als een oude pagina", () => {
    for (const raw of [
      "",
      "null",
      "{}",
      "[",
      JSON.stringify([choose(1), choose(1)]),
      JSON.stringify([{ ...choose(1), category: "vrij" }]),
      JSON.stringify([{ ...choose(1), id: "fout" }]),
      JSON.stringify(Array.from({ length: 9 }, (_, i) => choose(i))),
    ]) {
      expect(parse(raw)).toBeUndefined();
    }
    expect(parse(JSON.stringify([choose(2), choose(1)]))).toEqual([choose(1), choose(2)]);
  });

  it("controleert het totaal opnieuw op basis van de werkelijke opslag", async () => {
    const rows = Array.from({ length: 5 }, (_, i) => ({
      ...file(i),
      size_bytes: 10 * 1024 * 1024,
    }));
    const { client } = database(rows);
    expect(
      await readDraftAttachments(
        client,
        draft,
        rows.map((_, i) => choose(i)),
      ),
    ).toEqual({ ok: false, status: 400 });
  });
});

describe("Perilex · een foto vervangen", () => {
  const incoming = { id: uuid(9), size: 123, hash: "9" };
  it("weigert een vreemd nummer bij het uploaden en een ontbrekend concept bij versturen", async () => {
    expect(checkDraftUpload([file(1)], [choose(2)], incoming).ok).toBe(false);
    const { client } = database([file(1)]);
    expect(await readDraftAttachments(client, "", [choose(1)])).toEqual({ ok: false, status: 400 });
  });

  it("geeft een plaats vrij en bewaakt bij oude en nieuwe pagina’s de grens van acht", () => {
    const rows = Array.from({ length: 8 }, (_, i) => file(i));
    const selected = rows.map((_, i) => choose(i));
    for (const selection of [null, selected]) {
      expect(checkDraftUpload(rows, selection, incoming)).toMatchObject({
        ok: false,
        issue: "too_many_files",
      });
    }
    expect(checkDraftUpload(rows, selected.slice(1), incoming).ok).toBe(true);
  });

  it("geeft ook de ruimte in bytes vrij en telt dezelfde inhoud maar eenmaal", () => {
    const rows = Array.from({ length: 4 }, (_, i) => ({
      ...file(i),
      size_bytes: 10 * 1024 * 1024,
    }));
    expect(checkDraftUpload(rows, null, incoming)).toMatchObject({
      ok: false,
      issue: "total_too_large",
    });
    expect(checkDraftUpload(rows, [choose(1), choose(2), choose(3)], incoming).ok).toBe(true);
    expect(checkDraftUpload(rows, null, { ...incoming, hash: "2" })).toEqual({
      ok: true,
      duplicateId: uuid(2),
    });
  });

  it("gebruikt bij opnieuw kiezen het nummer uit het uploadantwoord", async () => {
    const item: AttachmentItem = {
      id: uuid(9),
      status: "uploading",
      category: "other",
      name: "test.jpg",
      mime: "image/jpeg",
      size: 1,
      file: new File(["x"], "test.jpg"),
    };
    const mock = vi.fn(async (_url: string, _init: RequestInit) =>
      Response.json({ ok: true, duplicate: true, attachmentId: uuid(1) }),
    );
    vi.stubGlobal("fetch", mock);
    const response = await uploadAttachment({ draftId: draft, item, items: [item] });
    const body = mock.mock.calls[0][1].body as FormData;
    expect(body.get("attachmentSelection")).toBe("[]");
    if (!response.ok) throw new Error("Uploadantwoord niet gelezen");
    expect(
      attachmentSelection([
        { ...item, id: response.attachmentId, status: "uploaded", category: "kitchen_plan" },
      ]),
    ).toEqual([choose(1)]);
  });
});
