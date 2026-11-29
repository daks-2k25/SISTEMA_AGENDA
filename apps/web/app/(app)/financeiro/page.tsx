'use client';

import { ChevronRight, FileSpreadsheet, FileText, Plus, Receipt, Trash2 } from 'lucide-react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useState } from 'react';
import { toast } from 'sonner';
import {
  EXPENSE_CATEGORY_LABEL,
  addMonthsISO,
  endOfMonthISO,
  endOfWeekISO,
  formatBRL,
  formatDateBR,
  formatShortDate,
  startOfMonthISO,
  startOfWeekISO,
  todayISO,
  type ExpenseDTO,
} from '@app/shared';
import { CATEGORY_ICON, ExpenseFormSheet } from '@/components/expense-form-sheet';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Card, EmptyState, Skeleton } from '@/components/ui/card';
import { Field, Input } from '@/components/ui/input';
import { ConfirmSheet } from '@/components/ui/sheet';
import { api } from '@/lib/api';
import { shareOrDownload } from '@/lib/download';
import { keys, useApiMutation, useExpenses, useFinanceSummary } from '@/lib/queries';
import { cn } from '@/lib/utils';

const FinanceChart = dynamic(() => import('@/components/finance-chart').then((m) => m.FinanceChart), {
  ssr: false,
  loading: () => <Skeleton className="h-60 w-full" />,
});

type Preset = 'week' | 'month' | 'last' | 'custom';

function rangeFor(p: Preset, custom: { from: string; to: string }) {
  const today = todayISO();
  if (p === 'week') return { from: startOfWeekISO(today), to: endOfWeekISO(today) };
  if (p === 'month') return { from: startOfMonthISO(today), to: endOfMonthISO(today) };
  if (p === 'last') {
    const s = addMonthsISO(startOfMonthISO(today), -1);
    return { from: s, to: endOfMonthISO(s) };
  }
  return custom.from <= custom.to ? custom : { from: custom.to, to: custom.from };
}

function Stat({ label, value, tone, href }: { label: string; value: number; tone: string; href?: string }) {
  const body = (
    <>
      <p className="text-sm font-semibold opacity-80">{label}</p>
      <p className="text-[22px] font-bold tabular-nums">{formatBRL(value)}</p>
    </>
  );
  const cls = cn('rounded-2xl p-4', tone);
  return href ? (
    <Link href={href} className={cn(cls, 'relative block')}>
      {body}
      <ChevronRight className="absolute right-3 top-4 size-5 opacity-60" />
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

export default function FinanceiroPage() {
  const [preset, setPreset] = useState<Preset>('month');
  const [custom, setCustom] = useState({ from: startOfMonthISO(todayISO()), to: todayISO() });
  const { from, to } = rangeFor(preset, custom);
  const summary = useFinanceSummary(from, to);
  const expenses = useExpenses(from, to);
  const [expenseOpen, setExpenseOpen] = useState(false);
  const [editing, setEditing] = useState<ExpenseDTO | null>(null);
  const [deleting, setDeleting] = useState<ExpenseDTO | null>(null);
  const [exporting, setExporting] = useState<'csv' | 'pdf' | null>(null);

  const remove = useApiMutation((id: string) => api(`/expenses/${id}`, { method: 'DELETE' }), {
    success: 'Gasto excluído',
    invalidate: [keys.finance],
  });

  async function exportFile(kind: 'csv' | 'pdf') {
    setExporting(kind);
    try {
      await shareOrDownload(
        `/finance/export.${kind}?from=${from}&to=${to}`,
        `financeiro_${from}_${to}.${kind}`,
        kind === 'pdf' ? 'application/pdf' : 'text/csv',
      );
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setExporting(null);
    }
  }

  const s = summary.data;
  const maxClient = Math.max(1, ...(s?.byClient.map((c) => c.expectedCents) ?? [1]));

  return (
    <>
      <PageHeader
        title="Finanças"
        subtitle="do período."
        eyebrow="Ganhos e gastos"
        action={
          <Button size="sm" onClick={() => { setEditing(null); setExpenseOpen(true); }}>
            <Plus /> Gasto
          </Button>
        }
      />
      <div className="space-y-5">
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
          {(
            [
              ['week', 'Esta semana'],
              ['month', 'Este mês'],
              ['last', 'Mês passado'],
              ['custom', 'Personalizado'],
            ] as Array<[Preset, string]>
          ).map(([p, label]) => (
            <button
              key={p}
              type="button"
              onClick={() => setPreset(p)}
              className={cn(
                'min-h-11 shrink-0 rounded-full px-4 font-semibold',
                preset === p ? 'bg-ink text-ink-foreground' : 'glass text-foreground',
              )}
            >
              {label}
            </button>
          ))}
        </div>
        {preset === 'custom' ? (
          <div className="grid grid-cols-2 gap-3">
            <Field label="De">
              <Input type="date" value={custom.from} onChange={(e) => setCustom((c) => ({ ...c, from: e.target.value }))} />
            </Field>
            <Field label="Até">
              <Input type="date" value={custom.to} onChange={(e) => setCustom((c) => ({ ...c, to: e.target.value }))} />
            </Field>
          </div>
        ) : (
          <p className="-mt-2 text-muted-foreground">
            {formatDateBR(from)} a {formatDateBR(to)}
          </p>
        )}

        {summary.isLoading || !s ? (
          <div className="grid grid-cols-2 gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-20 rounded-2xl" />
            ))}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3">
              <Stat label="Recebido" value={s.receivedCents} tone="bg-success-soft text-success" />
              <Stat label="A receber" value={s.receivableCents} tone="bg-warning-soft text-warning" href="/a-receber" />
              <Stat label="Gastos" value={s.expensesCents} tone="bg-secondary-soft text-secondary" />
              <Stat
                label="Lucro"
                value={s.profitCents}
                tone={s.profitCents >= 0 ? 'hero-ink' : 'bg-danger-soft text-danger'}
              />
            </div>
            <p className="-mt-2 text-muted-foreground">
              Previsto no período (agendado + feito): <strong className="whitespace-nowrap text-foreground">{formatBRL(s.expectedCents)}</strong>
            </p>

            <Card>
              <h2 className="mb-2 text-lg font-bold">Recebido x gastos por {s.granularity === 'week' ? 'semana' : 'mês'}</h2>
              <FinanceChart series={s.series} />
            </Card>

            <Card>
              <h2 className="mb-3 text-lg font-bold">Ganho por cliente</h2>
              {s.byClient.length === 0 ? (
                <p className="text-muted-foreground">Nenhuma diária no período.</p>
              ) : (
                <ul className="space-y-3">
                  {s.byClient.map((c) => (
                    <li key={c.clientId}>
                      <div className="flex justify-between gap-2">
                        <span className="font-semibold">
                          {c.name} <span className="font-normal text-muted-foreground">· {c.count}x</span>
                        </span>
                        <span className="tabular-nums">
                          {formatBRL(c.receivedCents)}
                          <span className="text-muted-foreground"> / {formatBRL(c.expectedCents)}</span>
                        </span>
                      </div>
                      <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-black/[0.07]" aria-hidden>
                        <div className="flex h-full gap-[2px]" style={{ width: `${(c.expectedCents / maxClient) * 100}%` }}>
                          <div className="h-full rounded-l-full bg-[var(--chart-1)]" style={{ width: `${(c.receivedCents / Math.max(1, c.expectedCents)) * 100}%` }} />
                          <div className="h-full flex-1 rounded-r-full bg-primary-soft" />
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
              <p className="mt-3 text-sm text-muted-foreground">Recebido / previsto</p>
            </Card>

            <Card>
              <h2 className="mb-3 text-lg font-bold">Gastos por categoria</h2>
              {s.expensesByCategory.length === 0 ? (
                <p className="text-muted-foreground">Nenhum gasto no período.</p>
              ) : (
                <ul className="space-y-2">
                  {s.expensesByCategory.map((c) => (
                    <li key={c.category} className="flex items-center gap-3">
                      <span className="flex size-10 items-center justify-center rounded-full bg-secondary-soft text-secondary [&_svg]:size-5">
                        {CATEGORY_ICON[c.category]}
                      </span>
                      <span className="flex-1 font-semibold">{EXPENSE_CATEGORY_LABEL[c.category]}</span>
                      <span className="tabular-nums">{formatBRL(c.totalCents)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </>
        )}

        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold">Gastos do período</h2>
            <Button size="sm" variant="soft" onClick={() => { setEditing(null); setExpenseOpen(true); }}>
              <Plus /> Gasto
            </Button>
          </div>
          {expenses.isLoading ? (
            <Skeleton className="h-32 w-full rounded-2xl" />
          ) : !expenses.data?.length ? (
            <EmptyState icon={<Receipt />} title="Nenhum gasto" text="Registre a gasolina e os produtos para ver o lucro de verdade." />
          ) : (
            <ul className="divide-y glass rounded-[1.6rem]">
              {expenses.data.map((e) => (
                <li key={e.id} className="flex items-center gap-3 p-3">
                  <button
                    type="button"
                    className="flex min-h-12 flex-1 items-center gap-3 text-left"
                    onClick={() => { setEditing(e); setExpenseOpen(true); }}
                  >
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary-soft text-secondary [&_svg]:size-5">
                      {CATEGORY_ICON[e.category]}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">{EXPENSE_CATEGORY_LABEL[e.category]}</span>
                      <span className="block truncate text-sm text-muted-foreground">
                        {formatShortDate(e.date)}
                        {e.description ? ` · ${e.description}` : ''}
                      </span>
                    </span>
                    <span className="font-semibold tabular-nums">{formatBRL(e.amountCents)}</span>
                  </button>
                  <button
                    type="button"
                    aria-label="Excluir gasto"
                    onClick={() => setDeleting(e)}
                    className="flex size-11 items-center justify-center rounded-full text-danger active:bg-danger-soft"
                  >
                    <Trash2 className="size-5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="grid grid-cols-2 gap-3 pt-2">
          <Button variant="outline" size="lg" loading={exporting === 'csv'} onClick={() => exportFile('csv')}>
            <FileSpreadsheet /> Exportar CSV
          </Button>
          <Button variant="outline" size="lg" loading={exporting === 'pdf'} onClick={() => exportFile('pdf')}>
            <FileText /> Exportar PDF
          </Button>
        </section>
      </div>

      <ExpenseFormSheet open={expenseOpen} onOpenChange={setExpenseOpen} expense={editing} />
      <ConfirmSheet
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="Excluir gasto?"
        text={deleting ? `${EXPENSE_CATEGORY_LABEL[deleting.category]} · ${formatBRL(deleting.amountCents)}` : ''}
        confirmLabel="Sim, excluir"
        danger
        loading={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting.id, { onSuccess: () => setDeleting(null) })}
      />
    </>
  );
}
