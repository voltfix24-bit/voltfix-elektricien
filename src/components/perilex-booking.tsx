import { useStappenmeting } from "@/lib/stappen/meting";
import { appendFormTest } from '@/lib/form-test-link';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { CheckCircle2, Phone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { BookingShell } from '@/components/booking/booking-shell';
import { BookingError } from '@/components/booking/booking-error';
import { AddressFields } from "@/components/booking/steps/address-step";
import { PlanningPreferenceFields } from '@/components/booking/planning-preference';
import { ContactStep } from '@/components/booking/steps/contact-step';
import { PerilexAttachmentsStep } from '@/components/booking/steps/perilex-attachments';
import { attachmentRulesFor, normaliseDeclaredMime, type AttachmentCategory } from '@/lib/booking/attachments';
import { attachmentSelection, clientPreCheck, isHeicFile, prepareAttachmentFile, uploadAttachment, type AttachmentItem } from '@/lib/booking/attachment-upload';
import { SummaryRow } from '@/components/booking/summary-row';
import { PerilexIntakeStep, perilexAnswersSummary } from '@/components/booking/steps/perilex-intake';
import { getBookingService } from '@/lib/booking/registry';
import { appendAdClick } from '@/lib/ad-click';
import { postalArea, trackBooking } from '@/lib/booking/analytics';
import { trackLeadSuccess } from '@/lib/analytics';
import { priceCatalogVersionFor } from '@/lib/booking/pricing-catalog';
import {
  applyPerilexCtaAnswers,
  derivePerilexBookingResult,
  emptyPerilexAnswers,
  normalisePerilexAnswers,
  perilexAvailabilityNote,
  perilexDeductibleNote,
  
  perilexStatusLabel,
  type PerilexAnswers,
} from '@/lib/booking/perilex-routing';
import {
  appointmentPurposeFor,
  emptyPlanning,
  normalisePlanning,
  planningError,
  planningPreferenceSchema,
  planningSummary,
  type PlanningPreference,
} from '@/lib/booking/planning';
import { conflictsWithRate, perilexRate, perilexWindow } from "@/lib/booking/perilex-planning";
import { contactIssue, type ContactIssue } from '@/lib/booking/contact';
import { isAddressAnswer } from '@/lib/contact-address';
import type { GroupLocale } from '@/lib/groepenkast';
import { telHref, whatsappHref } from '@/lib/business';
import { WhatsAppIcon } from '@/components/icons/whatsapp-icon';
import {
  perilexConnectionTerms,
  perilexConsumerAmount,
  perilexConsumerStatusLabel,
} from "@/lib/perilex-content";
import { classifyThrown, postBookingForm, submitFailureMessage } from '@/lib/booking/submit-feedback';
import { useTurnstileToken } from '@/lib/booking/use-turnstile-token';

const service = getBookingService('perilex');
const DRAFT_KEY = 'voltfix-perilex-draft';

type EditorId = 'intake' | 'photo' | 'address' | 'planning' | 'contact';

/** Momentopname bij het openen van een onderdeel: 'Annuleren' zet deze waarden terug. */
type EditorSnapshot = {
  answers: PerilexAnswers;
  callbackRequested: boolean;
  later: boolean;
  customerNote: string;
  fields: { postalCode: string; houseNumber: string; street: string; city: string; name: string; phone: string; email: string; hp: string };
  planning: PlanningPreference;
  confirmedAddress: { key: string; street: string; city: string } | null;
  lookup: string;
  items: AttachmentItem[];
};

/**
 * Perilex-instantie van de centrale booking-engine.
 *
 * Route, prijsstatus en prijsregel komen uitsluitend uit
 * `derivePerilexBookingResult`; de server herberekent de prijs en controleert
 * de beveiligingscontrole vóór er iets wordt opgeslagen.
 */
export function PerilexBooking({ lang, open, onClose, sourcePage, request }: {
  lang: GroupLocale;
  open: boolean;
  onClose: () => void;
  sourcePage?: string;
  /**
   * Expliciete keuze vanaf de pagina (CTA). Alleen de velden die de klant
   * werkelijk koos worden overgenomen; bestaande antwoorden blijven staan.
   * Een bestaande keuze gaat bij heropenen voor op de knop.
   */
  request?: { answers: Partial<PerilexAnswers>; nonce: number } | null;
}) {
  const en = lang === 'en';
  const [step, setStep] = useState(1);
  const [answers, setAnswers] = useState<PerilexAnswers>(emptyPerilexAnswers);
  const [callbackRequested, setCallbackRequested] = useState(false);
  const [items, setItems] = useState<AttachmentItem[]>([]);
  const [uploadIssue, setUploadIssue] = useState('');
  const [later, setLater] = useState(false);
  const [customerNote, setCustomerNote] = useState('');
  const [fields, setFields] = useState({ postalCode: '', houseNumber: '', street: '', city: '', name: '', phone: '', email: '', hp: '' });
  const [planning, setPlanning] = useState<PlanningPreference>(emptyPlanning);
  const [planningIssue, setPlanningIssue] = useState('');
  const [contactProblem, setContactProblem] = useState<ContactIssue | null>(null);
  // Telt afgekeurde pogingen: ook een tweede tik brengt de melding weer in beeld.
  const [attempt, setAttempt] = useState(0);
  const [confirmedAddress, setConfirmedAddress] = useState<{ key: string; street: string; city: string } | null>(null);
  const [lookup, setLookup] = useState('');
  const [consent, setConsent] = useState(false);
  const [consentMissing, setConsentMissing] = useState(false);
  const consentRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [editing, setEditing] = useState<EditorId | null>(null);
  const [editError, setEditError] = useState('');
  const snapshot = useRef<EditorSnapshot | null>(null);

  const heading = useRef<HTMLHeadingElement>(null);
  const widget = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  // Onzichtbare beveiligingscontrole, gelijk aan de groepenkastflow: zonder
  // geldig token wordt er niets verstuurd.
  const requestSecurityToken = useTurnstileToken(widget);
  const submitting = useRef(false);
  const started = useRef(false);
  const submitted = useRef(false);
  const idempotencyKey = useRef('');
  const itemsRef = useRef<AttachmentItem[]>([]);
  const draftId = useRef('');
  const editRefs = {
    intake: useRef<HTMLButtonElement>(null),
    photo: useRef<HTMLButtonElement>(null),
    address: useRef<HTMLButtonElement>(null),
    planning: useRef<HTMLButtonElement>(null),
    contact: useRef<HTMLButtonElement>(null),
  } as const;

  const result = derivePerilexBookingResult(answers);
  const meting = useStappenmeting("perilex", lang, open && !done, step);
  const steps = service.stepLabels(lang);
  const ctaLabels = service.stepCta(lang);
  // `status` (netto) blijft de waarde voor events; de klant ziet incl. btw.
  const status = perilexStatusLabel(result, lang);
  const rate = perilexRate(result.route);
  const standardAmount = perilexConsumerAmount("existing_connection_standard", lang);
  const previewStandard =
    answers.intent === "connect_existing" &&
    answers.urgency !== "priority_24h" &&
    (result.pendingQuestion === "preparation" || result.pendingQuestion === "urgency");
  const displayStatus = previewStandard ? standardAmount : perilexConsumerStatusLabel(result, lang);
  const standard = standardAmount.split(" ")[0];
  const priority = perilexConsumerAmount("existing_connection_priority_24h", lang).split(" ")[0];
  const priorityHint = en
    ? `Need it within 24 hours? Choose priority, also ${priority}.`
    : `Binnen 24 uur nodig? Kies voorrang, ook ${priority}.`;
  const rateError =
    rate === "standard"
      ? en
        ? "Choose a later date or switch to priority."
        : "Kies een latere datum of stap over op voorrang."
      : en
        ? `Choose a new date within 24 hours or switch back to standard scheduling.`
        : `Kies een nieuwe datum binnen 24 uur of ga terug naar de normale planning.`;
  const conflict = conflictsWithRate(rate, planning);
  const checkPlanning = () =>
    conflictsWithRate(rate, planning) ? rateError : planningError(planning, lang);
  const purpose = appointmentPurposeFor(result.route === 'site_survey' ? 'survey' : 'photo');
  const photoRoute = items.length ? 'photo' : later ? 'later' : 'none';

  const eventBase = () => ({
    service: 'perilex' as const,
    sourcePage,
    estimatedPrice: result.amountExVatCents === null ? null : result.amountExVatCents / 100,
    status,
    route: result.route ?? 'incomplete',
    postalArea: postalArea(fields.postalCode),
    priceStatus: result.priceStatus,
    priceRuleId: result.priceRuleId,
    answers: {
      intent: answers.intent,
      preparation: answers.preparation ?? null,
      urgency: answers.urgency ?? null,
      review_choice: answers.reviewChoice ?? null,
      issue_type: answers.issueType ?? null,
    },
  });

  /* ---------------------------------------------------------------------- */
  /* Concept: alleen niet-persoonlijke keuzes                                */
  /* ---------------------------------------------------------------------- */
  useEffect(() => {
    try {
      const stored = localStorage.getItem(DRAFT_KEY);
      if (!stored) return;
      const draft = JSON.parse(stored) as { answers?: unknown; callbackRequested?: boolean; planning?: unknown };
      setAnswers(normalisePerilexAnswers(draft.answers as PerilexAnswers | undefined));
      if (typeof draft.callbackRequested === 'boolean') setCallbackRequested(draft.callbackRequested);
      const restored = planningPreferenceSchema.safeParse(draft.planning);
      if (restored.success) setPlanning(restored.data);
    } catch { /* concept negeren */ }
  }, []);
  useEffect(() => {
    if (done) { localStorage.removeItem(DRAFT_KEY); return; }
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify({ answers, callbackRequested, planning })); } catch { /* opslag vol */ }
  }, [answers, callbackRequested, planning, done]);

  useEffect(() => { setError(''); }, [step]);
  useEffect(() => {
    if (!open || started.current) return;
    started.current = true;
    submitted.current = false;
    trackBooking('booking_started', eventBase());
    trackBooking('service_selected', eventBase());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  // Alleen een leeg concept krijgt de beginkeuze van de pagina.
  useEffect(() => {
    if (!request) return;
    setAnswers((previous) =>
      previous.intent ? previous : applyPerilexCtaAnswers(previous, request.answers),
    );
  }, [request]);
  useEffect(() => {
    if (open || !started.current) return;
    started.current = false;
    if (!submitted.current) trackBooking('booking_abandoned', { ...eventBase(), step, stepId: service.steps[step - 1] });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  // Intentie- en routekeuzes als losse events, zonder persoonsgegevens.
  const lastIntent = useRef<string | null>(null);
  useEffect(() => {
    if (!answers.intent || lastIntent.current === answers.intent) return;
    lastIntent.current = answers.intent;
    trackBooking('intent_selected', eventBase());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [answers.intent]);

  /** Afgekeurde poging: melding tonen en opnieuw in beeld brengen. */
  function reject(message = '') {
    setError(message);
    setAttempt(previous => previous + 1);
  }
  function move(next: number) {
    setStep(next);
    setPlanningIssue('');
    setContactProblem(null);
    requestAnimationFrame(() => {
      content.current?.scrollTo({ top: 0, behavior: 'instant' });
      heading.current?.focus({ preventScroll: true });
    });
  }
  function openEditor(id: EditorId) {
    if (editing === id) return;
    if (editing) { setEditError(en ? 'Save or cancel your current change first.' : 'Sla je huidige wijziging eerst op of annuleer die.'); return; }
    snapshot.current = { answers, callbackRequested, later, customerNote, fields: { ...fields }, planning: { ...planning }, confirmedAddress, lookup, items: itemsRef.current };
    setEditError('');
    setContactProblem(null);
    setEditing(id);
  }
  function closeEditor(id: EditorId) {
    const button = editRefs[id].current;
    snapshot.current = null;
    setEditing(null);
    setEditError('');
    requestAnimationFrame(() => { button?.focus({ preventScroll: true }); });
  }
  /**
   * Annuleren zet de vorige waarden terug, ook de bestanden en hun categorie.
   * Eerder bleef een half ingevulde of foute wijziging staan en ging die alsnog mee.
   */
  function cancelEditor(id: EditorId) {
    const previous = snapshot.current;
    if (previous) {
      setAnswers(previous.answers);
      setCallbackRequested(previous.callbackRequested);
      setLater(previous.later);
      restoreItems(previous.items);
      setCustomerNote(previous.customerNote);
      setFields(previous.fields);
      setPlanning(previous.planning);
      setConfirmedAddress(previous.confirmedAddress);
      setLookup(previous.lookup);
    }
    setPlanningIssue('');
    setContactProblem(null);
    closeEditor(id);
  }
  function saveEditor(id: EditorId) {
    let issue = '';
    if (id === 'intake' && !result.complete) issue = en ? 'Answer the question that is shown.' : 'Beantwoord de zichtbare vraag.';
    if ((id === "intake" || id === "planning") && conflict) return showRateConflict();
    if (id === 'planning') {
      const problem = checkPlanning();
      setPlanningIssue(problem);
      if (problem) { setAttempt(previous => previous + 1); return; }
    }
    if (id === 'address' && (!/^[1-9]\d{3}\s?[a-z]{2}$/i.test(fields.postalCode) || !fields.houseNumber.trim() || fields.street.trim().length < 2 || fields.city.trim().length < 2)) {
      issue = en ? 'Check your postcode, house number, street and city.' : 'Controleer je postcode, huisnummer, straat en woonplaats.';
    }
    if (id === 'contact') {
      const problem = contactIssue(fields, lang);
      setContactProblem(problem);
      if (problem) { setAttempt(previous => previous + 1); return; }
    }
    if (issue) { setEditError(issue); return; }
    closeEditor(id);
  }
  const setField = (key: keyof typeof fields, value: string) => {
    if (key === 'postalCode' || key === 'houseNumber') { setLookup(''); setConfirmedAddress(null); }
    setContactProblem(previous => (previous?.field === key ? null : previous));
    setFields(previous => ({ ...previous, [key]: value }));
  };
  async function lookupCity() {
    if (!/^[1-9]\d{3}\s?[a-z]{2}$/i.test(fields.postalCode) || !/^\d+/.test(fields.houseNumber)) return;
    const lookupKey = `${fields.postalCode.replace(/\s/g, '').toUpperCase()}-${parseInt(fields.houseNumber, 10)}`;
    setLookup(en ? 'Looking up address…' : 'Adres opzoeken…');
    setConfirmedAddress(null);
    try {
      const pc = fields.postalCode.replace(/\s/g, '').toUpperCase();
      const res = await fetch(`https://api.pdok.nl/bzk/locatieserver/search/v3_1/free?fq=type:adres&rows=1&q=${encodeURIComponent(`postcode:${pc} and huisnummer:${parseInt(fields.houseNumber, 10)}`)}`);
      if (!res.ok) throw new Error('lookup');
      const data = await res.json();
      const doc = data.response?.docs?.[0];
      if (!doc?.woonplaatsnaam || !doc?.straatnaam || !isAddressAnswer(doc, pc, fields.houseNumber)) throw new Error('lookup');
      // Intussen een ander adres ingevuld of geannuleerd: een laat antwoord telt niet meer.
      setFields(previous => {
        const currentKey = `${previous.postalCode.replace(/\s/g, '').toUpperCase()}-${parseInt(previous.houseNumber, 10)}`;
        if (currentKey !== lookupKey) return previous;
        return { ...previous, street: doc.straatnaam, city: doc.woonplaatsnaam };
      });
      setConfirmedAddress({ key: lookupKey, street: doc.straatnaam, city: doc.woonplaatsnaam });
      setLookup(en ? 'Address found.' : 'Adres gevonden.');
    } catch { setConfirmedAddress(null); setLookup(en ? 'Enter your street and city below.' : 'Vul hieronder je straat en woonplaats in.'); }
  }
  /* ---------------------------------------------------------------------- */
  /* Bijlagen (fase 4): categorie, verkleinen, uploaden, status per bestand   */
  /* ---------------------------------------------------------------------- */
  function applyItems(next: AttachmentItem[]) { itemsRef.current = next; setItems(next); }
  function patchItem(id: string, patch: Partial<AttachmentItem>) {
    applyItems(itemsRef.current.map(item => (item.id === id ? { ...item, ...patch } : item)));
  }
  /** Zet de bestanden van vóór de wijziging terug, met de stand van hun upload van nu. */
  function restoreItems(previous: AttachmentItem[]) {
    const current = new Map(itemsRef.current.map(item => [item.id, item]));
    const restored = previous.map(item => {
      const now = current.get(item.id);
      if (now) return { ...now, category: item.category };
      // Weggehaald terwijl het nog werd klaargemaakt: met een nieuw nummer opnieuw beginnen.
      return item.status === 'preparing' ? { ...item, id: crypto.randomUUID() } : item;
    });
    applyItems(restored);
    setUploadIssue('');
    // Weggehaald terwijl het nog bezig was: dat antwoord is verloren, dus opnieuw versturen.
    for (const item of restored) {
      if (current.has(item.id) || item.status === 'uploaded' || item.status === 'failed') continue;
      if (item.status === 'preparing') void prepareItem(item); else void startUpload(item);
    }
  }
  async function startUpload(item: AttachmentItem) {
    if (!draftId.current) draftId.current = crypto.randomUUID();
    patchItem(item.id, { status: 'uploading', errorCode: undefined });
    const outcome = await uploadAttachment({ draftId: draftId.current, item, items: itemsRef.current });
    if (outcome.ok && itemsRef.current.some(other => other.id !== item.id && other.id === outcome.attachmentId)) {
      removeItem(item.id);
      return;
    }
    patchItem(item.id, outcome.ok
      ? { id: outcome.attachmentId, status: 'uploaded', errorCode: undefined }
      : { status: 'failed', errorCode: outcome.code });
  }
  /**
   * De server heeft deze aanvraag al met andere gegevens. De volgende poging is dus een
   * nieuwe aanvraag. De bestanden horen al bij de vorige en gaan daarom opnieuw mee, in
   * een nieuw concept. Zonder dit weigert de server ze en loopt de klant vast.
   */
  function startNewRequest() {
    idempotencyKey.current = '';
    draftId.current = '';
    const kept = itemsRef.current.filter(item => item.status === 'uploaded');
    applyItems(itemsRef.current.map(item => (item.status === 'uploaded' ? { ...item, status: 'queued' } : item)));
    for (const item of kept) void startUpload(item);
  }
  /**
   * Elk gekozen bestand staat meteen in de lijst, ook terwijl de browser het nog
   * verkleint of omzet. Haalt de klant het dan weg of annuleert hij de wijziging,
   * dan vervalt het echt en komt het niet alsnog mee.
   */
  function addFiles(input: File[]) {
    setUploadIssue('');
    const added = input.map((file, index): AttachmentItem => ({
      id: crypto.randomUUID(),
      file,
      category: index === 0 && itemsRef.current.length === 0 && result.route === 'photo_review' ? 'consumer_unit' : 'other',
      name: file.name,
      size: file.size,
      mime: isHeicFile(file) ? 'image/jpeg' : normaliseDeclaredMime(file.type) ?? file.type,
      status: 'preparing',
    }));
    applyItems([...itemsRef.current, ...added]);
    void (async () => { for (const item of added) await prepareItem(item); })();
  }
  /** Maakt één bestand klaar en begint de upload, zolang het nog in de lijst staat. */
  async function prepareItem({ id, file }: AttachmentItem) {
    const prepared = await prepareAttachmentFile(file, attachmentRulesFor('perilex').imageTargetBytes);
    if (!itemsRef.current.some(item => item.id === id)) return;
    // Bestanden die nog wachten tellen niet mee: wie eerst gekozen is, krijgt de plaats.
    const accepted = itemsRef.current.filter(item => item.id !== id && item.status !== 'preparing');
    const issue = prepared ? clientPreCheck(prepared, accepted) : 'heic_conversion_failed';
    if (!prepared || issue) { removeItem(id); setUploadIssue(issue ?? 'upload_failed'); return; }
    patchItem(id, {
      file: prepared,
      name: prepared.name,
      size: prepared.size,
      mime: normaliseDeclaredMime(prepared.type) ?? prepared.type,
      status: 'queued',
    });
    setLater(false);
    const item = itemsRef.current.find(entry => entry.id === id);
    if (item) void startUpload(item);
  }
  function removeItem(id: string) {
    setUploadIssue('');
    applyItems(itemsRef.current.filter(item => item.id !== id));
  }
  function retryItem(id: string) {
    setUploadIssue('');
    const item = itemsRef.current.find(entry => entry.id === id);
    if (item) void startUpload(item);
  }
  function setItemCategory(id: string, category: AttachmentCategory) { patchItem(id, { category }); }

  // Verder, Terug en versturen wachten op een open wijziging: alleen die heeft Opslaan en Annuleren.
  const openChangeText = en ? 'Save or cancel your open change first.' : 'Sla je open wijziging eerst op of annuleer die.';

  /** Een datum die intussen verstreken is: terug naar die stap, met de melding in beeld. */
  function returnForExpiredDate() {
    const expired = checkPlanning();
    if (expired) { setStep(3); setPlanningIssue(expired); reject(); }
    return Boolean(expired);
  }
  /** Alleen de reden van een mislukte verzendpoging, zonder persoonsgegevens. */
  function trackSubmitFailed(reason: string) {
    trackBooking('booking_submit_failed', { ...eventBase(), step, stepId: 'summary', reason });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    if (editing) { reject(openChangeText); return; }
    setError('');
    if (step === 1 && !result.complete) {
      reject(en ? 'Answer the question that is shown.' : 'Beantwoord de zichtbare vraag.');
      return;
    }
    if ((step === 1 || step === 3) && conflict) return showRateConflict();
    if (step === 3) {
      const planningIssueText = checkPlanning();
      if (planningIssueText) { setPlanningIssue(planningIssueText); reject(); return; }
    }
    if (step === 4) {
      const problem = contactIssue(fields, lang);
      if (problem) { setContactProblem(problem); reject(); return; }
    }
    if (step < steps.length) {
      meting.voltooid();
      trackBooking('booking_step_completed', { ...eventBase(), step, stepId: service.steps[step - 1] });
      move(step + 1);
      return;
    }
    if (returnForExpiredDate()) return;
    if (!consent) {
      // De vink staat onderaan het overzicht en valt op kleinere schermen
      // onder de vaste onderbalk: erheen scrollen en de melding ernaast tonen.
      setConsentMissing(true);
      trackSubmitFailed('consent');
      requestAnimationFrame(() => {
        consentRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
        consentRef.current?.focus({ preventScroll: true });
      });
      return;
    }

    const selection = attachmentSelection(itemsRef.current);
    if (itemsRef.current.some(item => item.status !== 'uploaded' && item.status !== 'failed')) {
      reject(en ? 'Wait for your files to finish uploading or remove them.' : 'Wacht tot je bestanden zijn opgeslagen of verwijder ze.');
      return;
    }
    // Een bestand dat niet is opgeslagen gaat niet mee. Dat beslist de klant, niet het formulier.
    if (selection.length < itemsRef.current.length) {
      openEditor('photo');
      setUploadIssue('not_saved');
      requestAnimationFrame(() => {
        const retry = content.current?.querySelector<HTMLElement>('[data-retry]');
        retry?.scrollIntoView({ block: 'center', behavior: 'instant' });
        retry?.focus({ preventScroll: true });
      });
      return;
    }
    submitting.current = true; setBusy(true);
    try {
      const turnstileToken = await requestSecurityToken();
      if (returnForExpiredDate()) return;
      const booking = {
        answers: normalisePerilexAnswers(answers),
        postalCode: fields.postalCode.trim().toUpperCase(),
        houseNumber: fields.houseNumber.trim(),
        street: fields.street.trim(),
        city: fields.city.trim(),
        customerNote: customerNote.trim(),
        callbackRequested,
        photoCount: selection.length,
        planning: normalisePlanning(planning),
      };
      const payload = service.payload(booking, lang);
      const body = new FormData();
      for (const key of ['name', 'phone', 'email', 'postalCode', 'hp'] as const) body.append(key, fields[key].trim());
      body.append('locale', lang);
      body.append('sourcePath', typeof window === 'undefined' ? '' : window.location.pathname);
      body.append('jobType', payload.jobType);
      body.append('bookingService', service.id);
      body.append('message', payload.message);
      body.append('turnstileToken', turnstileToken);
      if (payload.bookingField) body.append(payload.bookingField.name, JSON.stringify(payload.bookingField.value));
      if (!idempotencyKey.current) idempotencyKey.current = crypto.randomUUID().replace(/-/g, '');
      body.append('idempotencyKey', idempotencyKey.current);
      body.append('catalogVersion', priceCatalogVersionFor('perilex'));
      // Ook na het verwijderen van de laatste foto expliciet een lege lijst sturen.
      body.append('attachmentSelection', JSON.stringify(selection));
      if (draftId.current) body.append('attachmentDraftId', draftId.current);
      appendAdClick(body);
      appendFormTest(body);
      // Alleen een uitdrukkelijke bevestiging van de server telt als geslaagd.
      const data = await postBookingForm<{ success?: boolean; id?: string | number; code?: string }>('/api/public/quote-request', body, {
        // Bij een gewijzigde prijs is er niets opgeslagen en blijven de bestanden bruikbaar.
        onRejected: (status, { code }) => { if (status === 409 && code !== 'price_changed') startNewRequest(); },
      });
      meting.verzonden();
      submitted.current = true;
      trackBooking('lead_submitted', { ...eventBase(), step, stepId: 'summary' });
      // Bevestigde aanvraag met het dossiernummer van de server: precies één
      // keer, ook bij een tweede verzendpoging van dezelfde aanvraag.
      if (data.id) {
        trackLeadSuccess({
          type: 'quote',
          leadId: String(data.id),
          language: lang,
          pagePath: typeof window === 'undefined' ? '/' : window.location.pathname,
          location: 'perilex-booking',
        });
      }
      setDone(true);
    } catch (err) {
      meting.fout();
      // Alle invoer blijft staan; de klant kan direct opnieuw versturen.
      const failure = classifyThrown(err);
      trackSubmitFailed(failure.kind.startsWith('security') ? 'security' : failure.kind);
      reject(submitFailureMessage(failure, lang));
    } finally { submitting.current = false; setBusy(false); }
  }

  const intakeBlocked = step === 1 && !result.complete;
  const notePlaceholder = en
    ? 'For example: the make of your hob, or how we can best reach you.'
    : 'Bijvoorbeeld: het merk van je kookplaat, of hoe we je het beste bereiken.';

  const asapText = en
    ? `First available standard slot, ${standard}`
    : `Eerstvolgende plek binnen de normale planning, ${standard}`;
  const normalAsap = rate === "standard" && planning.kind === "asap";
  const rateAlert = useRef<HTMLDivElement>(null);
  function showRateConflict() {
    rateAlert.current?.scrollIntoView({ block: "center" });
    rateAlert.current?.focus({ preventScroll: true });
  }
  const rateNotice = rate && (
    <div
      ref={rateAlert}
      tabIndex={-1}
      className="grid gap-1 text-sm leading-snug"
      aria-live="polite"
    >
      {conflict && <p className="text-destructive-ink">{rateError}</p>}
      {normalAsap && <p>{asapText}</p>}
      <button
        type="button"
        className="min-h-11 text-left font-semibold text-primary underline"
        onClick={() => {
          setAnswers({ ...answers, urgency: rate === "standard" ? "priority_24h" : "standard" });
          setPlanningIssue("");
          setEditError("");
          setError("");
        }}
      >
        {rate === "standard"
          ? priorityHint
          : en
            ? `Back to standard scheduling, ${standard}`
            : `Terug naar normale planning, ${standard}`}
      </button>
    </div>
  );
  const planningFields = (
    <PlanningPreferenceFields
      lang={lang}
      planning={planning}
      purpose={purpose}
      attempt={attempt}
      setPlanning={(next) => {
        setPlanning(next);
        setPlanningIssue("");
      }}
      error={conflict ? undefined : planningIssue}
      dateWindow={rate ? perilexWindow(rate) : undefined}
      rateNotice={rateNotice}
    />
  );
  const intakeFields = (
    <>
      <PerilexIntakeStep
        lang={lang}
        answers={answers}
        setAnswers={(next) => {
          setAnswers(next);
          setEditError("");
          setError("");
        }}
        callbackRequested={callbackRequested}
        setCallbackRequested={setCallbackRequested}
      />
      {conflict && (
        <div className="grid gap-1">
          {rateNotice}
          <button
            type="button"
            className="min-h-11 text-left text-sm font-semibold text-primary underline"
            onClick={() => {
              if (editing === "intake") {
                setEditError("");
                setEditing("planning");
              } else {
                setPlanning({ ...planning, date: null, daypart: null });
                setError("");
              }
            }}
          >
            {en ? "Choose a new date" : "Nieuwe datum kiezen"}
          </button>
        </div>
      )}
    </>
  );

  return <BookingShell
    open={open}
    onOpenChange={next => { if (!next && !busy) onClose(); }}
    lang={lang}
    sectionId="perilex-aanvraag"
    sectionLabel={en ? 'Perilex request' : 'Perilex-aanvraag'}
    title={done ? (en ? 'Request received' : 'Aanvraag ontvangen') : (en ? 'Perilex / cooker connection' : 'Perilex / kookaansluiting')}
    subtitle={done ? (en ? 'We will contact you' : 'We nemen contact op') : (en ? `Step ${step} of ${steps.length}` : `Stap ${step} van ${steps.length}`)}
    steps={steps}
    step={step}
    done={done}
    busy={busy}
    status={displayStatus}
    statusNote={
      previewStandard
        ? en
          ? "with a suitable connection"
          : "bij geschikte aansluiting"
        : undefined
    }
    submitNote={
      step === 5
        ? en
          ? "This is a request. We will confirm your appointment as soon as possible."
          : "Dit is een aanvraag. We bevestigen je afspraak zo snel mogelijk."
        : undefined
    }
    ctaLabel={ctaLabels[step - 1]}
    blockedLabel={intakeBlocked ? (en ? 'Answer the question first' : 'Beantwoord eerst de vraag') : undefined}
    formId="perilex-booking-form"
    contentRef={content}
    headingRef={heading}
    widgetRef={widget}
    onBack={() => { if (editing) reject(openChangeText); else move(step - 1); }}
    doneFooter={<Button type="button" size="xl" className="w-full" onClick={onClose}>{en ? 'Back to page' : 'Terug naar pagina'}</Button>}
  >
    {done ? <div className="mx-auto max-w-xl py-6 sm:py-12" role="status">
      <CheckCircle2 className="mb-5 size-12 text-primary" />
      <h2 tabIndex={-1} ref={heading} className="text-2xl font-bold outline-none">{en ? 'Request received' : 'Aanvraag ontvangen'}</h2>
      <p className="mt-4 leading-relaxed text-muted-foreground">{service.successCopy({ packageId: 'perilex', optionIds: [], photoRoute: 'photo', photoCount: items.filter(item => item.status === 'uploaded').length }, lang)}</p>
      <div className="mt-7 grid gap-3 sm:grid-cols-2">
        <Button asChild size="xl" variant="whatsapp" className="h-auto min-h-12 whitespace-normal py-3">
          <a href={whatsappHref(en ? 'Hi VoltFix, about my Perilex request.' : 'Hallo VoltFix, over mijn Perilex-aanvraag.')} target="_blank" rel="noopener noreferrer">
            <WhatsAppIcon className="size-5" ariaLabel="WhatsApp" />{en ? 'Open WhatsApp' : 'Open WhatsApp'}
          </a>
        </Button>
        <Button asChild size="xl" variant="outline" className="h-auto min-h-12 whitespace-normal py-3"><a href={telHref}><Phone />{en ? 'Call VoltFix' : 'Bel VoltFix'}</a></Button>
      </div>
    </div> : <form id="perilex-booking-form" onSubmit={submit} aria-busy={busy} onClickCapture={meting.contactKlik}>
      <fieldset disabled={busy} className="min-w-0 space-y-4">
        <legend className="sr-only">{steps[step - 1]}</legend>
        <h2 ref={heading} tabIndex={-1} className="text-xl font-bold outline-none"><span className="sr-only">{en ? `Step ${step} of ${steps.length}: ` : `Stap ${step} van ${steps.length}: `}</span>{steps[step - 1]}</h2>
        <input name="website" tabIndex={-1} autoComplete="off" value={fields.hp} onChange={e => setField('hp', e.target.value)} className="hidden" aria-hidden="true" />

        {step === 1 && intakeFields}

        {step === 2 && <PerilexAttachmentsStep
          lang={lang}
          route={result.route ?? null}
          intent={answers.intent ?? null}
          items={items}
          addFiles={addFiles}
          removeItem={removeItem}
          retryItem={retryItem}
          setCategory={setItemCategory}
          later={later}
          setLater={setLater}
          issue={uploadIssue}
        />}

        {step === 3 && (
          <div className="grid min-w-0 gap-3">
            <AddressFields
              lang={lang}
              fields={fields}
              setField={setField}
              onLookup={lookupCity}
              lookup={lookup}
              confirmed={confirmedAddress}
            />
            {planningFields}
          </div>
        )}

        {step === 4 && <ContactStep lang={lang} values={fields} setField={setField} note={customerNote} setNote={setCustomerNote} notePlaceholder={notePlaceholder} issue={contactProblem} attempt={attempt} />}

        {step === 5 && <>
          <p className="text-sm leading-snug text-muted-foreground">{en ? 'Check your details, tick the consent box at the bottom and complete your request.' : 'Controleer je gegevens, vink onderaan de toestemming aan en rond je aanvraag af.'}</p>
          <dl className="min-w-0 divide-y divide-border">
            <SummaryRow
              lang={lang}
              label={en ? 'Your situation' : 'Je situatie'}
              value={perilexAnswersSummary(answers, lang)}
              editLabel={en ? 'Change situation' : 'Situatie wijzigen'}
              open={editing === 'intake'}
              onEdit={() => openEditor('intake')}
              onSave={() => saveEditor('intake')}
              onCancel={() => cancelEditor('intake')}
              buttonRef={editRefs.intake}
              error={editing === 'intake' ? editError : ''}
            >
              {intakeFields}
            </SummaryRow>
            <SummaryRow
              lang={lang}
              label={en ? 'Photo' : 'Foto'}
              value={photoRoute === 'photo' ? `${items.filter(item => item.status === 'uploaded').length}/${items.length} ${en ? 'file(s) saved' : 'bestand(en) opgeslagen'}` : photoRoute === 'later' ? (en ? 'Files later' : 'Bestanden later') : (en ? 'No files' : 'Geen bestanden')}
              editLabel={en ? 'Change photo' : 'Foto wijzigen'}
              open={editing === 'photo'}
              onEdit={() => openEditor('photo')}
              onSave={() => saveEditor('photo')}
              onCancel={() => cancelEditor('photo')}
              buttonRef={editRefs.photo}
              error={editing === 'photo' ? editError : ''}
            >
              <PerilexAttachmentsStep
                lang={lang}
                route={result.route ?? null}
                intent={answers.intent ?? null}
                items={items}
                addFiles={addFiles}
                removeItem={removeItem}
                retryItem={retryItem}
                setCategory={setItemCategory}
                later={later}
                setLater={setLater}
                issue={uploadIssue}
              />
            </SummaryRow>
            <SummaryRow
              lang={lang}
              label={en ? 'Address' : 'Adres'}
              value={`${fields.street} ${fields.houseNumber}, ${fields.postalCode} ${fields.city}`.trim()}
              editLabel={en ? 'Change address' : 'Adres wijzigen'}
              open={editing === 'address'}
              onEdit={() => openEditor('address')}
              onSave={() => saveEditor('address')}
              onCancel={() => cancelEditor('address')}
              buttonRef={editRefs.address}
              error={editing === 'address' ? editError : ''}
            >
              <AddressFields lang={lang} fields={fields} setField={setField} onLookup={lookupCity} lookup={lookup} confirmed={confirmedAddress} />
            </SummaryRow>
            <SummaryRow
              lang={lang}
              label={en ? 'Preferred time' : 'Voorkeursmoment'}
              value={normalAsap ? asapText : planningSummary(planning, purpose, lang)}
              editLabel={en ? 'Change preferred time' : 'Voorkeursmoment wijzigen'}
              open={editing === 'planning'}
              onEdit={() => openEditor('planning')}
              onSave={() => saveEditor('planning')}
              onCancel={() => cancelEditor('planning')}
              buttonRef={editRefs.planning}
              error={editing === 'planning' ? editError : ''}
            >
              {planningFields}
            </SummaryRow>
            <SummaryRow
              lang={lang}
              label={en ? 'Details' : 'Gegevens'}
              value={`${fields.name} · ${fields.phone}${fields.email ? ` · ${fields.email}` : ''}`}
              editLabel={en ? 'Change details' : 'Gegevens wijzigen'}
              open={editing === 'contact'}
              onEdit={() => openEditor('contact')}
              onSave={() => saveEditor('contact')}
              onCancel={() => cancelEditor('contact')}
              buttonRef={editRefs.contact}
              error={editing === 'contact' ? editError : ''}
            >
              <ContactStep lang={lang} values={fields} setField={setField} note={customerNote} setNote={setCustomerNote} notePlaceholder={notePlaceholder} issue={contactProblem} attempt={attempt} />
            </SummaryRow>
          </dl>

          <div data-testid="perilex-price-summary" className="rounded-lg border border-border bg-muted/40 p-4">
            <p className="text-sm font-semibold">{en ? 'Price' : 'Prijs'}</p>
            <p className="mt-1 text-lg font-bold text-primary">{displayStatus}</p>
            {result.subjectToAvailability && <p className="mt-1 text-sm text-muted-foreground">{en ? perilexAvailabilityNote.en : perilexAvailabilityNote.nl}</p>}
            {result.deductible && <p className="mt-1 text-sm text-muted-foreground">{en ? perilexDeductibleNote.en : perilexDeductibleNote.nl}</p>}
            {/* Bedrag staat al in `displayStatus`; niet herhalen. */}
            {result.priceStatus === 'fixed' && result.priceRuleId !== 'site_survey' && <p className="mt-1 text-sm text-muted-foreground">{perilexConnectionTerms[en ? 'en' : 'nl']}</p>}
          </div>

          <label className={`mt-4 grid min-h-12 scroll-mb-40 cursor-pointer grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-lg text-sm ${consentMissing && !consent ? 'border-2 border-destructive bg-destructive/5 p-3' : ''}`}>
            <input
              ref={consentRef}
              type="checkbox"
              checked={consent}
              onChange={event => { setConsent(event.target.checked); if (event.target.checked) setConsentMissing(false); }}
              aria-invalid={consentMissing && !consent ? true : undefined}
              aria-describedby={consentMissing && !consent ? 'perilex-consent-error' : undefined}
              className="size-5 shrink-0 accent-primary"
            />
            <span className="min-w-0 leading-snug">{en ? 'VoltFix may contact me about this request.' : 'VoltFix mag contact met me opnemen over deze aanvraag.'}</span>
          </label>
          {consentMissing && !consent && <p id="perilex-consent-error" role="alert" className="text-sm font-semibold text-destructive-ink">{en ? 'Confirm your consent to continue.' : 'Bevestig je toestemming om verder te gaan.'}</p>}
        </>}

        <BookingError key={attempt} message={error} />
      </fieldset>
    </form>}
  </BookingShell>;
}
