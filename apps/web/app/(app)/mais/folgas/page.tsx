'use client';

import { Plane, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { addDaysISO, formatDateBR, formatShortDate, todayISO, type TimeOffDTO, type TimeOffPreview } from '@app/shared';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Badge, EmptyState, SkeletonList } from '@/components/ui/card';
import { Field, Input } from '@/components/ui/input';
import { ConfirmSheet, Sheet } from '@/components/ui/sheet';
import { api } from '@/lib/api';
import { keys, useApiMutation, useTimeOffs } from '@/lib/queries';
import { cn, plural } from '@/lib/utils';

export default function FolgasPage() {
  const today = todayISO();
  const timeOffs = useTimeOffs();
  const [formOpen, setFormOpen] = useState(false);
  const [start, setStart] = useState(today);
  const [end, setEnd] = useState(today);
  const [reason, setReason] = useState('');
  const [preview, setPreview] = useState<TimeOffPreview | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [deleting, setDeleting] = useState<TimeOffDTO | null>(null);

  const all = [keys.timeOffs, keys.appointments, keys.finance, keys.pending];
  const create = useApiMutation(
    () => api<TimeOffPreview>('/time-offs', { method: 'POST', body: { startDate: start, endDate: end, reason } }),
    { success: 'Folga salva. Novos atendimentos não serão marcados nesses dias.', invalidate: all },
  );
  const cancelMany = useApiMutation(
    () =>
      api<{ cancelled: number }>(`/time-offs/${preview!.timeOff.id}/cancel-appointments`, {
        method: 'POST',
        body: { ids: [...selected] },
      }),
    { success: (r) => `${plural(r.cancelled, 'atendimento cancelado', 'atendimentos cancelados')}`, invalidate: all },
  );
  const remove = useApiMutation((id: string) => api(`/time-offs/${id}`, { method: 'DELETE' }), {
    success: 'Folga removida. A agenda fixa voltou para esses dias.',
    invalidate: all,
  });

  const openForm = () => {
    setStart(today);
    setEnd(addDaysISO(today, 0));
    setReason('');
    setFormOpen(true);
  };

  const list = timeOffs.data ?? [];
  const upcoming = list.filter((t) => t.endDate >= today).sort((a, b) => a.startDate.localeCompare(b.startDate));
  const past = list.filter((t) => t.endDate < today);

  const Item = ({ t }: { t: TimeOffDTO }) => (
    <li className="flex items-center gap-3 glass rounded-[1.6rem] p-4">
      <span className="flex size-11 items-center justify-center rounded-full bg-warning-soft text-warning">
        <Plane className="size-5" />
      </span>
      <div className="flex-1">
        <p className="text-lg font-semibold">
          {t.startDate === t.endDate ? formatDateBR(t.startDate) : `${formatShortDate(t.startDate)} a ${formatDateBR(t.endDate)}`}
        </p>
        {t.reason ? <p className="text-muted-foreground">{t.reason}</p> : null}
        {t.startDate <= today && today <= t.endDate ? <Badge tone="warning">Agora</Badge> : null}
      </div>
      <button
        type="button"
        aria-label="Remover folga"
        onClick={() => setDeleting(t)}
        className="flex size-11 items-center justify-center rounded-full text-danger active:bg-danger-soft"
      >
        <Trash2 className="size-5" />
      </button>
    </li>
  );

  return (
    <>
      <PageHeader
        title="Folgas"
        subtitle="e férias."
        back="/mais"
        action={
          <Button size="sm" onClick={openForm}>
            <Plus /> Nova
          </Button>
        }
      />
      {timeOffs.isLoading ? (
        <SkeletonList count={2} />
      ) : list.length === 0 ? (
        <EmptyState
          icon={<Plane />}
          title="Nenhuma folga marcada"
          text="Marque férias ou dias de folga para a agenda não colocar diárias nesses dias."
          action={
            <Button block onClick={openForm}>
              <Plus /> Marcar folga
            </Button>
          }
        />
      ) : (
        <div className="space-y-5">
          <ul className="space-y-3">{upcoming.length ? upcoming.map((t) => <Item key={t.id} t={t} />) : <p className="text-muted-foreground">Nenhuma folga futura.</p>}</ul>
          {past.length ? (
            <section className="space-y-3">
              <h2 className="font-bold text-muted-foreground">Já passaram</h2>
              <ul className="space-y-3 opacity-70">{past.map((t) => <Item key={t.id} t={t} />)}</ul>
            </section>
          ) : null}
        </div>
      )}

      <Sheet
        open={formOpen}
        onOpenChange={setFormOpen}
        title="Nova folga"
        footer={
          <Button
            size="lg"
            block
            loading={create.isPending}
            disabled={!start || !end}
            onClick={() =>
              create.mutate(undefined, {
                onSuccess: (p) => {
                  setFormOpen(false);
                  if (p.appointments.length) {
                    setSelected(new Set(p.appointments.map((a) => a.id)));
                    setPreview(p);
                  }
                },
              })
            }
          >
            Salvar folga
          </Button>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Primeiro dia">
              <Input
                type="date"
                value={start}
                onChange={(e) => {
                  setStart(e.target.value);
                  if (end < e.target.value) setEnd(e.target.value);
                }}
              />
            </Field>
            <Field label="Último dia">
              <Input type="date" value={end} min={start} onChange={(e) => setEnd(e.target.value)} />
            </Field>
          </div>
          <Field label="Motivo (opcional)">
            <Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Ex.: férias, médico" />
          </Field>
        </div>
      </Sheet>

      <Sheet
        open={!!preview}
        onOpenChange={(o) => !o && setPreview(null)}
        title="Atendimentos nesse período"
        description="Já existiam estes dias marcados. Quer cancelar?"
        footer={
          <div className="space-y-2">
            <Button
              size="lg"
              block
              variant="secondary"
              disabled={selected.size === 0}
              loading={cancelMany.isPending}
              onClick={() => cancelMany.mutate(undefined, { onSuccess: () => setPreview(null) })}
            >
              Cancelar {plural(selected.size, 'selecionado', 'selecionados')}
            </Button>
            <Button size="lg" block variant="ghost" onClick={() => setPreview(null)}>
              Manter todos
            </Button>
          </div>
        }
      >
        <ul className="space-y-2">
          {preview?.appointments.map((a) => {
            const on = selected.has(a.id);
            return (
              <li key={a.id}>
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() =>
                    setSelected((s) => {
                      const n = new Set(s);
                      if (n.has(a.id)) n.delete(a.id);
                      else n.add(a.id);
                      return n;
                    })
                  }
                  className={cn(
                    'flex min-h-14 w-full items-center gap-3 rounded-2xl border-2 px-4 text-left',
                    on ? 'border-primary bg-primary-soft' : 'border-edge bg-white/55',
                  )}
                >
                  <span
                    className={cn(
                      'flex size-6 items-center justify-center rounded-md border-2 text-sm font-bold',
                      on ? 'border-ink bg-ink text-white' : 'border-input bg-white',
                    )}
                  >
                    {on ? '✓' : ''}
                  </span>
                  <span className="flex-1 font-semibold">
                    {formatShortDate(a.date)} · {a.client.name}
                  </span>
                  <span className="text-muted-foreground">{a.startTime}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </Sheet>

      <ConfirmSheet
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="Remover folga?"
        text="Os dias fixos voltam a aparecer na agenda nesse período. Os que você cancelou continuam cancelados."
        confirmLabel="Sim, remover"
        danger
        loading={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting.id, { onSuccess: () => setDeleting(null) })}
      />
    </>
  );
}
