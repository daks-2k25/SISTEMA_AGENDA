'use client';

import { cn } from '@/lib/utils';

/** Grupo de botões grandes para escolher uma opção (ex.: "Semana | Mês"). */
export function Segmented<T extends string | number>({
  value,
  onChange,
  options,
  className,
  size = 'md',
}: {
  value: T;
  onChange: (v: T) => void;
  options: Array<{ value: T; label: React.ReactNode }>;
  className?: string;
  size?: 'md' | 'lg';
}) {
  return (
    <div role="radiogroup" className={cn('glass flex gap-1 rounded-full p-1', className)}>
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          onClick={() => onChange(o.value)}
          className={cn(
            'flex-1 rounded-full px-3 font-semibold transition',
            size === 'lg' ? 'min-h-14 text-lg' : 'min-h-11 text-[15px]',
            o.value === value
              ? 'bg-ink text-ink-foreground shadow-[0_6px_14px_-8px_rgba(35,26,23,0.9)]'
              : 'text-muted-foreground',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Grade de botões grandes de escolha (ex.: dias da semana, categorias). */
export function ChoiceGrid<T extends string | number>({
  value,
  onChange,
  options,
  columns = 4,
}: {
  value: T | null;
  onChange: (v: T) => void;
  options: Array<{ value: T; label: React.ReactNode; icon?: React.ReactNode; wide?: boolean }>;
  columns?: 2 | 3 | 4 | 7;
}) {
  const cols = { 2: 'grid-cols-2', 3: 'grid-cols-3', 4: 'grid-cols-4', 7: 'grid-cols-7' }[columns];
  return (
    <div role="radiogroup" className={cn('grid gap-2', cols)}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={String(o.value)}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={cn(
              'flex min-h-14 flex-col items-center justify-center gap-1 rounded-2xl border px-1 py-2 text-[15px] font-semibold transition',
              o.wide && 'col-span-full flex-row gap-2 text-base',
              active
                ? 'border-ink bg-ink text-ink-foreground shadow-[0_8px_18px_-10px_rgba(35,26,23,0.9)]'
                : 'border-edge bg-white/60 text-foreground',
            )}
          >
            {o.icon ? <span className="[&_svg]:size-6">{o.icon}</span> : null}
            <span>{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}
