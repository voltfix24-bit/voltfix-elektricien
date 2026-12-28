import { createFileRoute, Link } from '@tanstack/react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { AdminShell } from '@/components/admin/admin-shell'
import { LeadSettingsCard } from '@/components/admin/lead-settings-card'
import { JobPricesCard } from '@/components/admin/job-prices-card'
import { EscalationSettingsCard } from '@/components/admin/escalation-settings-card'
import { ClaimPriorityCard } from '@/components/admin/claim-priority-card'
import { PriorityGroupCard } from '@/components/admin/priority-group-card'
import { WebhookStatus, publicOrigin } from '@/components/admin/webhook-status'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { getTelegramWebhookStatus, registerTelegramWebhook, sendTelegramTest } from '@/lib/admin.functions'
import { FormTestLinksCard } from '@/components/admin/form-test-links-card'
import { actionError } from '@/components/admin/list-ui'

export const Route = createFileRoute('/_authenticated/admin/settings')({
  head: () => ({
    meta: [
      { title: 'Instellingen | VoltFix backoffice' },
      { name: 'description', content: 'Telegram-koppeling, standaard leadprijzen en systeeminstellingen.' },
      { name: 'robots', content: 'noindex, nofollow' },
      { property: 'og:title', content: 'Instellingen | VoltFix backoffice' },
      { property: 'og:description', content: 'Telegram-koppeling en leadprijzen beheren.' },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
    ],
  }),
  component: SettingsPage,
})

function SettingsPage() {
  const queryClient = useQueryClient()
  const status = useQuery({ queryKey: ['admin', 'webhook'], queryFn: () => getTelegramWebhookStatus() })

  const webhookMut = useMutation({
    mutationFn: () => registerTelegramWebhook({ data: { origin: publicOrigin() } }),
    onSuccess: (r) => {
      toast.success(`Telegram gekoppeld aan ${r.url}`)
      queryClient.invalidateQueries({ queryKey: ['admin', 'webhook'] })
    },
    onError: () => actionError('Niet gekoppeld.'),
  })

  const testMut = useMutation({
    mutationFn: () => sendTelegramTest(),
    onSuccess: () => toast.success('Testbericht verstuurd naar de groep.'),
    onError: () => actionError('Testbericht niet verstuurd.'),
  })

  const info = status.data as { live?: boolean; url?: string | null; pending?: number; error?: string | null } | undefined

  return (
    <AdminShell title="Instellingen" context="Koppelingen, prijzen en technische status.">
      <div className="space-y-8">

        <Card className="shadow-none">
          <CardHeader>
            <CardTitle>Meer beheerpagina's</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            {[
              ['/admin/advertentiecontacten', 'Advertentiecontacten beoordelen'],
              ['/admin/formulieren', 'Formulieren: waar mensen stoppen'],
              ['/admin/terugmeldingen', 'Terugmeldingen aan Google'],
              ['/admin/offertes', 'Offertes'],
              ['/admin/catalogus', 'Catalogus'],
              ['/admin/aanmeldingen', 'Aanmeldingen'],
              ['/admin/biedingsanalyse', 'Biedingsanalyse'],
            ].map(([to, label]) => (
              <Button key={to} asChild variant="outline" className="min-h-11 justify-start">
                <Link to={to as any}>{label}</Link>
              </Button>
            ))}
          </CardContent>
        </Card>


        <Card className="shadow-none">
          <CardHeader>
            <CardTitle>Telegram-koppeling</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <WebhookStatus />
            {info?.url && <p className="break-all text-muted-foreground">Endpoint: {info.url}</p>}
            {typeof info?.pending === 'number' && info.pending > 0 && (
              <p className="text-muted-foreground">Wachtende berichten: {info.pending}</p>
            )}
            {info?.error && <p className="text-destructive">Laatste fout: {info.error}</p>}
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" disabled={webhookMut.isPending} onClick={() => webhookMut.mutate()}>
                Telegram (opnieuw) koppelen
              </Button>
              <Button size="sm" variant="ghost" disabled={testMut.isPending} onClick={() => testMut.mutate()}>
                Testbericht sturen
              </Button>
            </div>
          </CardContent>
        </Card>

        <LeadSettingsCard />

        <JobPricesCard />

        <EscalationSettingsCard />
        <PriorityGroupCard />
        <ClaimPriorityCard />

        <FormTestLinksCard />

        <Card className="shadow-none">
          <CardHeader>
            <CardTitle>Beheerdersaccounts</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Toegang tot de backoffice is alleen op uitnodiging. Nieuwe beheerders worden handmatig toegevoegd — vraag
            dit aan bij VoltFix.
          </CardContent>
        </Card>
      </div>
    </AdminShell>
  )
}
