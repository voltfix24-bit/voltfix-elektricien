import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useServerFn } from '@tanstack/react-start'
import { toast } from 'sonner'

import { EmptyState, ListError } from '@/components/admin/list-ui'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { amsterdamTime } from '@/lib/contact-routes'
import {
  CANDIDATE_EVIDENCE_LABEL,
  CONFIDENCE_LABEL,
  CONSENT_LABEL,
  REVIEW_STATUS_LABEL,
  type CandidateConfidence,
  type CandidateReviewStatus,
} from '@/lib/ads-match-candidates'
import {
  linkVerifiedReturningVisit,
  listAdsMatchCandidates,
  reviewAdsMatchCandidate,
  type AdsMatchCandidateRow,
} from '@/lib/ads-match-candidates.functions'

const sel = 'h-11 rounded-lg border border-input bg-card px-3 text-[14px]'

export function AdsMatchCandidatesPanel() {
  const [f, setF] = useState({
    includeUnlikely: false,
    confidence: 'all' as 'all' | CandidateConfidence,
    reviewStatus: 'all' as 'all' | CandidateReviewStatus,
    search: '',
  })
  const qc = useQueryClient()
  const list = useServerFn(listAdsMatchCandidates)
  const review = useServerFn(reviewAdsMatchCandidate)
  const linkReturn = useServerFn(linkVerifiedReturningVisit)

  const q = useQuery({
    queryKey: ['admin', 'ads-match-candidates', f],
    queryFn: () => list({ data: f }),
    placeholderData: keepPreviousData,
  })

  const reviewMut = useMutation({
    mutationFn: (v: { candidateId: string; reviewStatus: 'reviewed' | 'confirmed_contact' | 'dismissed' }) =>
      review({ data: v }),
    onSuccess: () => {
      toast.success('Beoordeling opgeslagen (niets naar Google verzonden).')
      qc.invalidateQueries({ queryKey: ['admin', 'ads-match-candidates'] })
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : 'Beoordeling opslaan mislukt.'),
  })

  const linkMut = useMutation({
    mutationFn: (v: { leadId: string; anchorEventId: string }) => linkReturn({ data: v }),
    onSuccess: (res) => {
      toast.success(
        res.alreadyLinked
          ? 'Dit terugkerende Ads-contact was al gekoppeld.'
          : 'Geverifieerd terugkerend Ads-contact gekoppeld en klaargezet voor uitgaande controle.',
      )
      qc.invalidateQueries({ queryKey: ['admin', 'ads-match-candidates'] })
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : 'Koppelen mislukt.'),
  })

  const c = q.data?.counts
  const rows = q.data?.rows ?? []
  const lead1194 = rows.find((r) => r.refNumber === 1194 && r.canLinkReturningVisit && r.anchorEventId)

  return (
    <div className="space-y-4">
      {lead1194 && (
        <div className="flex flex-col gap-3 rounded-xl border border-primary/40 bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1 text-[13px]">
            <p className="font-semibold text-foreground">
              Eenmalige geverifieerde koppeling beschikbaar: dossier #1194
            </p>
            <p className="text-muted-foreground">
              Terugkerend bezoek op 19 nov met exact dezelfde Ads-klik van 18 nov, gelijke bezoekershash en
              verleende toestemming.
            </p>
          </div>
          <Button
            disabled={linkMut.isPending}
            onClick={() =>
              linkMut.mutate({ leadId: lead1194.leadId, anchorEventId: lead1194.anchorEventId! })
            }
          >
            {linkMut.isPending ? 'Koppelen...' : 'Koppel geverifieerd Ads-contact #1194'}
          </Button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap sm:items-center">
        <select
          aria-label="Zekerheid"
          className={sel}
          value={f.confidence}
          onChange={(e) => setF((o) => ({ ...o, confidence: e.target.value as any }))}
        >
          <option value="all">Alle zekerheden</option>
          {Object.entries(CONFIDENCE_LABEL).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>
        <select
          aria-label="Beoordelingsstatus"
          className={sel}
          value={f.reviewStatus}
          onChange={(e) => setF((o) => ({ ...o, reviewStatus: e.target.value as any }))}
        >
          <option value="all">Alle beoordelingen</option>
          {Object.entries(REVIEW_STATUS_LABEL).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>
        <Input
          aria-label="Zoek dossiernummer of pagina"
          placeholder="Dossiernr. of pagina"
          value={f.search}
          onChange={(e) => setF((o) => ({ ...o, search: e.target.value }))}
          className="h-11 sm:w-56"
        />
        <label className="flex items-center gap-2 rounded-lg border border-input bg-card px-3 py-2 text-[13px]">
          <input
            type="checkbox"
            checked={f.includeUnlikely}
            onChange={(e) => setF((o) => ({ ...o, includeUnlikely: e.target.checked }))}
          />
          Ook onwaarschijnlijke tijdsoverlap tonen
        </label>
      </div>

      {c && (
        <div className="grid grid-cols-2 gap-2 text-[13px] sm:grid-cols-6">
          {[
            ['Kandidaten', c.total],
            ['Unieke dossiers', c.distinctLeads],
            ['Hoog', c.hoog],
            ['Middel', c.middel],
            ['Laag', c.laag],
            ['Al ingediend', c.submittedLeads],
          ].map(([label, val]) => (
            <div key={label as string} className="rounded-xl border border-border bg-card p-3">
              <p className="text-muted-foreground">{label}</p>
              <p className="text-[18px] font-bold tabular-nums">{val}</p>
            </div>
          ))}
        </div>
      )}

      {q.isError ? (
        <ListError title="Kandidaten laden mislukt" onRetry={() => { void q.refetch() }} />
      ) : rows.length === 0 ? (
        <EmptyState title="Geen kandidaten gevonden" description="Pas de filters aan om andere dossiers te zien." />
      ) : (
        <div className="space-y-2">
          {rows.map((r: AdsMatchCandidateRow) => (
            <div key={r.id} className="rounded-xl border border-border bg-card p-3 text-[13px]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Link to="/admin/leads" search={{ q: String(r.refNumber) }} className="font-bold underline">
                    #{r.refNumber}
                  </Link>
                  <Badge variant={r.confidence === 'hoog' ? 'default' : 'secondary'}>
                    {CONFIDENCE_LABEL[r.confidence]}
                  </Badge>
                  <Badge variant="outline">{CANDIDATE_EVIDENCE_LABEL[r.evidenceType]}</Badge>
                  <Badge variant={r.consentStatus === 'granted' ? 'default' : 'outline'}>
                    Toestemming: {CONSENT_LABEL[r.consentStatus]}
                  </Badge>
                  <Badge variant="outline">Klik-ID: {r.hasClickId ? 'Ja' : 'Nee'}</Badge>
                  {r.alreadySubmitted && <Badge variant="secondary">Al ingediend bij Google</Badge>}
                </div>
                <span className="text-muted-foreground">{REVIEW_STATUS_LABEL[r.reviewStatus]}</span>
              </div>

              <div className="mt-2 grid grid-cols-1 gap-1 text-muted-foreground sm:grid-cols-3">
                <span>Eerste contact: {amsterdamTime(r.firstContactAt)}</span>
                <span>Ads-signaal: {amsterdamTime(r.signalAt)} (Δ {r.deltaMinutes} min)</span>
                <span>Type/pagina: {r.signalType} · {r.pagePath ?? '—'}</span>
              </div>

              {r.counterEvidence && (
                <p className="mt-1 text-[12px] text-destructive">Tegenbewijs: {r.counterEvidence}</p>
              )}

              <div className="mt-2 flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={reviewMut.isPending}
                  onClick={() => reviewMut.mutate({ candidateId: r.id, reviewStatus: 'reviewed' })}
                >
                  Bekeken
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={reviewMut.isPending}
                  onClick={() => reviewMut.mutate({ candidateId: r.id, reviewStatus: 'confirmed_contact' })}
                >
                  Echt contact
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={reviewMut.isPending}
                  onClick={() => reviewMut.mutate({ candidateId: r.id, reviewStatus: 'dismissed' })}
                >
                  Afwijzen
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}