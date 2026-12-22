import { useEffect, useId, useRef } from 'react';

import type { ContactField, ContactIssue } from '@/lib/booking/contact';
import type { GroupLocale } from '@/lib/groepenkast';

const inputClass = 'mt-2 h-12 w-full min-w-0 rounded-md border border-input bg-background px-3 text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring aria-invalid:border-destructive';

/** Gedeelde contactstap: naam, telefoon, e-mail en optionele toelichting. */
export function ContactStep({ lang, values, setField, note, setNote, notePlaceholder, issue, attempt = 0 }: {
  lang: GroupLocale;
  values: { name: string; phone: string; email: string };
  setField: (key: ContactField, value: string) => void;
  note?: string;
  setNote?: (value: string) => void;
  /** Voorbeeldtekst die bij de dienst past. */
  notePlaceholder?: string;
  /** Afgekeurd veld met eigen melding; de focus gaat er bij elke poging naartoe. */
  issue?: ContactIssue | null;
  attempt?: number;
}) {
  const en = lang === 'en';
  const base = useId();
  const inputs = useRef<Partial<Record<ContactField, HTMLInputElement | null>>>({});
  useEffect(() => {
    if (issue) inputs.current[issue.field]?.focus();
  }, [issue, attempt]);

  return <>
    {(['name', 'phone', 'email'] as const).map(key => {
      const problem = issue?.field === key ? issue.text : '';
      return <div key={key}>
        <label className="block text-sm font-semibold">
          {{ name: en ? 'Name' : 'Naam', phone: en ? 'Phone' : 'Telefoon', email: 'E-mail' }[key]}
          {key === 'email' ? <span className="font-normal text-muted-foreground"> {en ? '(optional)' : '(optioneel)'}</span> : ' *'}
          <input
            ref={node => { inputs.current[key] = node; }}
            required={key !== 'email'}
            minLength={key === 'name' ? 2 : key === 'phone' ? 8 : undefined}
            maxLength={key === 'name' ? 80 : key === 'phone' ? 20 : 120}
            type={key === 'phone' ? 'tel' : key === 'email' ? 'email' : 'text'}
            autoComplete={key === 'phone' ? 'tel' : key}
            value={values[key]}
            onChange={e => setField(key, e.target.value)}
            aria-invalid={problem ? true : undefined}
            aria-describedby={problem ? `${base}-${key}` : undefined}
            className={inputClass}
          />
        </label>
        {problem && <p id={`${base}-${key}`} role="alert" className="mt-2 text-sm font-semibold text-destructive-ink">{problem}</p>}
      </div>;
    })}
    {setNote && <label className="block text-sm font-semibold">
      {en ? 'Anything else we should know? (optional)' : 'Nog iets dat we moeten weten? (optioneel)'}
      <textarea
        rows={3}
        maxLength={1000}
        value={note ?? ''}
        onChange={e => setNote(e.target.value)}
        placeholder={notePlaceholder ?? (en ? 'Extra description or relevant information about your fuse box or home.' : 'Extra omschrijving of relevante info over je groepenkast of woning.')}
        className="mt-2 w-full min-w-0 rounded-md border border-input bg-background p-3 text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      />
    </label>}
    <p className="text-sm text-muted-foreground">{en ? 'We use these details for your price check and confirmation.' : 'We gebruiken deze gegevens voor je prijscontrole en bevestiging.'}</p>
  </>;
}
