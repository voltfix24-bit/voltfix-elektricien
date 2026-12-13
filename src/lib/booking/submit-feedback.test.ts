import { afterEach, describe, expect, it, vi } from 'vitest';
import { SubmitFailure, classifyResponse, classifyThrown, postBookingForm, submitFailureMessage, withDeadline } from './submit-feedback';

afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });

const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

describe('mislukte verzending herkennen', () => {
  it('herkent de afgekeurde beveiligingscontrole in beide talen', () => {
    for (const error of ['De anti-spamcontrole is mislukt. Ververs de pagina en probeer opnieuw.', 'The anti-spam check failed. Refresh the page and try again.']) {
      expect(classifyResponse(400, { error }).kind).toBe('security_rejected');
    }
  });

  it('noemt de afgekeurde velden en toont nooit de onvertaalde servertekst', () => {
    const failure = classifyResponse(400, { error: 'Invalid form data', details: { fieldErrors: { phone: ['x'], postalCode: ['y'], name: [] } } });
    expect(failure.kind).toBe('validation');
    expect(submitFailureMessage(failure, 'nl')).toBe('Controleer: telefoonnummer, postcode. Je aanvraag is nog niet verstuurd.');
    expect(submitFailureMessage(failure, 'en')).toBe('Please check: phone number, postcode. Your request has not been sent yet.');
    expect(submitFailureMessage(classifyResponse(400, { error: 'Invalid form data' }), 'nl')).not.toMatch(/Invalid/);
  });

  it('behoudt de vertaalde servermelding bij een gewijzigde prijs of gegevens', () => {
    const failure = classifyResponse(409, { code: 'price_changed', error: 'Onze prijzen zijn gewijzigd terwijl je deze aanvraag invulde. Bekijk de nieuwe prijs en bevestig opnieuw.' });
    expect(failure.kind).toBe('conflict');
    expect(submitFailureMessage(failure, 'nl')).toMatch(/^Onze prijzen zijn gewijzigd/);
  });

  it('onderscheidt netwerkfout, wachttijd, drukte en serverfout', () => {
    expect(classifyThrown(new TypeError('Failed to fetch')).kind).toBe('network');
    expect(classifyThrown(new DOMException('aborted', 'AbortError')).kind).toBe('timeout');
    expect(classifyResponse(429, {}).kind).toBe('busy');
    expect(classifyResponse(500, { error: 'Failed to save request' }).kind).toBe('server');
    expect(submitFailureMessage(classifyResponse(500, { error: 'Failed to save request' }), 'en')).not.toMatch(/Failed to save/);
    expect(classifyResponse(400, { error: 'File "a.jpg" exceeds 20 MB' }).kind).toBe('attachment');
  });
});

describe('begrensde wachttijd', () => {
  it('breekt een beveiligingscontrole die niet antwoordt af', async () => {
    vi.useFakeTimers();
    const outcome = withDeadline(new Promise<string>(() => {}), 20_000, 'security_timeout').catch(error => error);
    await vi.advanceTimersByTimeAsync(20_000);
    const error = await outcome;
    expect(error).toBeInstanceOf(SubmitFailure);
    expect((error as SubmitFailure).kind).toBe('security_timeout');
  });

  it('breekt een verzending zonder antwoord af als wachttijdfout', async () => {
    vi.useFakeTimers();
    vi.stubGlobal('fetch', (_url: string, init: RequestInit) => new Promise((_, reject) => {
      init.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')));
    }));
    const outcome = postBookingForm('/api/public/quote-request', new FormData(), { timeoutMs: 1000 }).catch(error => error);
    await vi.advanceTimersByTimeAsync(1000);
    expect(((await outcome) as SubmitFailure).kind).toBe('timeout');
  });
});

describe('alleen de server bevestigt een aanvraag', () => {
  it('geeft bij een bevestigd antwoord het dossiernummer terug', async () => {
    vi.stubGlobal('fetch', async () => reply(200, { success: true, id: 'abc' }));
    await expect(postBookingForm('/x', new FormData())).resolves.toEqual({ success: true, id: 'abc' });
  });

  it('ziet een 200 zonder bevestiging of een onleesbaar antwoord nooit als geslaagd', async () => {
    vi.stubGlobal('fetch', async () => reply(200, { success: false }));
    await expect(postBookingForm('/x', new FormData())).rejects.toBeInstanceOf(SubmitFailure);
    vi.stubGlobal('fetch', async () => new Response('<html>', { status: 200 }));
    await expect(postBookingForm('/x', new FormData())).rejects.toBeInstanceOf(SubmitFailure);
  });

  it('meldt de status van een afgekeurd antwoord aan de aanroeper', async () => {
    vi.stubGlobal('fetch', async () => reply(409, { error: 'x' }));
    const seen: number[] = [];
    await expect(postBookingForm('/x', new FormData(), { onRejected: status => { seen.push(status); } })).rejects.toMatchObject({ kind: 'conflict' });
    expect(seen).toEqual([409]);
  });
});
