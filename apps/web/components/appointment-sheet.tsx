'use client';

import {
  CalendarClock,
  Check,
  HandCoins,
  MapPin,
  MessageCircle,
  Navigation,
  Pencil,
  QrCode,
  RotateCcw,
  Trash2,
  Undo2,
  XCircle,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  PAYMENT_METHOD_LABEL,
  formatBRL,
  formatDateBR,
  formatLongDate,
  type AppointmentDTO,
  type ExtraDTO,
} from '@app/shared';
import { Banner } from '@/components/ui/card';
import { Button, LinkButton } from '@/components/ui/button';
import { Field, Input, Textarea } from '@/components/ui/input';
import { MoneyInput } from '@/components/ui/money-input';
import { ConfirmSheet, Sheet } from '@/components/ui/sheet';
import { StatusBadge } from '@/components/appointment-card';
import { PayMethodSheet } from '@/components/pay-method-sheet';
import { ExtrasEditor, cleanExtras } from '@/components/extras-editor';
import { api } from '@/lib/api';
import { mapsUrl, wazeUrl, whatsappUrl } from '@/lib/links';
import { useApiMutation, useAppointmentAction } from '@/lib/queries';
import { capitalize } from '@/lib/utils';

type Mode = 'view' | 'edit' | 'reschedule';

export function AppointmentSheet({
  appointment,
  onOpenChange,
}: {
  appointment: AppointmentDTO | null;
  onOpenChange: (open: boolean) => void;
}) {
  const open = !!appointment;
  const [mode, setMode] = useState<Mode>('view');
  const [payOpen, setPayOpen] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Formulários
  const [time, setTime] = useState('08:00');
  const [price, setPrice] = useState(0);
  const [extras, setExtras] = useState<ExtraDTO[]>([]);
  const [notes, setNotes] = useState('');
  const [newDate, setNewDate] = useState('');
  const [newTime, setNewTime] = useState('');

  const a = appointment;
  useEffect(() => {
    if (!a) return;
    setMode('view');
    setTime(a.startTime);
    setPrice(a.priceCents);
    setExtras(a.extras.map((e) => ({ description: e.description, priceCents: e.priceCents })));
    setNotes(a.notes ?? '');
    setNewDate(a.date);
    setNewTime(a.startTime);
    // Só quando troca de atendimento
  }, [a?.id]);

  const action = useAppointmentAction();
  const save = useApiMutation(
    () =>
      api(`/appointments/${a!.id}`, {
        method: 'PATCH',
        body: { startTime: time, priceCents: price, extras: cleanExtras(extras), notes },
      }),
    { success: 'Atendimento atualizado' },
  );
  const reschedule = useApiMutation(
    () => api(`/appointments/${a!.id}/reschedule`, { method: 'POST', body: { date: newDate, startTime: newTime } }),
    { success: 'Atendimento remarcado' },
  );
  const remove = useApiMutation(() => api(`/appointments/${a!.id}`, { method: 'DELETE' }), {
    success: 'Atendimento excluído',
  });

  if (!a) return <Sheet open={false} onOpenChange={onOpenChange} title="">{null}</Sheet>;

  const wa = whatsappUrl(a.client.phone);
  const maps = mapsUrl(a.client.address);
  const waze = wazeUrl(a.client.address);
  const cancelled = a.status === 'CANCELADO';
  const total = price + extras.reduce((acc, e) => acc + e.priceCents, 0);

  return (
    <>
      <Sheet
        open={open}
        onOpenChange={onOpenChange}
        title={a.client.name}
        description={`${capitalize(formatLongDate(a.date))} · ${a.startTime}`}
        footer={
          mode === 'edit' ? (
            <div className="flex gap-2">
              <Button variant="outline" size="lg" className="flex-1" onClick={() => setMode('view')}>
                Voltar
              </Button>
              <Button
                size="lg"
                className="flex-[2]"
                loading={save.isPending}
                onClick={() => save.mutate(undefined, { onSuccess: () => setMode('view') })}
              >
                Salvar
              </Button>
            </div>
          ) : mode === 'reschedule' ? (
            <div className="flex gap-2">
              <Button variant="outline" size="lg" className="flex-1" onClick={() => setMode('view')}>
                Voltar
              </Button>
              <Button
                size="lg"
                className="flex-[2]"
                loading={reschedule.isPending}
                disabled={!newDate || !newTime}
                onClick={() => reschedule.mutate(undefined, { onSuccess: () => setMode('view') })}
              >
                Remarcar
              </Button>
            </div>
          ) : undefined
        }
      >
        {mode === 'view' ? (
          <div className="space-y-5">
            <div className="flex items-end justify-between">
              <div className="space-y-1.5">
                <StatusBadge a={a} />
                {a.modifiedManually && a.ruleId ? (
                  <p className="text-sm text-muted-foreground">Alterado só neste dia</p>
                ) : null}
                {a.originalDate && a.originalDate !== a.date ? (
                  <p className="text-sm text-muted-foreground">Era em {formatDateBR(a.originalDate)}</p>
                ) : null}
              </div>
              <div className="text-right">
                <p className="text-sm text-muted-foreground">Total</p>
                <p className="text-3xl font-bold tabular-nums text-secondary">{formatBRL(a.totalCents)}</p>
              </div>
            </div>

            {a.holiday ? <Banner tone="brown">Este dia é feriado: {a.holiday.name}</Banner> : null}
            {a.inTimeOff && !cancelled ? <Banner>Este dia está marcado como folga.</Banner> : null}

            {a.extras.length ? (
              <div className="rounded-2xl border border-edge bg-white/55 p-3">
                <div className="flex justify-between">
                  <span>Diária</span>
                  <span className="tabular-nums">{formatBRL(a.priceCents)}</span>
                </div>
                {a.extras.map((e) => (
                  <div key={e.id ?? e.description} className="flex justify-between">
                    <span>{e.description}</span>
                    <span className="tabular-nums">{formatBRL(e.priceCents)}</span>
                  </div>
                ))}
              </div>
            ) : null}

            {/* Ações principais */}
            {!cancelled ? (
              <div className="grid gap-2">
                {a.status === 'AGENDADO' && a.paymentStatus === 'PENDENTE' ? (
                  <Button size="lg" variant="primary" onClick={() => action.mutate({ id: a.id, action: { type: 'quick-pix' } })}>
                    <QrCode /> Feito e pago no Pix
                  </Button>
                ) : null}
                <div className="flex gap-2">
                  {a.status === 'AGENDADO' ? (
                    <Button
                      size="lg"
                      variant="success"
                      className="flex-1"
                      onClick={() => action.mutate({ id: a.id, action: { type: 'done' } })}
                    >
                      <Check /> Concluído
                    </Button>
                  ) : (
                    <Button
                      size="lg"
                      variant="outline"
                      className="flex-1"
                      onClick={() => action.mutate({ id: a.id, action: { type: 'undone' } })}
                    >
                      <Undo2 /> Não foi feito
                    </Button>
                  )}
                  {a.paymentStatus === 'PENDENTE' ? (
                    <Button size="lg" variant="soft" className="flex-1" onClick={() => setPayOpen(true)}>
                      <HandCoins /> Recebi
                    </Button>
                  ) : null}
                </div>
              </div>
            ) : (
              <Button size="lg" variant="soft" block onClick={() => action.mutate({ id: a.id, action: { type: 'uncancel' } })}>
                <RotateCcw /> Desfazer cancelamento
              </Button>
            )}

            {a.paymentStatus === 'PAGO' ? (
              <div className="flex items-center justify-between rounded-2xl bg-success-soft p-3 text-success">
                <span className="font-semibold">
                  Pago{a.paymentMethod ? ` (${PAYMENT_METHOD_LABEL[a.paymentMethod]})` : ''}
                  {a.paidAt ? ` em ${formatDateBR(a.paidAt)}` : ''}
                </span>
                <button
                  type="button"
                  className="min-h-11 px-2 text-sm font-semibold underline"
                  onClick={() => action.mutate({ id: a.id, action: { type: 'unpay' } })}
                >
                  Desfazer
                </button>
              </div>
            ) : null}

            {/* Contato */}
            <div className="grid grid-cols-3 gap-2">
              <LinkButton variant="soft" href={wa ?? undefined} target="_blank" rel="noopener noreferrer" disabled={!wa} className="flex-col gap-1 rounded-[1.4rem] py-2 text-sm">
                <MessageCircle /> WhatsApp
              </LinkButton>
              <LinkButton variant="brown" href={maps ?? undefined} target="_blank" rel="noopener noreferrer" disabled={!maps} className="flex-col gap-1 rounded-[1.4rem] py-2 text-sm">
                <MapPin /> Maps
              </LinkButton>
              <LinkButton variant="brown" href={waze ?? undefined} target="_blank" rel="noopener noreferrer" disabled={!waze} className="flex-col gap-1 rounded-[1.4rem] py-2 text-sm">
                <Navigation /> Waze
              </LinkButton>
            </div>

            {a.client.notes ? (
              <div className="glass rounded-[1.6rem] p-3">
                <p className="text-sm font-semibold text-muted-foreground">Sobre a casa</p>
                <p className="whitespace-pre-line">{a.client.notes}</p>
              </div>
            ) : null}
            {a.notes ? (
              <div className="glass rounded-[1.6rem] p-3">
                <p className="text-sm font-semibold text-muted-foreground">Observação deste dia</p>
                <p className="whitespace-pre-line">{a.notes}</p>
              </div>
            ) : null}

            {/* Outras ações */}
            <div className="grid grid-cols-2 gap-2">
              <Button variant="outline" onClick={() => setMode('edit')}>
                <Pencil /> Editar
              </Button>
              <Button variant="outline" onClick={() => setMode('reschedule')}>
                <CalendarClock /> Remarcar
              </Button>
              {!cancelled ? (
                <Button variant="danger" onClick={() => setConfirmCancel(true)}>
                  <XCircle /> Cancelar dia
                </Button>
              ) : null}
              {!a.ruleId ? (
                <Button variant="danger" onClick={() => setConfirmDelete(true)}>
                  <Trash2 /> Excluir
                </Button>
              ) : null}
            </div>
          </div>
        ) : null}

        {mode === 'edit' ? (
          <div className="space-y-4">
            <p className="text-muted-foreground">As mudanças valem só para este dia.</p>
            <Field label="Horário">
              <Input type="time" value={time} onChange={(e) => setTime(e.target.value)} />
            </Field>
            <Field label="Valor da diária">
              <MoneyInput value={price} onChange={setPrice} />
            </Field>
            <div className="space-y-1.5">
              <span className="block text-[15px] font-semibold">Extras</span>
              <ExtrasEditor value={extras} onChange={setExtras} />
            </div>
            <Field label="Observação">
              <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Ex.: levar produto de vidro" />
            </Field>
            <p className="text-right text-lg font-bold text-secondary">Total: {formatBRL(total)}</p>
          </div>
        ) : null}

        {mode === 'reschedule' ? (
          <div className="space-y-4">
            <p className="text-muted-foreground">Muda só este dia. Os próximos continuam iguais.</p>
            <Field label="Nova data">
              <Input type="date" value={newDate} onChange={(e) => setNewDate(e.target.value)} />
            </Field>
            <Field label="Novo horário">
              <Input type="time" value={newTime} onChange={(e) => setNewTime(e.target.value)} />
            </Field>
          </div>
        ) : null}
      </Sheet>

      <PayMethodSheet
        open={payOpen}
        onOpenChange={setPayOpen}
        amountCents={a.totalCents}
        title={`Recebi de ${a.client.name}`}
        onPick={(method) => action.mutate({ id: a.id, action: { type: 'pay', method } })}
      />
      <ConfirmSheet
        open={confirmCancel}
        onOpenChange={setConfirmCancel}
        title="Cancelar este dia?"
        text="Só este dia é cancelado. A agenda fixa continua igual."
        confirmLabel="Sim, cancelar"
        danger
        onConfirm={() => {
          action.mutate({ id: a.id, action: { type: 'cancel' } });
          setConfirmCancel(false);
        }}
      />
      <ConfirmSheet
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="Excluir atendimento?"
        text="Ele some da agenda e do financeiro."
        confirmLabel="Sim, excluir"
        danger
        loading={remove.isPending}
        onConfirm={() =>
          remove.mutate(undefined, {
            onSuccess: () => {
              setConfirmDelete(false);
              onOpenChange(false);
            },
          })
        }
      />
    </>
  );
}
