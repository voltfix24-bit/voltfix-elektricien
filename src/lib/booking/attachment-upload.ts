import {
  attachmentRulesFor,
  normaliseDeclaredMime,
  uuidPattern,
  type AttachmentChoice,
  type AttachmentCategory,
  type AttachmentRules,
} from './attachments';

/**
 * Browserzijde van de bijlagen: verkleinen en uploaden.
 *
 * De server blijft de autoriteit. Verkleinen is alleen een vriendelijkheid
 * richting mobiel dataverbruik; een bestand dat hier doorheen komt wordt op de
 * server opnieuw volledig gecontroleerd (extensie, MIME én magic bytes).
 */

export type UploadStatus = 'preparing' | 'queued' | 'uploading' | 'uploaded' | 'failed';

export type AttachmentItem = {
  /** UUID; bepaalt samen met het concept-id het opslagpad. */
  id: string;
  file: File;
  category: AttachmentCategory;
  name: string;
  size: number;
  mime: string;
  status: UploadStatus;
  /** Stabiele foutcode van de server, nooit een vertaalde tekst. */
  errorCode?: string;
};

/* -------------------------------------------------------------------------- */
/* HEIC                                                                        */
/* -------------------------------------------------------------------------- */

/**
 * iPhone-foto's zijn vaak HEIC. De server accepteert dat niet (niet te
 * decoderen, niet te ontdoen van metadata), dus zet de browser het eerst om.
 */
export function isHeicFile(file: File): boolean {
  const type = (file.type || '').toLowerCase();
  if (type === 'image/heic' || type === 'image/heif') return true;
  return /\.(heic|heif)$/i.test(file.name);
}

/**
 * Zet HEIC om naar JPEG met een decoder die pas bij gebruik wordt geladen,
 * zodat gewone bezoekers die wasm nooit downloaden. Mislukt de omzetting,
 * dan wordt het bestand geweigerd — er gaat nooit HEIC naar de server.
 */
export async function convertHeicToJpeg(file: File): Promise<File> {
  const { heicTo } = await import('heic-to');
  const blob = await heicTo({ blob: file, type: 'image/jpeg', quality: 0.85 });
  if (!blob || blob.size === 0) throw new Error('heic_conversion_failed');
  return new File([blob], file.name.replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' });
}

/**
 * Maakt een gekozen bestand klaar voor upload: HEIC eerst omzetten naar JPEG,
 * daarna verkleinen. Geeft `null` terug wanneer de omzetting mislukt.
 */
export async function prepareAttachmentFile(file: File, targetBytes: number): Promise<File | null> {
  let working = file;
  if (isHeicFile(file)) {
    try {
      working = await convertHeicToJpeg(file);
    } catch {
      return null;
    }
  }
  return downscaleImage(working, targetBytes);
}

/** Alleen echte afbeeldingen die een canvas betrouwbaar kan hertekenen. */
const downscalable = new Set(['image/jpeg', 'image/png', 'image/webp']);

/**
 * Verkleint een afbeelding tot ongeveer `targetBytes`. PDF's en HEIC worden
 * nooit aangeraakt: een PDF mag niet als afbeelding worden gecomprimeerd en
 * HEIC kan een browser doorgaans niet tekenen.
 *
 * EERLIJK: dit hertekent de pixels via een canvas. Dat verwijdert in de
 * praktijk EXIF (inclusief GPS) uit het resultaat, maar alleen wanneer het
 * verkleinen daadwerkelijk plaatsvindt. Een klein JPEG of een HEIC/PDF gaat
 * ongewijzigd — inclusief eventuele EXIF — naar de server.
 */
export async function downscaleImage(file: File, targetBytes: number, maxEdge = 2000): Promise<File> {
  const type = normaliseDeclaredMime(file.type);
  if (!type || !downscalable.has(type)) return file;
  if (file.size <= targetBytes) return file;
  if (typeof document === 'undefined' || typeof createImageBitmap !== 'function') return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext('2d');
    if (!context) return file;
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close?.();
    for (const quality of [0.82, 0.7, 0.6]) {
      const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', quality));
      if (blob && blob.size <= targetBytes) {
        return new File([blob], file.name.replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' });
      }
    }
    return file;
  } catch {
    return file;
  }
}

/** De categorie op het moment van versturen kan afwijken van die bij upload. */
export function attachmentSelection(items: readonly AttachmentItem[]): AttachmentChoice[] {
  return items.filter(item => item.status === 'uploaded').map(({ id, category }) => ({ id, category }));
}

export type UploadResult = { ok: true; attachmentId: string; duplicate?: boolean } | { ok: false; code: string };

/** Een vastgelopen upload mag het versturen niet blijven tegenhouden. */
const UPLOAD_TIMEOUT_MS = 180_000;

/** Uploadt één bijlage via de gecontroleerde serverroute. */
export async function uploadAttachment(input: {
  draftId: string;
  item: AttachmentItem;
  items: readonly AttachmentItem[];
}): Promise<UploadResult> {
  const body = new FormData();
  body.append('draftId', input.draftId);
  body.append('attachmentId', input.item.id);
  body.append('category', input.item.category);
  body.append('attachmentSelection', JSON.stringify(attachmentSelection(input.items)));
  body.append('file', input.item.file, input.item.file.name);
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), UPLOAD_TIMEOUT_MS);
  try {
    const response = await fetch('/api/public/perilex-attachment', { method: 'POST', body, signal: stop.signal });
    const data = (await response.json().catch(() => null)) as { ok?: boolean; attachmentId?: string; code?: string; duplicate?: boolean } | null;
    if (!response.ok || !data?.ok) return { ok: false, code: data?.code ?? 'upload_failed' };
    if (!data.attachmentId || !uuidPattern.test(data.attachmentId)) return { ok: false, code: 'upload_failed' };
    return { ok: true, attachmentId: data.attachmentId, duplicate: data.duplicate };
  } catch {
    return { ok: false, code: 'network_error' };
  } finally {
    clearTimeout(timer);
  }
}

/** Client-side voorselectie met exact dezelfde limieten als de server. */
export function clientPreCheck(file: File, current: readonly AttachmentItem[], rules: AttachmentRules = attachmentRulesFor('perilex')): string | null {
  const mime = normaliseDeclaredMime(file.type);
  if (!mime || !rules.allowedMimes.includes(mime)) return 'mime_not_allowed';
  if (current.length >= rules.maxFiles) return 'too_many_files';
  const limit = mime === 'application/pdf' ? rules.maxPdfBytes : rules.maxImageBytes;
  if (file.size > limit) return 'file_too_large';
  const total = current.reduce((sum, item) => sum + item.size, 0) + file.size;
  if (total > rules.maxTotalBytes) return 'total_too_large';
  return null;
}
