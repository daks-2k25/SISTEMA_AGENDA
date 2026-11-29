'use client';

import { ChevronDown } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import {
  WEEKDAY_SHORT,
  formatBRL,
  formatDateBR,
  nextWeekdayOnOrAfter,
  todayISO,
  weekdayISO,
  type ExtraDTO,
  type RuleDTO,
} from '@app/shared';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/input';
import { MoneyInput } from '@/components/ui/money-input';
import { ChoiceGrid, Segmented } from '@/components/ui/segmented';
import { ConfirmSheet, Sheet } from '@/components/ui/sheet';
import { ExtrasEditor, cleanExtras } from '@/components/extras-editor';
import { api } from '@/lib/api';
import { useApiMutation, type RuleMutationResult } from '@/lib/queries';

const WEEKDAYS = [1, 2, 3, 4, 5, 6, 0].map((wd) => ({ value: wd, label: WEEKDAY_SHORT[wd] }));

function skippedWarning(r: RuleMutationResult) {
  const n = r.regeneration.skipped.length;
  if (n > 0) {
    toast.warning(
      `${n === 1 ? '1 dia caiu' : `${n} dias caíram`} numa folga e não ${n === 1 ? 'foi agendado' : 'foram agendados'}: ${r.regeneration.skipped
        .map((s) => formatDateBR(s.date).slice(0, 5))
        .join(', ')}`,
      { duration: 6000 },
    );
  }
}

export function RuleFormSheet({
  open,
  onOpenChange,
  clientId,
  rule,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  clientId: string;
  rule?: RuleDTO | null;
}) {
  const [weekday, setWeekday] = useState<number>(1);
  const [interval, setIntervalWeeks] = useState<1 | 2>(1);
  const [nextDate, setNextDate] = useState('');
  const [time, setTime] = useState('08:00');
  const [price, setPrice] = useState(0);
  const [extras, setExtras] = useState<ExtraDTO[]>([]);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [advanced, setAdvanced] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!open) return;
    const wd = rule?.weekday ?? 1;
    setWeekday(wd);
    setIntervalWeeks(rule && rule.intervalWeeks === 2 ? 2 : 1);
    setNextDate(rule ? nextAnchorOccurrence(rule) : nextWeekdayOnOrAfter(todayISO(), wd));
    setTime(rule?.startTime ?? '08:00');
    setPrice(rule?.priceCents ?? 0);
    setExtras(rule?.extras.map((e) => ({ description: e.description, priceCents: e.priceCents })) ?? []);
    setStartDate(rule?.startDate ?? todayISO());
    setEndDate(rule?.endDate ?? '');
    setAdvanced(false);
  }, [open, rule]);

  // Escolheu outro dia da semana -> a "próxima data" acompanha.
  const pickWeekday = (wd: number) => {
    setWeekday(wd);
    if (!nextDate || weekdayISO(nextDate) !== wd) setNextDate(nextWeekdayOnOrAfter(todayISO(), wd));
  };
  // Escolheu uma data -> o dia da semana acompanha.
  const pickNextDate = (d: string) => {
    setNextDate(d);
    if (d) setWeekday(weekdayISO(d));
  };

  const body = () => ({
    weekday,
    intervalWeeks: interval,
    anchorDate: interval === 2 ? nextDate : nextWeekdayOnOrAfter(startDate || todayISO(), weekday),
    startTime: time,
    priceCents: price,
    extras: cleanExtras(extras),
    startDate: startDate || todayISO(),
    endDate: endDate || null,
  });

  const save = useApiMutation(
    () =>
      rule
        ? api<RuleMutationResult>(`/rules/${rule.id}`, { method: 'PATCH', body: body() })
        : api<RuleMutationResult>(`/clients/${clientId}/rules`, { method: 'POST', body: body() }),
    {
      success: (r) => {
        skippedWarning(r);
        return rule ? 'Dia fixo atualizado. Os próximos dias foram ajustados.' : 'Dia fixo criado';
      },
    },
  );
  const remove = useApiMutation(() => api<RuleMutationResult>(`/rules/${rule!.id}`, { method: 'DELETE' }), {
    success: 'Dia fixo removido. Os dias já feitos continuam no histórico.',
  });

  const total = price + extras.reduce((acc, e) => acc + e.priceCents, 0);

  return (
    <>
      <Sheet
        open={open}
        onOpenChange={onOpenChange}
        title={rule ? 'Editar dia fixo' : 'Novo dia fixo'}
        description="Os atendimentos são criados sozinhos na agenda"
        footer={
          <Button
            size="lg"
            block
            loading={save.isPending}
            disabled={interval === 2 && !nextDate}
            onClick={() => save.mutate(undefined, { onSuccess: () => onOpenChange(false) })}
          >
            Salvar · {formatBRL(total)} por dia
          </Button>
        }
      >
        <div className="space-y-5">
          <div className="space-y-2">
            <span className="block text-[15px] font-semibold">Dia da semana</span>
            <ChoiceGrid columns={7} value={weekday} onChange={pickWeekday} options={WEEKDAYS} />
          </div>

          <div className="space-y-2">
            <span className="block text-[15px] font-semibold">Com que frequência?</span>
            <Segmented
              size="lg"
              value={interval}
              onChange={setIntervalWeeks}
              options={[
                { value: 1, label: 'Toda semana' },
                { value: 2, label: 'A cada 15 dias' },
              ]}
            />
          </div>

          {interval === 2 ? (
            <Field label="Qual a próxima data que você vai?" hint="Usamos essa data para saber quais semanas são as suas.">
              <Input type="date" value={nextDate} onChange={(e) => pickNextDate(e.target.value)} />
            </Field>
          ) : null}

          <div className="grid grid-cols-2 gap-3">
            <Field label="Horário">
              <Input type="time" value={time} onChange={(e) => setTime(e.target.value)} />
            </Field>
            <Field label="Valor da diária">
              <MoneyInput value={price} onChange={setPrice} />
            </Field>
          </div>

          <div className="space-y-2">
            <span className="block text-[15px] font-semibold">Extras de sempre</span>
            <ExtrasEditor value={extras} onChange={setExtras} />
          </div>

          <button
            type="button"
            onClick={() => setAdvanced((v) => !v)}
            className="flex min-h-11 items-center gap-1 font-semibold text-primary"
          >
            Começo e fim <ChevronDown className={advanced ? 'size-5 rotate-180' : 'size-5'} />
          </button>
          {advanced ? (
            <div className="grid grid-cols-2 gap-3">
              <Field label="Começa em">
                <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
              </Field>
              <Field label="Termina em" hint="Deixe vazio se não tem fim">
                <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
              </Field>
            </div>
          ) : null}

          {rule ? (
            <Button variant="danger" block onClick={() => setConfirmDelete(true)}>
              Remover este dia fixo
            </Button>
          ) : null}
        </div>
      </Sheet>
      <ConfirmSheet
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="Remover dia fixo?"
        text="Os próximos dias agendados saem da agenda. O que já foi feito ou pago continua no histórico."
        confirmLabel="Sim, remover"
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

/** Próxima data (a partir de hoje) que segue a âncora da regra quinzenal. */
function nextAnchorOccurrence(rule: RuleDTO): string {
  const today = todayISO();
  let d = rule.anchorDate;
  const step = rule.intervalWeeks * 7;
  const toDate = (s: string) => new Date(`${s}T00:00:00Z`).getTime();
  if (d < today) {
    const weeks = Math.ceil((toDate(today) - toDate(d)) / 86_400_000 / step);
    d = new Date(toDate(d) + weeks * step * 86_400_000).toISOString().slice(0, 10);
  }
  return d;
}
