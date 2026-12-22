/**
 * Gedeelde afhandeling van een mislukte verzending van een aanvraagformulier.
 *
 * Eén plek die een fout herkent (beveiligingscontrole, validatie, netwerk,
 * wachttijd) en er een begrijpelijke NL/EN melding bij levert. De server blijft
 * de enige die bepaalt of een aanvraag geslaagd is: een fout wordt hier nooit
 * omgezet in een succes.
 */
export type SubmitLang = 'nl' | 'en';

export type SubmitFailureKind =
  | 'security_unavailable'
  | 'security_timeout'
  | 'security_rejected'
  | 'validation'
  | 'attachment'
  | 'conflict'
  | 'network'
  | 'timeout'
  | 'busy'
  | 'server';

/** Maximale wachttijd op de beveiligingscontrole en op het antwoord van de server. */
export const SECURITY_MOUNT_TIMEOUT_MS = 10_000;
export const SECURITY_TOKEN_TIMEOUT_MS = 20_000;
export const SUBMIT_TIMEOUT_MS = 45_000;
/** Foto's kunnen samen tientallen MB's zijn: over mobiel internet duurt dat langer. */
export const UPLOAD_TIMEOUT_MS = 180_000;

export class SubmitFailure extends Error {
  readonly kind: SubmitFailureKind;
  /** Velden die de server afkeurde (alleen bij `validation`). */
  readonly fields: string[];
  /** Reeds vertaalde melding van de server, als die specifieker is. */
  readonly serverMessage: string | null;
  readonly status: number | null;

  constructor(kind: SubmitFailureKind, options: { fields?: string[]; serverMessage?: string | null; status?: number | null } = {}) {
    super(kind);
    this.name = 'SubmitFailure';
    this.kind = kind;
    this.fields = options.fields ?? [];
    this.serverMessage = options.serverMessage ?? null;
    this.status = options.status ?? null;
  }
}

const FIELD_LABELS: Record<string, { nl: string; en: string }> = {
  name: { nl: 'naam', en: 'name' },
  phone: { nl: 'telefoonnummer', en: 'phone number' },
  email: { nl: 'e-mailadres', en: 'email address' },
  postalCode: { nl: 'postcode', en: 'postcode' },
  message: { nl: 'opmerking', en: 'note' },
};

const MESSAGES: Record<Exclude<SubmitFailureKind, 'validation'>, { nl: string; en: string }> = {
  security_unavailable: {
    nl: 'De beveiligingscontrole kon niet worden geladen. Controleer je verbinding of een advertentieblokker en probeer opnieuw. Je gegevens zijn bewaard.',
    en: 'The security check could not be loaded. Check your connection or ad blocker and try again. Your details have been kept.',
  },
  security_timeout: {
    nl: 'De beveiligingscontrole duurde te lang. Probeer opnieuw. Je gegevens zijn bewaard.',
    en: 'The security check took too long. Please try again. Your details have been kept.',
  },
  security_rejected: {
    nl: 'De beveiligingscontrole is niet gelukt, dus je aanvraag is niet verstuurd. Probeer opnieuw; lukt het niet, ververs dan de pagina.',
    en: 'The security check did not pass, so your request was not sent. Try again; if it keeps failing, refresh the page.',
  },
  attachment: {
    nl: 'Een van je bestanden is te groot of heeft een type dat we niet accepteren. Verwijder het bestand en probeer opnieuw.',
    en: 'One of your files is too large or of a type we do not accept. Remove the file and try again.',
  },
  conflict: {
    nl: 'Deze aanvraag was al verstuurd met andere gegevens. Controleer je gegevens en verstuur opnieuw.',
    en: 'This request was already sent with different details. Check your details and send again.',
  },
  network: {
    nl: 'Geen verbinding met de server. Controleer je internet en probeer opnieuw. Je gegevens zijn bewaard.',
    en: 'No connection to the server. Check your internet and try again. Your details have been kept.',
  },
  timeout: {
    nl: 'Het versturen duurde te lang en we hebben geen bevestiging ontvangen. Probeer opnieuw: je aanvraag wordt niet dubbel aangemaakt.',
    en: 'Sending took too long and we received no confirmation. Try again: your request will not be created twice.',
  },
  busy: {
    nl: 'Het is nu te druk om je aanvraag te verwerken. Wacht even en probeer opnieuw. Je gegevens zijn bewaard.',
    en: 'We are too busy to process your request right now. Wait a moment and try again. Your details have been kept.',
  },
  server: {
    nl: 'Er ging iets mis bij het opslaan van je aanvraag. Probeer opnieuw. Je gegevens zijn bewaard.',
    en: 'Something went wrong while saving your request. Please try again. Your details have been kept.',
  },
};

/** Begrijpelijke melding voor de klant, in de taal van de pagina. */
export function submitFailureMessage(failure: SubmitFailure, lang: SubmitLang): string {
  if (failure.kind === 'validation') {
    const labels = failure.fields
      .map(field => FIELD_LABELS[field]?.[lang])
      .filter((label): label is string => Boolean(label));
    if (labels.length) {
      return lang === 'en'
        ? `Please check: ${labels.join(', ')}. Your request has not been sent yet.`
        : `Controleer: ${labels.join(', ')}. Je aanvraag is nog niet verstuurd.`;
    }
    return failure.serverMessage
      ?? (lang === 'en'
        ? 'Some details are not valid. Check your details and try again.'
        : 'Niet alle gegevens zijn geldig. Controleer je gegevens en probeer opnieuw.');
  }
  if (failure.serverMessage && (failure.kind === 'conflict' || failure.kind === 'busy' || failure.kind === 'server')) {
    return failure.serverMessage;
  }
  return MESSAGES[failure.kind][lang];
}

/** Serverteksten die niet vertaald zijn en dus nooit letterlijk getoond worden. */
const UNTRANSLATED = /^(Invalid form data|Invalid multipart form|Server configuration error|Failed to save request|Request could not be stored|Request failed)$/i;

function fieldErrors(details: unknown): string[] {
  if (!details || typeof details !== 'object') return [];
  const fields = (details as { fieldErrors?: unknown }).fieldErrors;
  if (!fields || typeof fields !== 'object') return [];
  return Object.entries(fields as Record<string, unknown>)
    .filter(([, issues]) => Array.isArray(issues) && issues.length > 0)
    .map(([field]) => field);
}

/** Zet een afgekeurd serverantwoord om in een herkenbare fout. */
export function classifyResponse(status: number, data: unknown): SubmitFailure {
  const body = (data && typeof data === 'object' ? data : {}) as { error?: unknown; details?: unknown };
  const raw = typeof body.error === 'string' ? body.error.trim() : '';
  const translated = raw && !UNTRANSLATED.test(raw) ? raw : null;
  if (/anti-?spam/i.test(raw)) return new SubmitFailure('security_rejected', { status });
  if (/^(File |Maximum \d+ attachments)/i.test(raw)) return new SubmitFailure('attachment', { status });
  if (status === 409) return new SubmitFailure('conflict', { status, serverMessage: translated });
  if (status === 429) return new SubmitFailure('busy', { status, serverMessage: translated });
  if (status === 400 || status === 403 || status === 422) {
    return new SubmitFailure('validation', { status, serverMessage: translated, fields: fieldErrors(body.details) });
  }
  if (status === 408 || status === 504) return new SubmitFailure('timeout', { status });
  return new SubmitFailure('server', { status, serverMessage: translated });
}

/** Zet een opgeworpen fout (netwerk, afgebroken verzoek) om in een herkenbare fout. */
export function classifyThrown(error: unknown): SubmitFailure {
  if (error instanceof SubmitFailure) return error;
  const name = error instanceof Error ? error.name : '';
  if (name === 'AbortError' || name === 'TimeoutError') return new SubmitFailure('timeout');
  if (error instanceof TypeError) return new SubmitFailure('network');
  return new SubmitFailure('server');
}

/** Wacht hooguit `ms` op `promise`; daarna volgt de opgegeven fout. */
export function withDeadline<T>(promise: Promise<T>, ms: number, kind: SubmitFailureKind): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const deadline = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new SubmitFailure(kind)), ms);
  });
  return Promise.race([promise, deadline]).finally(() => { if (timer) clearTimeout(timer); });
}

/**
 * Verstuurt het formulier met een begrensde wachttijd. Geeft alleen een
 * resultaat terug wanneer de server de aanvraag uitdrukkelijk bevestigt;
 * elk ander antwoord wordt een `SubmitFailure`.
 */
export async function postBookingForm<T extends { success?: boolean }>(
  url: string,
  body: FormData,
  options: { timeoutMs?: number; onRejected?: (status: number, data: T) => void } = {},
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? SUBMIT_TIMEOUT_MS);
  try {
    const response = await fetch(url, { method: 'POST', body, signal: controller.signal });
    const data = (await response.json().catch(() => ({}))) as T;
    if (!response.ok || data.success !== true) {
      options.onRejected?.(response.status, data);
      throw classifyResponse(response.status, data);
    }
    return data;
  } catch (error) {
    throw classifyThrown(error);
  } finally {
    clearTimeout(timer);
  }
}
