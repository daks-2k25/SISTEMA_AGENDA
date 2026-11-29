'use client';

import { Banknote, CircleEllipsis, Landmark, QrCode } from 'lucide-react';
import { formatBRL, type PaymentMethod } from '@app/shared';
import { Sheet } from '@/components/ui/sheet';
import { cn } from '@/lib/utils';

const METHODS: Array<{ value: PaymentMethod; label: string; icon: React.ReactNode }> = [
  { value: 'PIX', label: 'Pix', icon: <QrCode /> },
  { value: 'DINHEIRO', label: 'Dinheiro', icon: <Banknote /> },
  { value: 'TRANSFERENCIA', label: 'Transferência', icon: <Landmark /> },
  { value: 'OUTRO', label: 'Outro', icon: <CircleEllipsis /> },
];

export function PayMethodSheet({
  open,
  onOpenChange,
  amountCents,
  title = 'Como você recebeu?',
  onPick,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  amountCents?: number;
  title?: string;
  onPick: (method: PaymentMethod) => void;
}) {
  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description={amountCents !== undefined ? `Valor: ${formatBRL(amountCents)}` : undefined}
    >
      <div className="grid grid-cols-2 gap-3 pb-2">
        {METHODS.map((m, i) => (
          <button
            key={m.value}
            type="button"
            onClick={() => {
              onPick(m.value);
              onOpenChange(false);
            }}
            className={cn(
              'flex min-h-20 flex-col items-center justify-center gap-1.5 rounded-[1.4rem] text-lg font-semibold active:scale-[0.98] [&_svg]:size-7',
              i === 0 ? 'col-span-2 bg-primary text-primary-foreground shadow-[0_12px_24px_-12px_rgba(214,69,122,0.9)]' : 'glass',
            )}
          >
            {m.icon}
            {m.label}
          </button>
        ))}
      </div>
    </Sheet>
  );
}
