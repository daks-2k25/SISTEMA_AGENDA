'use client';

import { Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { formatBRL, todayISO, type ExtraDTO } from '@app/shared';
import { Button } from '@/components/ui/button';
import { Field, Input, Textarea, inputClass } from '@/components/ui/input';
import { MoneyInput } from '@/components/ui/money-input';
import { Sheet } from '@/components/ui/sheet';
import { ExtrasEditor, cleanExtras } from '@/components/extras-editor';
import { api } from '@/lib/api';
import { useApiMutation, useClients } from '@/lib/queries';
import { cn } from '@/lib/utils';

export function NewAppointmentSheet({
  open,
  onOpenChange,
  defaultDate,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultDate?: string;
}) {
  const clients = useClients('', 'active');
  const [clientId, setClientId] = useState('');
  const [date, setDate] = useState(defaultDate ?? todayISO());
  const [time, setTime] = useState('08:00');
  const [price, setPrice] = useState(0);
  const [extras, setExtras] = useState<ExtraDTO[]>([]);
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (open) {
      setDate(defaultDate ?? todayISO());
      setClientId('');
      setTime('08:00');
      setPrice(0);
      setExtras([]);
      setNotes('');
    }
  }, [open, defaultDate]);

  // Ao escolher a cliente, sugere o valor e horário da agenda fixa dela.
  useEffect(() => {
    const c = clients.data?.find((x) => x.id === clientId);
    const rule = c?.rules.find((r) => r.active);
    if (rule) {
      setPrice(rule.priceCents);
      setTime(rule.startTime);
    }
  }, [clientId, clients.data]);

  const create = useApiMutation(
    () =>
      api('/appointments', {
        method: 'POST',
        body: { clientId, date, startTime: time, priceCents: price, extras: cleanExtras(extras), notes },
      }),
    { success: 'Atendimento criado' },
  );

  const total = price + extras.reduce((acc, e) => acc + e.priceCents, 0);

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title="Novo atendimento"
      description="Um dia avulso, fora da agenda fixa"
      footer={
        <Button
          size="lg"
          block
          disabled={!clientId || !date || !time}
          loading={create.isPending}
          onClick={() => create.mutate(undefined, { onSuccess: () => onOpenChange(false) })}
        >
          Salvar · {formatBRL(total)}
        </Button>
      }
    >
      <div className="space-y-4">
        <Field label="Cliente">
          <select className={cn(inputClass, 'appearance-none')} value={clientId} onChange={(e) => setClientId(e.target.value)}>
            <option value="">Escolha a cliente…</option>
            {clients.data?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Data">
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </Field>
          <Field label="Horário">
            <Input type="time" value={time} onChange={(e) => setTime(e.target.value)} />
          </Field>
        </div>
        <Field label="Valor da diária">
          <MoneyInput value={price} onChange={setPrice} />
        </Field>
        <div className="space-y-1.5">
          <span className="block text-[15px] font-semibold">Extras</span>
          <ExtrasEditor value={extras} onChange={setExtras} />
        </div>
        <Field label="Observação (opcional)">
          <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Field>
      </div>
    </Sheet>
  );
}

export function Fab({ onClick, label = 'Novo atendimento' }: { onClick: () => void; label?: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="bottom-nav-offset fixed right-[max(1rem,var(--safe-right))] z-20 flex size-16 items-center justify-center rounded-full bg-gradient-to-b from-ink-2 to-ink text-ink-foreground shadow-[0_14px_28px_-10px_rgba(35,26,23,0.85),inset_0_1px_0_rgba(255,255,255,0.14)] active:scale-95"
    >
      <Plus className="size-8" strokeWidth={2.5} />
    </button>
  );
}
