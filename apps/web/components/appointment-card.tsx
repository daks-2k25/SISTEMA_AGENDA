'use client';

import { Check, HandCoins, MapPin, MessageCircle, PartyPopper, Plane } from 'lucide-react';
import { useState } from 'react';
import { PAYMENT_METHOD_LABEL, formatBRL, type AppointmentDTO } from '@app/shared';
import { Badge, initials } from '@/components/ui/card';
import { LinkButton, Button } from '@/components/ui/button';
import { PayMethodSheet } from '@/components/pay-method-sheet';
import { mapsUrl, whatsappUrl } from '@/lib/links';
import { useAppointmentAction } from '@/lib/queries';
import { cn } from '@/lib/utils';

export function StatusBadge({ a }: { a: AppointmentDTO }) {
  if (a.status === 'CANCELADO') return <Badge tone="danger">Cancelado</Badge>;
  if (a.paymentStatus === 'PAGO')
    return <Badge tone="success">Pago{a.paymentMethod ? ` · ${PAYMENT_METHOD_LABEL[a.paymentMethod]}` : ''}</Badge>;
  if (a.status === 'FEITO') return <Badge tone="warning">Falta receber</Badge>;
  return <Badge tone="muted">Agendado</Badge>;
}

export function AppointmentCard({
  a,
  onOpen,
  showActions = true,
  showDate = false,
}: {
  a: AppointmentDTO;
  onOpen: (id: string) => void;
  showActions?: boolean;
  showDate?: boolean;
}) {
  const action = useAppointmentAction();
  const [payOpen, setPayOpen] = useState(false);
  const cancelled = a.status === 'CANCELADO';
  const paid = a.paymentStatus === 'PAGO';
  const wa = whatsappUrl(a.client.phone);
  const maps = mapsUrl(a.client.address);

  return (
    <article className={cn('glass rounded-[1.6rem]', cancelled && 'opacity-60')}>
      <button type="button" onClick={() => onOpen(a.id)} className="block w-full p-4 pb-3 text-left">
        <div className="flex items-center gap-3">
          <span
            className={cn(
              'flex size-12 shrink-0 items-center justify-center rounded-full text-[15px] font-bold',
              paid ? 'bg-success-soft text-success' : 'bg-primary-soft text-primary',
            )}
            aria-hidden
          >
            {paid ? <Check className="size-6" strokeWidth={2.6} /> : initials(a.client.name)}
          </span>
          <div className="min-w-0 flex-1">
            <h3 className={cn('truncate text-[20px] font-semibold leading-tight', cancelled && 'line-through')}>
              {a.client.name}
            </h3>
            <p className="text-[15px] text-muted-foreground tabular-nums">
              {showDate ? `${a.date.slice(8, 10)}/${a.date.slice(5, 7)} · ` : ''}
              {a.startTime}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[20px] font-semibold tabular-nums tracking-tight text-secondary">
              {formatBRL(a.totalCents)}
            </p>
            {a.extras.length ? (
              <p className="max-w-[8.5rem] truncate text-[13px] text-muted-foreground">
                + {a.extras.map((e) => e.description).join(', ')}
              </p>
            ) : null}
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          <StatusBadge a={a} />
          {a.holiday ? (
            <Badge tone="brown">
              <PartyPopper className="size-3.5" /> Feriado: {a.holiday.name}
            </Badge>
          ) : null}
          {a.inTimeOff && !cancelled ? (
            <Badge tone="warning">
              <Plane className="size-3.5" /> Dia de folga
            </Badge>
          ) : null}
          {a.priceCents === 0 && !cancelled ? <Badge tone="warning">Sem valor</Badge> : null}
        </div>
      </button>

      {showActions && !cancelled ? (
        <div className="flex items-center gap-2 px-3 pb-3">
          {a.status === 'AGENDADO' ? (
            <Button
              size="sm"
              variant="primary"
              className="flex-1"
              onClick={() => action.mutate({ id: a.id, action: { type: 'done' } })}
            >
              <Check /> Concluído
            </Button>
          ) : null}
          {a.paymentStatus === 'PENDENTE' ? (
            <Button size="sm" variant="rose" className="flex-1" onClick={() => setPayOpen(true)}>
              <HandCoins /> Recebi
            </Button>
          ) : (
            <div className="flex-1" />
          )}
          <LinkButton
            size="icon"
            variant="outline"
            href={wa ?? undefined}
            target="_blank"
            rel="noopener noreferrer"
            disabled={!wa}
            aria-label="Abrir conversa no WhatsApp"
            className="size-11"
          >
            <MessageCircle />
          </LinkButton>
          <LinkButton
            size="icon"
            variant="outline"
            href={maps ?? undefined}
            target="_blank"
            rel="noopener noreferrer"
            disabled={!maps}
            aria-label="Abrir no Maps"
            className="size-11"
          >
            <MapPin />
          </LinkButton>
        </div>
      ) : null}

      <PayMethodSheet
        open={payOpen}
        onOpenChange={setPayOpen}
        amountCents={a.totalCents}
        title={`Recebi de ${a.client.name}`}
        onPick={(method) => action.mutate({ id: a.id, action: { type: 'pay', method } })}
      />
    </article>
  );
}
