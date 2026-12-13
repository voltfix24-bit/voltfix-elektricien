import { useCallback, useEffect, useRef, type RefObject } from 'react';
import { mountInvisibleTurnstile, turnstileEnabled } from '@/lib/turnstile';
import { SECURITY_MOUNT_TIMEOUT_MS, SECURITY_TOKEN_TIMEOUT_MS, SubmitFailure, withDeadline } from '@/lib/booking/submit-feedback';

type Mounted = NonNullable<Awaited<ReturnType<typeof mountInvisibleTurnstile>>>;

/**
 * Koppelt de onzichtbare beveiligingscontrole aan `container` en geeft een
 * functie terug die bij verzenden een vers token ophaalt.
 *
 * - Laadt de controle bij het openen van het formulier; mislukt dat, dan
 *   probeert de volgende verzendpoging het opnieuw.
 * - Elke stap heeft een maximale wachttijd, dus nooit een eindeloze spinner.
 * - Zonder token volgt altijd een fout: er wordt niets verstuurd.
 */
export function useTurnstileToken(container: RefObject<HTMLElement | null>): () => Promise<string> {
  const mounted = useRef<Mounted | null>(null);
  const pending = useRef<Promise<Mounted | null> | null>(null);
  const disposed = useRef(false);

  const ensure = useCallback((): Promise<Mounted | null> => {
    if (mounted.current) return Promise.resolve(mounted.current);
    if (pending.current) return pending.current;
    const element = container.current;
    if (!element) return Promise.resolve(null);
    const attempt = mountInvisibleTurnstile(element)
      .then(result => {
        if (!result) return null;
        if (disposed.current) { result.unmount(); return null; }
        mounted.current = result;
        return result;
      })
      .catch(() => null)
      .finally(() => { pending.current = null; });
    pending.current = attempt;
    return attempt;
  }, [container]);

  useEffect(() => {
    disposed.current = false;
    if (turnstileEnabled) void ensure();
    return () => {
      disposed.current = true;
      mounted.current?.unmount();
      mounted.current = null;
    };
  }, [ensure]);

  return useCallback(async () => {
    if (!turnstileEnabled) return '';
    const widget = await withDeadline(ensure(), SECURITY_MOUNT_TIMEOUT_MS, 'security_unavailable');
    if (!widget) throw new SubmitFailure('security_unavailable');
    let token = '';
    try {
      token = await withDeadline(widget.getToken(), SECURITY_TOKEN_TIMEOUT_MS, 'security_timeout');
    } catch (error) {
      throw error instanceof SubmitFailure ? error : new SubmitFailure('security_rejected');
    }
    if (!token) throw new SubmitFailure('security_rejected');
    return token;
  }, [ensure]);
}
