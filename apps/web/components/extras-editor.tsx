'use client';

import { Plus, Trash2 } from 'lucide-react';
import type { ExtraDTO } from '@app/shared';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { MoneyInput } from '@/components/ui/money-input';

export function ExtrasEditor({
  value,
  onChange,
  suggestions = ['Marmita', 'Passar roupa', 'Janelas'],
}: {
  value: ExtraDTO[];
  onChange: (v: ExtraDTO[]) => void;
  suggestions?: string[];
}) {
  const update = (i: number, patch: Partial<ExtraDTO>) => onChange(value.map((e, idx) => (idx === i ? { ...e, ...patch } : e)));
  const unused = suggestions.filter((s) => !value.some((e) => e.description.toLowerCase() === s.toLowerCase()));

  return (
    <div className="space-y-2">
      {value.map((extra, i) => (
        <div key={i} className="flex items-center gap-2 rounded-2xl border border-edge bg-white/55 p-2">
          <Input
            aria-label="Nome do extra"
            placeholder="Ex.: Marmita"
            value={extra.description}
            onChange={(e) => update(i, { description: e.target.value })}
            className="flex-[1.3]"
          />
          <MoneyInput
            aria-label="Valor do extra"
            value={extra.priceCents}
            onChange={(priceCents) => update(i, { priceCents })}
            className="flex-1"
          />
          <button
            type="button"
            aria-label="Remover extra"
            onClick={() => onChange(value.filter((_, idx) => idx !== i))}
            className="flex size-11 shrink-0 items-center justify-center rounded-full text-danger active:bg-danger-soft"
          >
            <Trash2 className="size-5" />
          </button>
        </div>
      ))}
      <div className="flex flex-wrap gap-2">
        {unused.map((s) => (
          <Button key={s} size="sm" variant="brown" onClick={() => onChange([...value, { description: s, priceCents: 0 }])}>
            <Plus /> {s}
          </Button>
        ))}
        <Button size="sm" variant="outline" onClick={() => onChange([...value, { description: '', priceCents: 0 }])}>
          <Plus /> Outro extra
        </Button>
      </div>
    </div>
  );
}

export function cleanExtras(extras: ExtraDTO[]) {
  return extras
    .filter((e) => e.description.trim())
    .map((e) => ({ description: e.description.trim(), priceCents: e.priceCents }));
}
