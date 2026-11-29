'use client';

import { centsFromDigits, formatBRL } from '@app/shared';
import { cn } from '@/lib/utils';
import { inputClass } from './input';

/**
 * Campo de dinheiro com máscara BRL: ela digita só números e o valor "anda" da direita
 * (8 → R$ 0,08 · 80 → R$ 0,80 · 8000 → R$ 80,00). Abre o teclado numérico do iPhone.
 */
export function MoneyInput({
  value,
  onChange,
  className,
  autoFocus,
  id,
  'aria-label': ariaLabel,
}: {
  value: number;
  onChange: (cents: number) => void;
  className?: string;
  autoFocus?: boolean;
  id?: string;
  'aria-label'?: string;
}) {
  return (
    <input
      id={id}
      aria-label={ariaLabel}
      type="text"
      inputMode="numeric"
      autoComplete="off"
      autoFocus={autoFocus}
      className={cn(inputClass, 'text-right text-lg font-semibold tabular-nums', className)}
      value={formatBRL(value)}
      onChange={(e) => onChange(centsFromDigits(e.target.value))}
      onFocus={(e) => {
        const el = e.currentTarget;
        requestAnimationFrame(() => el.setSelectionRange(el.value.length, el.value.length));
      }}
    />
  );
}
