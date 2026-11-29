'use client';

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatBRL, formatBRLShort, type FinanceSeriesPoint } from '@app/shared';

const SERIES = [
  { key: 'received', label: 'Recebido', color: 'var(--chart-1)' },
  { key: 'expenses', label: 'Gastos', color: 'var(--chart-2)' },
] as const;

/** Barras agrupadas: recebido x gastos por semana/mês (um eixo só, ambos em R$). */
export function FinanceChart({ series }: { series: FinanceSeriesPoint[] }) {
  const data = series.map((p) => ({ label: p.label, received: p.receivedCents / 100, expenses: p.expensesCents / 100 }));
  if (series.every((p) => p.receivedCents === 0 && p.expensesCents === 0)) {
    return (
      <p className="rounded-2xl border border-dashed border-black/10 bg-white/30 px-4 py-6 text-center text-muted-foreground">
        Ainda não tem valores recebidos nem gastos neste período.
      </p>
    );
  }
  return (
    <div>
      <div className="mb-2 flex gap-4 text-sm font-medium text-muted-foreground" aria-hidden>
        {SERIES.map((s) => (
          <span key={s.key} className="flex items-center gap-1.5">
            <span className="size-3 rounded-sm" style={{ background: s.color }} /> {s.label}
          </span>
        ))}
      </div>
      <div className="h-56 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} barGap={2} barCategoryGap="28%" margin={{ top: 4, right: 4, left: -8, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: 'var(--muted-foreground)', fontSize: 13 }} />
            <YAxis
              tickLine={false}
              axisLine={false}
              width={56}
              tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
              tickFormatter={(v: number) => formatBRLShort(Math.round(v * 100)).replace('R$ ', '')}
            />
            <Tooltip
              cursor={{ fill: 'var(--muted)', opacity: 0.6 }}
              formatter={(value, name) => [formatBRL(Math.round(Number(value) * 100)), name]}
              contentStyle={{ borderRadius: 12, border: '1px solid var(--border)', fontSize: 15, color: 'var(--foreground)' }}
              labelStyle={{ fontWeight: 600 }}
            />
            {SERIES.map((s) => (
              <Bar key={s.key} dataKey={s.key} name={s.label} fill={s.color} radius={[4, 4, 0, 0]} maxBarSize={22} />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
      {/* Visão em tabela para leitores de tela */}
      <table className="sr-only">
        <caption>Recebido e gastos por período</caption>
        <thead>
          <tr>
            <th>Período</th>
            <th>Recebido</th>
            <th>Gastos</th>
          </tr>
        </thead>
        <tbody>
          {series.map((p) => (
            <tr key={p.from}>
              <td>{p.label}</td>
              <td>{formatBRL(p.receivedCents)}</td>
              <td>{formatBRL(p.expensesCents)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
