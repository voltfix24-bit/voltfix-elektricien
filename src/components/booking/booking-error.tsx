import { useEffect, useRef } from 'react';

/**
 * Foutmelding in een aanvraagvenster die zichzelf in beeld scrolt. Zonder dit
 * kon een melding onder de vaste onderbalk vallen, waardoor er na een klik op
 * de verzendknop zichtbaar niets gebeurde.
 */
export function BookingError({ message, id }: { message: string; id?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (!message) return;
    ref.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [message]);
  if (!message) return null;
  return <p ref={ref} id={id} role="alert" className="scroll-mb-40 rounded-md border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive-ink">{message}</p>;
}
