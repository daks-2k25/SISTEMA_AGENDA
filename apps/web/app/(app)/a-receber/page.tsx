'use client';

import { HandCoins, MessageCircle, PartyPopper } from 'lucide-react';
import { useState } from 'react';
import { formatBRL, formatShortDate, type PaymentMethod, type PendingGroup } from '@app/shared';
import { PageHeader } from '@/components/page-header';
import { PayMethodSheet } from '@/components/pay-method-sheet';
import { Button, LinkButton } from '@/components/ui/button';
import { Card, EmptyState, SkeletonList } from '@/components/ui/card';
import { api } from '@/lib/api';
import { whatsappUrl } from '@/lib/links';
import { useApiMutation, useAppointmentAction, usePending } from '@/lib/queries';
import { plural } from '@/lib/utils';

export default function AReceberPage() {
  const pending = usePending();
  const action = useAppointmentAction();
  const [group, setGroup] = useState<PendingGroup | null>(null);
  const [single, setSingle] = useState<{ id: string; amount: number; name: string } | null>(null);
  const payMany = useApiMutation(
    ({ ids, method }: { ids: string[]; method: PaymentMethod }) =>
      api<{ updated: number }>('/appointments/pay-many', { method: 'POST', body: { ids, method } }),
    { success: (r) => `${plural(r.updated, 'diária marcada', 'diárias marcadas')} como paga${r.updated === 1 ? '' : 's'}` },
  );

  return (
    <>
      <PageHeader title="A receber" subtitle="por cliente." back="/" />
      <div className="space-y-4">
        <Card className="border-transparent bg-warning-soft">
          <p className="text-sm font-semibold text-warning">Total a receber</p>
          <p className="text-[32px] font-bold tabular-nums text-warning">
            {pending.isLoading ? '…' : formatBRL(pending.data?.totalCents ?? 0)}
          </p>
          <p className="text-sm text-warning/80">Diárias concluídas que ainda não foram pagas</p>
        </Card>

        {pending.isLoading ? (
          <SkeletonList count={3} />
        ) : !pending.data?.groups.length ? (
          <EmptyState icon={<PartyPopper />} title="Tudo recebido!" text="Nenhuma diária pendente de pagamento." />
        ) : (
          pending.data.groups.map((g) => {
            const wa = whatsappUrl(g.client.phone);
            return (
              <Card key={g.client.id} className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-xl font-bold">{g.client.name}</h2>
                    <p className="text-muted-foreground">{plural(g.appointments.length, 'diária', 'diárias')}</p>
                  </div>
                  <p className="text-xl font-bold tabular-nums text-secondary">{formatBRL(g.totalCents)}</p>
                </div>
                <ul className="divide-y rounded-2xl border border-edge bg-white/45">
                  {g.appointments.map((a) => (
                    <li key={a.id} className="flex items-center justify-between gap-2 px-3 py-2">
                      <span>
                        {formatShortDate(a.date)}
                        {a.extras.length ? <span className="text-muted-foreground"> · {a.extras.map((e) => e.description).join(', ')}</span> : null}
                      </span>
                      <span className="flex items-center gap-2">
                        <span className="tabular-nums">{formatBRL(a.totalCents)}</span>
                        <button
                          type="button"
                          className="min-h-11 rounded-lg px-2 text-sm font-semibold text-primary"
                          onClick={() => setSingle({ id: a.id, amount: a.totalCents, name: g.client.name })}
                        >
                          Recebi
                        </button>
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="flex gap-2">
                  <Button className="flex-1" onClick={() => setGroup(g)} loading={payMany.isPending && group?.client.id === g.client.id}>
                    <HandCoins /> Marcar como pago
                  </Button>
                  <LinkButton
                    variant="soft"
                    size="icon"
                    href={wa ?? undefined}
                    target="_blank"
                    rel="noopener noreferrer"
                    disabled={!wa}
                    aria-label="Abrir conversa no WhatsApp"
                  >
                    <MessageCircle />
                  </LinkButton>
                </div>
              </Card>
            );
          })
        )}
      </div>

      <PayMethodSheet
        open={!!group}
        onOpenChange={(o) => !o && setGroup(null)}
        amountCents={group?.totalCents}
        title={group ? `Recebi tudo de ${group.client.name}` : ''}
        onPick={(method) => group && payMany.mutate({ ids: group.appointments.map((a) => a.id), method })}
      />
      <PayMethodSheet
        open={!!single}
        onOpenChange={(o) => !o && setSingle(null)}
        amountCents={single?.amount}
        title={single ? `Recebi de ${single.name}` : ''}
        onPick={(method) => single && action.mutate({ id: single.id, action: { type: 'pay', method } })}
      />
    </>
  );
}
