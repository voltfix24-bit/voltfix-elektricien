import { useEffect, useRef, useState } from 'react'
import { useServerFn } from '@tanstack/react-start'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Camera, Check, MessageCircle, NotebookPen, Pencil, Phone, Send, UserRoundCog, X } from 'lucide-react'
import { toast } from 'sonner'
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from '@/components/ui/drawer'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { addLeadNote, addLeadPhotos, cancelLead, createLeadUploadUrl, dispatchLead, getLeadDetail, listContractors, markFirstContact, reassignLead, recordNoAnswer, releaseLead, removeLeadPhoto, retryLeadMessages, setLeadOutcome, setLeadSchedule, setNextStep, updateLead, closeReviewWithoutReview } from '@/lib/admin.functions'
import { QUOTE_KIND_LABEL, payableOptions, readQuote } from '@/lib/lead-quote'
import { extractDatePreference } from '@/lib/date-preference'
import { dayOptions, isPlannedLead, scheduleText, slotOptions } from '@/lib/lead-schedule'
import { OUTCOME_DOT, OUTCOME_LABEL, canSetOutcome, isOutcome } from '@/lib/lead-outcome'
import { OutcomePicker } from './outcome-picker'
import { FollowUp } from './follow-up'
import type { StepKind } from '@/lib/follow-up'
import { uploadLeadPhotosDirect } from '@/lib/lead-image'
import { durationText, escalationMinutes, isEmergencyLead, leadUrgency, openSinceText, urgencyLine } from '@/lib/lead-overdue'
import { WhatsAppButton } from './whatsapp-button'
import { AdClickLink } from './ad-click-link'
import { Link } from '@tanstack/react-router'
import { LeadQualification } from './lead-qualification'

import { PerilexAssessmentPanel } from './perilex-assessment-panel'
import { LeadGone } from '@/components/admin/list-ui'
import { euro } from '@/components/admin/admin-nav'
import { euroInputToCents } from '@/lib/lead-price-input'
import { BOOKING_CHECK_LABEL, needsBookingCheck } from '@/lib/booking-check'

const QUOTE_REF = /^quote:([0-9a-f-]{36})$/i

/** Interne beoordeling alleen tonen bij een Perilex-aanvraag met een bronaanvraag. */
function perilexQuoteId(lead: any): string | null {
  const match = QUOTE_REF.exec(String(lead?.external_ref ?? ''))
  if (!match) return null
  const service = String(lead?.booking_service ?? lead?.service_id ?? lead?.job_type ?? '').toLowerCase()
  return service.includes('perilex') ? match[1] : null
}

const STATUS_LABEL: Record<string, string> = { new: 'Open', dispatched: 'Doorgezet', claimed: 'Opgepakt', cancelled: 'Geannuleerd', spam_review: 'Spam-controle', blocked_spam: 'Spam geblokkeerd' }

const ACTION_LABEL: Record<string, string> = {
  created: 'Lead aangemaakt',
  dispatched: 'Naar Telegram gestuurd',
  dispatch_failed: 'Versturen naar Telegram mislukt',
  updated: 'Gegevens gewijzigd',
  photos_added: 'Foto’s toegevoegd',
  cancelled: 'Lead geannuleerd',
  note_added: 'Notitie toegevoegd',
  first_contact: 'Eerste contact gelegd',
  outcome_set: 'Afloop vastgelegd',
  outcome_changed: 'Afloop gewijzigd',
  no_answer: 'Geen antwoord',
  next_step_set: 'Vervolgstap gewijzigd',
  escalation_failed: 'Waarschuwen mislukt na 3 pogingen',
  schedule_set: 'Ingepland',
  schedule_changed: 'Plandatum gewijzigd',
  review_auto_closed: 'Automatisch afgesloten · geen review na 7 dagen',
  review_closed_manual: 'Afgesloten zonder review',
  contractor_declined: 'Afgewezen door monteur',
  declined_by_all: 'Door iedereen afgewezen',
}

/** Namen van de monteurs die deze klus in de groep hebben afgewezen. */
function declinedBy(timeline: Array<{ action: string; changes: any }> | undefined): string[] {
  const names = (timeline ?? [])
    .filter((entry) => entry.action === 'contractor_declined')
    .map((entry) => String(entry.changes?.by ?? '').trim())
    .filter(Boolean)
  return Array.from(new Set(names))
}

type EditField = 'customer_name' | 'customer_phone' | 'customer_email' | 'address' | 'city' | 'postal_code' | 'job_type' | 'description' | 'price_cents' | 'customer_price_cents' | 'pricing_note' | null

/**
 * Volledige detailweergave van één lead. Weet niets van drawers of routes:
 * de drawer (smal) en de tweekolommenweergave (breed) gebruiken dezelfde component.
 */
export function LeadDetail({ leadId, onClosed, showName = true }: { leadId: string | null; onClosed?: () => void; showName?: boolean }) {
  const queryClient = useQueryClient()
  const detail = useServerFn(getLeadDetail)
  const patch = useServerFn(updateLead)
  const send = useServerFn(dispatchLead)
  const cancel = useServerFn(cancelLead)
  const ticket = useServerFn(createLeadUploadUrl)
  const addPhotos = useServerFn(addLeadPhotos)
  const dropPhoto = useServerFn(removeLeadPhoto)
  const addNote = useServerFn(addLeadNote)
  const firstContact = useServerFn(markFirstContact)
  const camera = useRef<HTMLInputElement>(null)
  const [editing, setEditing] = useState<EditField>(null)
  const [value, setValue] = useState('')
  const [noteOpen, setNoteOpen] = useState(false)
  const [noteText, setNoteText] = useState('')
  const [moveOpen, setMoveOpen] = useState(false)
  const [moveTo, setMoveTo] = useState('')
  // Geen voorselectie: terugbetalen of afboeken is een bewuste keuze per geval.
  const [moveRefund, setMoveRefund] = useState<'refund' | 'writeoff' | null>(null)
  const [moveCharge, setMoveCharge] = useState(true)
  const [moveReason, setMoveReason] = useState('')
  const [releaseOpen, setReleaseOpen] = useState(false)
  const [releaseRefund, setReleaseRefund] = useState<'refund' | 'writeoff' | null>(null)
  const [releaseReason, setReleaseReason] = useState('')
  const reassign = useServerFn(reassignLead)
  const release = useServerFn(releaseLead)
  const retryMessages = useServerFn(retryLeadMessages)
  const contractorList = useServerFn(listContractors)
  const saveOutcome = useServerFn(setLeadOutcome)
  const noAnswer = useServerFn(recordNoAnswer)
  const saveStep = useServerFn(setNextStep)
  const saveSchedule = useServerFn(setLeadSchedule)
  const closeReview = useServerFn(closeReviewWithoutReview)
  const [changeOutcome, setChangeOutcome] = useState(false)

  const query = useQuery({
    queryKey: ['admin', 'lead', leadId],
    queryFn: () => detail({ data: { leadId: leadId! } }),
    enabled: Boolean(leadId),
  })
  useEffect(() => {
    setEditing(null); setNoteOpen(false); setNoteText('')
    setMoveOpen(false); setMoveTo(''); setMoveReason(''); setMoveRefund(null); setMoveCharge(true)
    setReleaseOpen(false); setReleaseRefund(null); setReleaseReason('')
  }, [leadId])

  const contractorsQuery = useQuery({
    queryKey: ['admin', 'contractors', 'reassign'],
    queryFn: () => contractorList(),
    enabled: moveOpen || releaseOpen,
  })

  const lead: any = query.data?.lead
  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['admin', 'leads'] })
    queryClient.invalidateQueries({ queryKey: ['admin', 'lead', leadId] })
  }

  const saveField = useMutation({
    mutationFn: (changes: Record<string, unknown>) => {
      if (!leadId) throw new Error('Geen lead geselecteerd.')
      return patch({ data: { leadId, changes: changes as any } })
    },
    onSuccess: () => { setEditing(null); toast.success('Opgeslagen.'); invalidate() },
    onError: (error: Error) => toast.error(error.message || 'Opslaan mislukt.'),
  })
  const dispatchMut = useMutation({
    mutationFn: (confirmBookingChecked: boolean) => send({ data: { leadId: leadId!, confirmBookingChecked } }),
    onSuccess: () => { toast.success('Naar Telegram verstuurd.'); invalidate() },
    onError: () => toast.error('Versturen mislukt.'),
  })
  const cancelMut = useMutation({
    mutationFn: () => cancel({ data: { leadId: leadId! } }),
    onSuccess: () => { toast.success('Lead geannuleerd.'); invalidate(); onClosed?.() },
    onError: () => toast.error('Annuleren mislukt.'),
  })
  const photoMut = useMutation({
    mutationFn: async (files: File[]) => {
      const paths = await uploadLeadPhotosDirect(files, ticket)
      return addPhotos({ data: { leadId: leadId!, paths: paths as [string, ...string[]] } })
    },
    onSuccess: () => { toast.success('Foto’s toegevoegd.'); invalidate() },
    onError: () => toast.error('Foto toevoegen mislukt.'),
  })
  const photoDeleteMut = useMutation({
    mutationFn: (path: string) => dropPhoto({ data: { leadId: leadId!, path } }),
    onSuccess: () => { toast.success('Foto verwijderd.'); invalidate() },
    onError: () => toast.error('Foto verwijderen mislukt.'),
  })
  const noteMut = useMutation({
    mutationFn: () => addNote({ data: { leadId: leadId!, note: noteText.trim() } }),
    onSuccess: () => { setNoteOpen(false); setNoteText(''); toast.success('Notitie toegevoegd.'); invalidate() },
    onError: () => toast.error('Notitie opslaan mislukt.'),
  })
  const outcomeMut = useMutation({
    mutationFn: (vars: { outcome: any; note?: string; override?: boolean; invoicedCents?: number | null }) =>
      saveOutcome({ data: { leadId: leadId!, outcome: vars.outcome, note: vars.note, override: vars.override ?? false, invoicedCents: vars.invoicedCents ?? null } }),
    onSuccess: () => { setChangeOutcome(false); toast.success('Afloop vastgelegd.'); invalidate() },
    onError: (error: any) => toast.error(error?.message ?? 'Afloop vastleggen mislukt.'),
  })
  const scheduleMut = useMutation({
    mutationFn: (vars: { day: string; slot: string }) => saveSchedule({ data: { leadId: leadId!, day: vars.day, slot: vars.slot } }),
    onSuccess: () => { toast.success('Plandatum opgeslagen.'); invalidate() },
    onError: (error: any) => toast.error(error?.message ?? 'Plandatum opslaan mislukt.'),
  })
  const closeReviewMut = useMutation({
    mutationFn: () => closeReview({ data: { leadId: leadId! } }),
    onSuccess: () => { toast.success('Afgesloten zonder review.'); invalidate() },
    onError: () => toast.error('Afsluiten mislukt.'),
  })
  const noAnswerMut = useMutation({
    mutationFn: () => noAnswer({ data: { leadId: leadId! } }),
    onSuccess: () => { toast.success('Poging genoteerd.'); invalidate() },
    onError: () => toast.error('Poging noteren mislukt.'),
  })
  const stepMut = useMutation({
    mutationFn: (vars: { kind: StepKind | null; at: string | null }) =>
      saveStep({ data: { leadId: leadId!, kind: vars.kind, at: vars.at } }),
    onSuccess: () => invalidate(),
    onError: () => toast.error('Vervolgstap opslaan mislukt.'),
  })
  const moveMut = useMutation({
    mutationFn: () => reassign({
      data: {
        leadId: leadId!,
        toContractorId: moveTo,
        expectedOwnerId: (lead?.claimed_by ?? null) as string | null,
        refundPrevious: moveRefund === 'refund',
        chargeNew: moveCharge,
        reason: moveReason.trim() || undefined,
      },
    }),
    onSuccess: (result: any) => {
      setMoveOpen(false); setMoveTo(''); setMoveReason(''); setMoveRefund(null)
      toast.success('Lead overgedragen.')
      if (!result?.delivered) toast.warning('Privébericht niet bezorgd — de monteur moet de bot starten.')
      if (result?.previousOwnerNotified === false) toast.warning('Vorige monteur niet gewaarschuwd — bel hem even.')
      if (result?.groupMessageUpdated === false) toast.warning('Groepsbericht niet bijgewerkt — probeer opnieuw.')
      queryClient.invalidateQueries({ queryKey: ['admin', 'contractors'] })
      invalidate()
    },
    onError: (error: any) => toast.error(error?.message ?? 'Overdragen mislukt.'),
  })
  const releaseMut = useMutation({
    mutationFn: () => release({
      data: {
        leadId: leadId!,
        expectedOwnerId: lead?.claimed_by as string,
        refundPrevious: releaseRefund === 'refund',
        reason: releaseReason.trim() || undefined,
      },
    }),
    onSuccess: (result: any) => {
      setReleaseOpen(false); setReleaseRefund(null); setReleaseReason('')
      toast.success('Toewijzing opgeheven — de klus staat weer open.')
      if (result?.previousOwnerNotified === false) toast.warning('Vorige monteur niet gewaarschuwd — bel hem even.')
      if (result?.groupMessageUpdated === false) toast.warning('Groepsbericht niet bijgewerkt — probeer opnieuw.')
      queryClient.invalidateQueries({ queryKey: ['admin', 'contractors'] })
      invalidate()
    },
    onError: (error: any) => toast.error(error?.message ?? 'Toewijzing opheffen mislukt.'),
  })
  const retryMut = useMutation({
    mutationFn: () => retryMessages({ data: { leadId: leadId! } }),
    onSuccess: (result: any) => {
      if (result?.groupMessageUpdated && result?.delivered) toast.success('Berichten zijn alsnog verstuurd.')
      else toast.warning('Nog niet gelukt — probeer het later opnieuw.')
      invalidate()
    },
    onError: () => toast.error('Opnieuw proberen mislukt.'),
  })


  function startEdit(field: Exclude<EditField, null>, current: string | null) {
    setEditing(field)
    setValue(current ?? '')
  }

  const phoneHref = lead ? `tel:${String(lead.customer_phone).replace(/[^+\d]/g, '')}` : '#'


  // De teller van het WhatsApp-venster loopt in minuten; elke 60 seconden opnieuw rekenen.
  const [tick, setTick] = useState(() => Date.now())
  useEffect(() => {
    const timer = setInterval(() => setTick(Date.now()), 60_000)
    return () => clearInterval(timer)
  }, [])

  const now = tick
  const urgent = lead ? isEmergencyLead(lead) : false
  const urgency = lead ? leadUrgency(lead, now) : 'none'
  const headerLine = lead ? (urgencyLine(lead, now) ?? openSinceText(lead, now)) : ''

  const contact = useMutation({
    mutationFn: (channel: 'call' | 'whatsapp') => firstContact({ data: { leadId: leadId!, channel } }) as Promise<{ marked: boolean }>,
    onSuccess: (result) => { if (result.marked) invalidate() },
    onError: () => undefined,
  })

  if (!leadId) return null
  const checkBooking = needsBookingCheck(lead?.description)

  return (
    <div className="min-w-0">
      {query.isLoading && <p role="status">Gegevens laden…</p>}
      {query.error && <p role="alert" className="text-destructive">Ophalen mislukt. Sluit en probeer opnieuw.</p>}
      {!query.isLoading && !query.error && !lead && <LeadGone />}

      {lead && (
        <div className="space-y-5">
          <header className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
            <div className="min-w-0">
              {showName && (
                <h2 className="line-clamp-2 text-[20px] font-extrabold tracking-[-0.02em] sm:text-[22px]">
                  {!lead.customer_name || /^onbekend$/i.test(String(lead.customer_name).trim())
                    ? lead.address || lead.city || 'Zonder naam'
                    : lead.customer_name}
                </h2>
              )}
              {lead.ref_number && <p className="mt-1 text-[12.5px] font-bold tabular-nums text-muted-foreground">Opvolgnummer #{lead.ref_number} · <Link to="/admin/offertes" search={{ ref: lead.ref_number }} className="underline">Offerte maken</Link></p>}
              {/* Twee regels maximaal: straat op één regel, postcode en plaats eronder. */}
              {lead.address && <p className="mt-0.5 truncate text-[13px] text-muted-foreground" title={lead.address}>{lead.address}</p>}
              {[lead.postal_code, lead.city].filter(Boolean).length > 0 && (
                <p className="truncate text-[13px] text-muted-foreground">{[lead.postal_code, lead.city].filter(Boolean).join(' ')}</p>
              )}
              <p className={`mt-1 text-[13px] font-bold tabular-nums ${urgency === 'escalated' || urgency === 'emergency' ? 'text-destructive' : urgency === 'failed' ? 'text-warning' : 'text-muted-foreground'}`}>{headerLine}</p>
            </div>
            <div className="flex shrink-0 items-start gap-2">
              <Button asChild variant="call" className="min-h-11 rounded-lg" onClick={() => contact.mutate('call')}>
                <a href={phoneHref}><Phone className="size-5" /> Bellen</a>
              </Button>
              <WhatsAppButton lead={lead} onOpen={() => contact.mutate('whatsapp')} />
            </div>
          </header>

          <div className="flex flex-wrap gap-2">
            <Badge variant={lead.status === 'claimed' ? 'default' : 'secondary'}>{STATUS_LABEL[lead.status] ?? lead.status}</Badge>
            {checkBooking && <Badge variant="warning">{BOOKING_CHECK_LABEL}</Badge>}
            {urgent && <Badge variant="destructive">Storing / spoed</Badge>}
            {lead.duplicate_of_id && <Badge variant="outline">Mogelijk dubbel</Badge>}
            {lead.contractors?.name && <Badge variant="outline">{lead.contractors.name}</Badge>}
            {/* Kwam deze aanvraag uit een advertentie? Alleen hard vast te
                stellen aan het klik-id dat Google aan de klik hangt. */}
            {lead.gclid || lead.gbraid || lead.wbraid ? (
              <Badge variant="outline">Uit advertentie (Google Ads)</Badge>
            ) : (
              <Badge variant="outline">Geen advertentieklik</Badge>
            )}
          </div>

          <LeadQualification lead={lead as any} />

          <AdClickLink lead={lead} />



          {/* Eigenaar bovenaan: dit is de eerste vraag bij elke klus. */}
          <div className="space-y-2 rounded-xl border border-border bg-card p-[15px]">
            <p className="text-[13px] text-muted-foreground">
              Monteur: <span className="font-bold text-foreground">{lead.contractors?.name ?? 'nog niemand'}</span> · leadprijs {euro(lead.price_cents)}
            </p>
            {/* Wie wil deze klus niet? Staan ze er allemaal, dan klopt er iets
                niet aan de prijs of het werk. */}
            {declinedBy(query.data?.timeline).length > 0 && (
              <p className="text-[13px] text-muted-foreground">
                Afgewezen door: <span className="font-bold text-foreground">{declinedBy(query.data?.timeline).join(', ')}</span>
                {(query.data?.timeline ?? []).some((entry: any) => entry.action === 'declined_by_all') && (
                  <span className="font-bold text-destructive"> · door iedereen afgewezen</span>
                )}
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              {lead.claimed_by ? (
                <>
                  <Button variant="outline" className="min-h-11 rounded-lg" aria-expanded={moveOpen} onClick={() => { setReleaseOpen(false); setMoveOpen((open) => !open) }}>
                    <UserRoundCog className="size-4" /> Overdragen
                  </Button>
                  <Button variant="outline" className="min-h-11 rounded-lg" aria-expanded={releaseOpen} onClick={() => { setMoveOpen(false); setReleaseOpen((open) => !open) }}>
                    <X className="size-4" /> Toewijzing opheffen
                  </Button>
                </>
              ) : (
                <Button className="min-h-11 rounded-lg" aria-expanded={moveOpen} onClick={() => { setReleaseOpen(false); setMoveOpen((open) => !open) }}>
                  <UserRoundCog className="size-4" /> Toewijzen aan monteur
                </Button>
              )}
            </div>
            {(query.data?.privateDelivery && query.data.privateDelivery.status !== 'sent') ||
            (query.data?.deliveries ?? []).some((d: any) => d.status === 'failed') ? (
              <div className="space-y-2 rounded-lg border border-destructive/40 bg-destructive/5 p-3">
                <p className="text-[13px] font-semibold text-destructive">
                  Een bericht is niet aangekomen: de monteur heeft de klantgegevens mogelijk niet, of de groep toont nog een knop die er niet hoort.
                </p>
                <Button variant="outline" className="min-h-11 rounded-lg" disabled={retryMut.isPending} onClick={() => retryMut.mutate()}>
                  {retryMut.isPending ? 'Bezig…' : 'Opnieuw versturen'}
                </Button>
              </div>
            ) : null}
          </div>

          {/* Het keuzepaneel hoort direct onder de knop: anders lijkt de knop
              op mobiel niets te doen, omdat het paneel buiten beeld opent. */}
          {moveOpen && (
            <div className="space-y-3 rounded-xl border border-border bg-card p-[15px]">
              <p className="text-[13px] text-muted-foreground">
                Nu op: <span className="font-bold text-foreground">{lead.contractors?.name ?? 'niemand'}</span> · leadprijs {euro(lead.price_cents)}
              </p>
              <div className="space-y-2">
                <Label htmlFor="move-to" className="text-[11.5px] font-bold uppercase tracking-[0.04em] text-muted-foreground">Nieuwe ZZP&apos;er</Label>
                <select
                  id="move-to"
                  value={moveTo}
                  onChange={(event) => setMoveTo(event.target.value)}
                  className="h-12 w-full rounded-lg border border-input bg-card px-3 text-[14px]"
                >
                  <option value="">{contractorsQuery.isLoading ? 'Monteurs laden…' : 'Kies een ZZP\u2019er'}</option>
                  {((contractorsQuery.data ?? []) as any[])
                    .filter((contractor) => contractor.id !== lead.claimed_by)
                    .map((contractor) => (
                      <option
                        key={contractor.id}
                        value={contractor.id}
                        disabled={!contractor.is_active || Number(contractor.balance_cents ?? 0) < Number(lead.price_cents ?? 0)}
                      >
                        {contractor.name}
                        {contractor.is_active ? '' : ' — inactief'}
                        {contractor.is_active && Number(contractor.balance_cents ?? 0) < Number(lead.price_cents ?? 0)
                          ? ` — saldo ${euro(Number(contractor.balance_cents ?? 0))}, ${euro(Number(lead.price_cents ?? 0) - Number(contractor.balance_cents ?? 0))} tekort`
                          : ''}
                      </option>
                    ))}
                </select>
                {contractorsQuery.isError && (
                  <p className="text-[13px] text-destructive">De lijst met monteurs kon niet worden geladen. Probeer het opnieuw.</p>
                )}
              </div>
              {lead.claimed_by && (
                <fieldset className="space-y-2 rounded-lg border border-border p-3">
                  <legend className="px-1 text-[11.5px] font-bold uppercase tracking-[0.04em] text-muted-foreground">Vorige monteur (verplichte keuze)</legend>
                  <label className="flex items-center gap-2 text-[14px] font-semibold">
                    <input type="radio" name="move-refund" className="size-5" checked={moveRefund === 'refund'} onChange={() => setMoveRefund('refund')} />
                    {euro(lead.price_cents)} terugbetalen aan {lead.contractors?.name ?? 'de vorige monteur'}
                  </label>
                  <label className="flex items-center gap-2 text-[14px] font-semibold">
                    <input type="radio" name="move-refund" className="size-5" checked={moveRefund === 'writeoff'} onChange={() => setMoveRefund('writeoff')} />
                    Niet terugbetalen (afboeken)
                  </label>
                </fieldset>
              )}
              <label className="flex items-center gap-2 text-[14px] font-semibold">
                <input type="checkbox" className="size-5" checked={moveCharge} onChange={(event) => setMoveCharge(event.target.checked)} />
                {euro(lead.price_cents)} van het saldo van de nieuwe ZZP&apos;er
              </label>
              <div className="space-y-2">
                <Label htmlFor="move-reason" className="text-[11.5px] font-bold uppercase tracking-[0.04em] text-muted-foreground">Reden (komt in de tijdlijn)</Label>
                <Input id="move-reason" className="text-base" placeholder="Bijv. eerste storing liep uit" value={moveReason} onChange={(event) => setMoveReason(event.target.value)} />
              </div>
              <div className="flex flex-wrap gap-2">
                <Button className="min-h-11 rounded-lg" disabled={!moveTo || (Boolean(lead.claimed_by) && moveRefund === null) || moveMut.isPending} onClick={() => moveMut.mutate()}><Check className="size-4" /> {lead.claimed_by ? 'Overdragen' : 'Toewijzen'}</Button>
                <Button variant="ghost" className="min-h-11 rounded-lg" onClick={() => setMoveOpen(false)}>Annuleren</Button>
              </div>
              {lead.claimed_by && moveRefund === null && (
                <p className="text-[13px] text-muted-foreground">Kies eerst wat er met het bedrag van de vorige monteur gebeurt.</p>
              )}
            </div>
          )}
          {releaseOpen && lead.claimed_by && (
            <div className="space-y-3 rounded-xl border border-border bg-card p-[15px]">
              <p className="text-[13px] text-muted-foreground">
                De klus komt terug op de lijst en de knop in de groep wordt weer actief. Nu op: <span className="font-bold text-foreground">{lead.contractors?.name}</span>.
              </p>
              <fieldset className="space-y-2 rounded-lg border border-border p-3">
                <legend className="px-1 text-[11.5px] font-bold uppercase tracking-[0.04em] text-muted-foreground">Vorige monteur (verplichte keuze)</legend>
                <label className="flex items-center gap-2 text-[14px] font-semibold">
                  <input type="radio" name="release-refund" className="size-5" checked={releaseRefund === 'refund'} onChange={() => setReleaseRefund('refund')} />
                  {euro(lead.price_cents)} terugbetalen aan {lead.contractors?.name}
                </label>
                <label className="flex items-center gap-2 text-[14px] font-semibold">
                  <input type="radio" name="release-refund" className="size-5" checked={releaseRefund === 'writeoff'} onChange={() => setReleaseRefund('writeoff')} />
                  Niet terugbetalen (afboeken)
                </label>
              </fieldset>
              <div className="space-y-2">
                <Label htmlFor="release-reason" className="text-[11.5px] font-bold uppercase tracking-[0.04em] text-muted-foreground">Reden (komt in de tijdlijn)</Label>
                <Input id="release-reason" className="text-base" placeholder="Bijv. monteur ziek gemeld" value={releaseReason} onChange={(event) => setReleaseReason(event.target.value)} />
              </div>
              <div className="flex flex-wrap gap-2">
                <Button className="min-h-11 rounded-lg" disabled={releaseRefund === null || releaseMut.isPending} onClick={() => releaseMut.mutate()}><Check className="size-4" /> Toewijzing opheffen</Button>
                <Button variant="ghost" className="min-h-11 rounded-lg" onClick={() => setReleaseOpen(false)}>Annuleren</Button>
              </div>
            </div>
          )}

          <dl className="grid gap-px overflow-hidden rounded-xl border border-border bg-border [grid-template-columns:repeat(auto-fit,minmax(220px,1fr))]">
            <Cell label="Naam" field="customer_name" current={lead.customer_name} {...{ editing, setEditing, startEdit, value, setValue, saveField }} />
            <Cell label="Telefoon" field="customer_phone" current={lead.customer_phone} {...{ editing, setEditing, startEdit, value, setValue, saveField }} />
            <Cell label="E-mail" field="customer_email" current={lead.customer_email} {...{ editing, setEditing, startEdit, value, setValue, saveField }} />
            <Cell label="Klus" field="job_type" current={lead.job_type} {...{ editing, setEditing, startEdit, value, setValue, saveField }} />
            <Cell label="Adres" field="address" current={lead.address} {...{ editing, setEditing, startEdit, value, setValue, saveField }} />
            <Cell label="Postcode" field="postal_code" current={lead.postal_code} {...{ editing, setEditing, startEdit, value, setValue, saveField }} />
            <Cell label="Plaats" field="city" current={lead.city} {...{ editing, setEditing, startEdit, value, setValue, saveField }} />
            <DetailCell label="Open sinds" value={openSinceText(lead, now).replace('open sinds ', '')} numeric />
            <DetailCell label="Escalatietermijn" value={durationText(escalationMinutes(lead))} numeric />
            {isOutcome(lead.outcome) && (
              <DetailCell
                label="Afloop"
                value={`${OUTCOME_LABEL[lead.outcome as 'done']}${lead.outcome_at ? ` · ${new Date(lead.outcome_at).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short' })}` : ''}`}
              />
            )}
            {/* Wens en afspraak staan bewust onder elkaar: zo zie je of je het haalt. */}
            <DetailCell label="Klant wil" value={extractDatePreference(lead.description) ?? 'Geen voorkeur doorgegeven'} />
            <DetailCell
              label="Afgesproken"
              value={lead.scheduled_at ? scheduleText(lead.scheduled_at) : 'Nog geen afspraak'}
              numeric={Boolean(lead.scheduled_at)}
            />
            <Cell label="Leadprijs (kosten monteur)" field="price_cents" current={String(lead.price_cents / 100)} money disabled={Boolean(lead.claimed_by)} {...{ editing, setEditing, startEdit, value, setValue, saveField }} />
            <Cell label="Afgesproken prijs klant" field="customer_price_cents" current={lead.customer_price_cents == null ? null : String(lead.customer_price_cents / 100)} money {...{ editing, setEditing, startEdit, value, setValue, saveField }} />
            <Cell label="Tariefafspraak klant" field="pricing_note" current={lead.pricing_note ?? lead.agreed_price_details} {...{ editing, setEditing, startEdit, value, setValue, saveField }} />
            {(() => {
              // Klantprijs (offerte) staat bewust los van de leadprijs hierboven.
              const quote = readQuote(lead as any)
              if (!quote) return null
              return (
                <>
                  {quote.kind && <DetailCell label="Soort aanvraag" value={QUOTE_KIND_LABEL[quote.kind]} />}
                  {quote.packageName && (
                    <DetailCell
                      label="Pakket (klant)"
                      value={`${quote.packageName}${quote.basePriceCents !== null ? ` · ${euro(quote.basePriceCents)}` : ''}`}
                    />
                  )}
                  {payableOptions(quote.options).map((option) => (
                    <DetailCell key={option.label} label={`Optie · ${option.label}`} value={`+ ${euro(option.priceCents)}`} numeric />
                  ))}
                  {(lead as any).install_preference && (
                    <DetailCell label="Installatievoorkeur" value={String((lead as any).install_preference)} />
                  )}
                  <DetailCell label="Foto’s meegestuurd" value={`${((lead.image_urls ?? []) as string[]).length}`} numeric />
                </>
              )
            })()}
            {Number(lead.contact_attempts ?? 0) > 0 && (
              <DetailCell label="Pogingen" value={`${lead.contact_attempts} van 3`} numeric />
            )}
            {lead.outcome === 'done' && (
              <DetailCell label="Review" value={lead.reviewed_at ? `${lead.review_rating ?? '—'} sterren` : lead.review_closed_at ? 'Niet gegeven door klant' : 'Nog niet ontvangen'} />
            )}
            <Cell
              label={readQuote(lead as any) ? 'Klantnotitie' : 'Omschrijving'}
              field="description"
              current={lead.description}
              multiline
              {...{ editing, setEditing, startEdit, value, setValue, saveField }}
            />
          </dl>

          {(query.data?.proof || (query.data?.meterCabinetPhotoUrls ?? []).length > 0) && (
            <section>
              <h3 className="mb-2 text-[16px] font-extrabold tracking-[-0.015em]">Bewijs</h3>
              <div className="flex flex-wrap gap-3">
                {(query.data?.meterCabinetPhotoUrls ?? []).map((url: string) => <EvidenceTile key={url} url={url} label="Meterkast · door klant" />)}
                {query.data?.evidenceUrls?.before && <EvidenceTile url={query.data.evidenceUrls.before} label="Situatie vóór" />}
                {query.data?.proof?.before_skipped_reason && <div className="max-w-52 rounded-lg border border-border bg-muted/30 p-3 text-sm"><p className="font-bold">Situatie vóór · niet van toepassing</p><p className="mt-1 text-muted-foreground">{query.data.proof.before_skipped_reason}</p></div>}
                {query.data?.evidenceUrls?.result && <EvidenceTile url={query.data.evidenceUrls.result} label="Resultaat" />}
                {query.data?.evidenceUrls?.signature && query.data?.proof?.signed_at && <EvidenceTile url={query.data.evidenceUrls.signature} label={`Handtekening · ${new Date(query.data.proof.signed_at).toLocaleString('nl-NL', { dateStyle: 'short', timeStyle: 'short' })}`} />}
              </div>
            </section>
          )}

          <section>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-[16px] font-extrabold tracking-[-0.015em]">Foto’s</h3>
              <Button type="button" variant="outline" className="min-h-11 rounded-lg" disabled={photoMut.isPending} onClick={() => camera.current?.click()}><Camera className="size-5" /> Toevoegen</Button>
              <input ref={camera} type="file" accept="image/*" capture="environment" className="sr-only" onChange={(event) => { const files = Array.from(event.target.files ?? []); event.target.value = ''; if (files.length) photoMut.mutate(files.slice(0, 3)) }} />
            </div>
            {(query.data?.photoUrls ?? []).length === 0 && <p className="text-sm text-muted-foreground">Nog geen foto’s.</p>}
            <div className="flex flex-wrap gap-2">
              {(query.data?.photoUrls ?? []).map((url, index) => {
                const path = ((lead.image_urls ?? []) as string[])[index]
                return (
                  <div key={url} className="relative">
                    <a href={url} target="_blank" rel="noreferrer" className="block">
                      <img src={url} alt={`Foto ${index + 1} bij deze lead`} className="size-24 rounded-md border border-border object-cover" loading="lazy" />
                    </a>
                    {path && (
                      <Button
                        type="button" variant="secondary" size="icon"
                        className="absolute right-1 top-1 size-8"
                        disabled={photoDeleteMut.isPending}
                        aria-label={`Verwijder foto ${index + 1}`}
                        onClick={() => { if (confirm('Deze foto definitief verwijderen?')) photoDeleteMut.mutate(path) }}
                      >
                        <X className="size-4" />
                      </Button>
                    )}
                  </div>
                )
              })}
            </div>
          </section>

          {perilexQuoteId(lead) && (
            <PerilexAssessmentPanel quoteRequestId={perilexQuoteId(lead)!} phone={lead.customer_phone} />
          )}

          <section>
            <h3 className="mb-2 text-[16px] font-extrabold tracking-[-0.015em]">Tijdlijn</h3>
            <ol className="space-y-3 text-sm">
              {lead.escalated_at && (
                <li className="flex min-w-0 gap-3">
                  <span aria-hidden className="mt-[7px] size-2 shrink-0 rounded-full bg-destructive" />
                  <div className="min-w-0">
                    <p className="break-words font-bold">Beheerder gewaarschuwd — niemand claimde binnen {escalationMinutes(lead)} min</p>
                    <p className="text-[13px] text-muted-foreground">{new Date(lead.escalated_at).toLocaleString('nl-NL', { dateStyle: 'short', timeStyle: 'short' })}</p>
                  </div>
                </li>
              )}
              {(query.data?.timeline ?? []).map((entry: any) => (
                <li key={entry.id} className="flex min-w-0 gap-3">
                  <span
                    aria-hidden
                    className={`mt-[7px] size-2 shrink-0 rounded-full ${
                      isOutcome(entry.changes?.outcome)
                        ? OUTCOME_DOT[entry.changes.outcome as 'done']
                        : entry.action === 'escalation_failed'
                          ? 'bg-muted-foreground'
                          : 'bg-primary'
                    }`}
                  />
                  <div className="min-w-0">
                    <p className="break-words font-bold">
                      {ACTION_LABEL[entry.action] ?? entry.action}
                      {isOutcome(entry.changes?.outcome) ? ` — ${OUTCOME_LABEL[entry.changes.outcome as 'done']}` : ''}
                    </p>
                    {isOutcome(entry.changes?.outcome) && entry.changes?.note && (
                      <p className="break-words text-[13px] text-muted-foreground">{entry.changes.note}</p>
                    )}
                    {(entry.action === 'schedule_set' || entry.action === 'schedule_changed') && (
                      <p className="break-words text-[13px] text-muted-foreground">
                        {entry.changes?.from ? `${entry.changes.from} → ${entry.changes?.to}` : entry.changes?.to}
                        {entry.changes?.by ? ` · door ${entry.changes.by}` : ''}
                      </p>
                    )}
                    {entry.action === 'note_added' && entry.changes?.note && (
                      <p className="break-words text-[13px] text-muted-foreground">{entry.changes.note}</p>
                    )}
                    <p className="text-[13px] text-muted-foreground">{new Date(entry.created_at).toLocaleString('nl-NL', { dateStyle: 'short', timeStyle: 'short' })}</p>
                  </div>
                </li>
              ))}
              {(query.data?.timeline ?? []).length === 0 && <li className="text-muted-foreground">Nog geen gebeurtenissen vastgelegd.</li>}
            </ol>
            {(query.data?.deliveries ?? []).some((d: any) => d.status === 'failed') && (
              <p className="mt-2 text-sm text-destructive">Laatste verzending naar Telegram is mislukt — stuur opnieuw.</p>
            )}
            {query.data?.privateDelivery && query.data.privateDelivery.status !== 'sent' && (
              <p className="mt-2 text-sm text-destructive">
                Privébericht niet bezorgd — de monteur moet de bot starten. Hij heeft de klantgegevens nog niet.
              </p>
            )}
          </section>

          {isPlannedLead(lead) && lead.status === 'claimed' && !lead.outcome && (
            <SchedulePicker
              current={lead.scheduled_at ?? null}
              pending={scheduleMut.isPending}
              onSave={(day, slot) => scheduleMut.mutate({ day, slot })}
            />
          )}

          {lead.outcome === 'done' && !lead.reviewed_at && !lead.review_closed_at && (
            <div className="border-t border-border pt-4">
              <Button type="button" variant="outline" className="min-h-11 rounded-lg" disabled={closeReviewMut.isPending} onClick={() => closeReviewMut.mutate()}>
                Afsluiten zonder review
              </Button>
              <p className="mt-1 text-[13px] text-muted-foreground">Gebeurt vanzelf 7 dagen na de klus. Een latere review telt alsnog mee.</p>
            </div>
          )}

          {lead.status === 'claimed' && (
            <FollowUp
              lead={lead}
              pending={noAnswerMut.isPending || stepMut.isPending}
              onNoAnswer={() => noAnswerMut.mutate()}
              onSetStep={(kind, at) => stepMut.mutate({ kind, at })}
              onClose={() => outcomeMut.mutate({ outcome: 'unreachable' })}
            />
          )}

          {canSetOutcome(lead) || changeOutcome ? (
            <OutcomePicker
              pending={outcomeMut.isPending}
              onPick={(outcome, note, invoicedCents) => outcomeMut.mutate({ outcome, note, override: changeOutcome, invoicedCents })}
              onCancel={() => setChangeOutcome(false)}
            />
          ) : isOutcome(lead.outcome) ? (
            <div className="flex flex-wrap items-center gap-3 border-t border-border pt-4">
              <span className="inline-flex items-center gap-2 text-[14px] font-bold">
                <span aria-hidden className={`size-2 rounded-full ${OUTCOME_DOT[lead.outcome as 'done']}`} />
                {OUTCOME_LABEL[lead.outcome as 'done']}
              </span>
              {typeof (lead as any).invoiced_amount_cents === 'number' && <span className="text-[13px] font-semibold">Gefactureerd €{((lead as any).invoiced_amount_cents / 100).toLocaleString('nl-NL', { minimumFractionDigits: 2 })}</span>}
              {lead.outcome_note && <span className="text-[13px] text-muted-foreground">{lead.outcome_note}</span>}
              <Button variant="ghost" className="min-h-11 rounded-lg" onClick={() => setChangeOutcome(true)}>Wijzigen</Button>
            </div>
          ) : null}

          <div className="flex flex-wrap gap-2 border-t border-border pt-4">
            {lead.status !== 'claimed' && (
              <Button variant="outline" className="min-h-12 rounded-lg" disabled={dispatchMut.isPending} onClick={() => {
                if (checkBooking && !confirm('Heb je in Booking gecontroleerd dat deze aanvraag daar niet is opgeslagen?')) return
                dispatchMut.mutate(checkBooking)
              }}>
                <Send className="size-4" />{lead.status === 'dispatched' ? 'Opnieuw naar Telegram' : 'Naar Telegram'}
              </Button>
            )}
            <Button variant="outline" className="min-h-12 rounded-lg" onClick={() => setNoteOpen((open) => !open)} aria-expanded={noteOpen}>
              <NotebookPen className="size-4" /> Notitie toevoegen
            </Button>
            {!['claimed', 'cancelled'].includes(lead.status) && (
              <Button variant="outline" className="min-h-12 rounded-lg text-muted-foreground" disabled={cancelMut.isPending} onClick={() => cancelMut.mutate()}><X className="size-4" /> Annuleren</Button>
            )}
          </div>
          {noteOpen && (
            <div className="space-y-2">
              <Label htmlFor="lead-note" className="text-[11.5px] font-bold uppercase tracking-[0.04em] text-muted-foreground">Interne notitie</Label>
              <Textarea id="lead-note" rows={3} className="text-base" placeholder="Alleen intern zichtbaar, komt in de tijdlijn." value={noteText} onChange={(event) => setNoteText(event.target.value)} />
              <div className="flex flex-wrap gap-2">
                <Button className="min-h-11 rounded-lg" disabled={noteMut.isPending || !noteText.trim()} onClick={() => noteMut.mutate()}><Check className="size-4" /> Bewaar notitie</Button>
                <Button variant="ghost" className="min-h-11 rounded-lg" onClick={() => setNoteOpen(false)}>Annuleren</Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

/** Dunne wrapper voor smalle schermen; de inhoud komt uit LeadDetail. */
export function LeadSheet({ leadId, onClose }: { leadId: string | null; onClose: () => void }) {
  return (
    <Drawer open={Boolean(leadId)} onOpenChange={(open) => { if (!open) onClose() }}>
      <DrawerContent className="max-h-[92dvh]">
        <DrawerHeader className="pb-2 text-left">
          <DrawerTitle className="break-words text-lg">Lead</DrawerTitle>
        </DrawerHeader>
        <div className="min-w-0 flex-1 overflow-y-auto px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <LeadDetail leadId={leadId} onClosed={onClose} />
        </div>
      </DrawerContent>
    </Drawer>
  )
}

function Cell({ label, field, current, multiline, money, disabled, editing, startEdit, setEditing, value, setValue, saveField }: {
  label: string
  field: Exclude<EditField, null>
  current: string | null
  multiline?: boolean
  money?: boolean
  disabled?: boolean
  editing: EditField
  startEdit: (field: Exclude<EditField, null>, current: string | null) => void
  setEditing: (field: EditField) => void
  value: string
  setValue: (value: string) => void
  saveField: { mutate: (changes: Record<string, unknown>) => void; isPending: boolean }
}) {
  const open = editing === field
  const cents = money ? euroInputToCents(value) : null
  const invalid = money && (value.trim() ? cents === null || cents > (field === 'price_cents' ? 100000 : 10000000) : field === 'price_cents')
  return (
    <div className={`min-w-0 bg-card px-[15px] py-3 ${multiline ? '[grid-column:1/-1]' : ''}`}>
      <div className="flex min-w-0 items-start justify-between gap-2">
        <dt className="text-[11.5px] font-bold uppercase tracking-[0.04em] text-muted-foreground">{label}</dt>
        {!open && (
          <Button type="button" size="icon" variant="ghost" disabled={disabled} title={disabled ? 'Al opgepakt: eerst saldoverrekening nodig' : undefined} className="-mt-1 size-11 shrink-0 md:size-9" aria-label={`${label} wijzigen`} onClick={() => startEdit(field, current)}><Pencil className="size-4" /></Button>
        )}
      </div>
      {!open && <dd className="mt-0.5 min-w-0 break-words text-[14.5px] font-semibold">{money && current !== null ? euro(Number(current) * 100) : current || <span className="font-normal text-muted-foreground">—</span>}</dd>}
      {open && (
        <div className="mt-2 space-y-2">
          <Label htmlFor={`edit-${field}`} className="sr-only">{label}</Label>
          {multiline
            ? <Textarea id={`edit-${field}`} rows={4} className="text-base" value={value} onChange={(event) => setValue(event.target.value)} />
            : <Input id={`edit-${field}`} className="text-base" inputMode={money ? 'decimal' : field === 'customer_phone' ? 'tel' : undefined} value={value} onChange={(event) => setValue(event.target.value)} />}
          <div className="flex flex-wrap gap-2">
            <Button type="button" className="min-h-11 rounded-lg" disabled={saveField.isPending || invalid} onClick={() => saveField.mutate({ [field]: money ? cents : value.trim() || null })}><Check className="size-4" /> Opslaan</Button>
            <Button type="button" variant="ghost" className="min-h-11 rounded-lg" onClick={() => setEditing(null)}>Annuleren</Button>
          </div>
        </div>
      )}
    </div>
  )
}

/** Vaste cel in het detailraster: alleen lezen, zelfde vorm als de bewerkbare cellen. */
function DetailCell({ label, value, numeric }: { label: string; value: string; numeric?: boolean }) {
  return (
    <div className="min-w-0 bg-card px-[15px] py-3">
      <dt className="text-[11.5px] font-bold uppercase tracking-[0.04em] text-muted-foreground">{label}</dt>
      <dd className={`mt-0.5 min-w-0 break-words text-[14.5px] font-semibold ${numeric ? 'tabular-nums' : ''}`}>{value}</dd>
    </div>
  )
}

function EvidenceTile({ url, label }: { url: string; label: string }) {
  return <a href={url} target="_blank" rel="noreferrer" className="block w-36"><img src={url} alt={label} className="aspect-square w-full rounded-md border border-border object-cover" loading="lazy" /><span className="mt-1 block break-words text-xs font-semibold">{label}</span></a>
}

/** Kantoor vult dag en tijd in wanneer de monteur het niet doorgeeft. */
function SchedulePicker({ current, pending, onSave }: { current: string | null; pending: boolean; onSave: (day: string, slot: string) => void }) {
  const days = dayOptions()
  const slots = slotOptions()
  const [day, setDay] = useState(days[0]!.value)
  const [slot, setSlot] = useState('09:00')
  return (
    <section className="border-t border-border pt-4">
      <h3 className="mb-2 text-[16px] font-extrabold tracking-[-0.015em]">{current ? 'Plandatum wijzigen' : 'Plandatum invullen'}</h3>
      <div className="flex flex-wrap items-center gap-2">
        <label className="sr-only" htmlFor="schedule-day">Dag</label>
        <select id="schedule-day" value={day} onChange={(event) => setDay(event.target.value)} className="h-11 rounded-lg border border-input bg-card px-3 text-[14px] font-semibold">
          {days.map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </select>
        <label className="sr-only" htmlFor="schedule-slot">Tijd</label>
        <select id="schedule-slot" value={slot} onChange={(event) => setSlot(event.target.value)} className="h-11 rounded-lg border border-input bg-card px-3 text-[14px] font-semibold tabular-nums">
          {slots.map((option) => (
            <option key={option} value={option}>{option}</option>
          ))}
        </select>
        <Button type="button" className="min-h-11 rounded-lg" disabled={pending} onClick={() => onSave(day, slot)}>Opslaan</Button>
      </div>
    </section>
  )
}
