'use client';

import { Car, Fuel, Package, ShoppingBag, UtensilsCrossed } from 'lucide-react';
import { useEffect, useState } from 'react';
import { EXPENSE_CATEGORY_LABEL, todayISO, type ExpenseCategory, type ExpenseDTO } from '@app/shared';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/input';
import { MoneyInput } from '@/components/ui/money-input';
import { ChoiceGrid } from '@/components/ui/segmented';
import { Sheet } from '@/components/ui/sheet';
import { api } from '@/lib/api';
import { keys, useApiMutation } from '@/lib/queries';

export const CATEGORY_ICON: Record<ExpenseCategory, React.ReactNode> = {
  GASOLINA: <Fuel />,
  PRODUTOS: <ShoppingBag />,
  ALIMENTACAO: <UtensilsCrossed />,
  TRANSPORTE: <Car />,
  OUTROS: <Package />,
};

const OPTIONS = (['GASOLINA', 'PRODUTOS', 'ALIMENTACAO', 'TRANSPORTE', 'OUTROS'] as ExpenseCategory[]).map((c) => ({
  value: c,
  label: EXPENSE_CATEGORY_LABEL[c],
  icon: CATEGORY_ICON[c],
  wide: c === 'GASOLINA',
}));

export function ExpenseFormSheet({
  open,
  onOpenChange,
  expense,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  expense?: ExpenseDTO | null;
}) {
  const [category, setCategory] = useState<ExpenseCategory>('GASOLINA');
  const [amount, setAmount] = useState(0);
  const [date, setDate] = useState(todayISO());
  const [description, setDescription] = useState('');

  useEffect(() => {
    if (open) {
      setCategory(expense?.category ?? 'GASOLINA');
      setAmount(expense?.amountCents ?? 0);
      setDate(expense?.date ?? todayISO());
      setDescription(expense?.description ?? '');
    }
  }, [open, expense]);

  const save = useApiMutation(
    () => {
      const body = { category, amountCents: amount, date, description };
      return expense
        ? api(`/expenses/${expense.id}`, { method: 'PATCH', body })
        : api('/expenses', { method: 'POST', body });
    },
    { success: expense ? 'Gasto atualizado' : 'Gasto salvo', invalidate: [keys.finance] },
  );

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title={expense ? 'Editar gasto' : 'Novo gasto'}
      footer={
        <Button
          size="lg"
          block
          disabled={amount <= 0 || !date}
          loading={save.isPending}
          onClick={() => save.mutate(undefined, { onSuccess: () => onOpenChange(false) })}
        >
          Salvar gasto
        </Button>
      }
    >
      <div className="space-y-4">
        <ChoiceGrid columns={2} value={category} onChange={setCategory} options={OPTIONS} />
        <Field label="Valor">
          <MoneyInput value={amount} onChange={setAmount} />
        </Field>
        <Field label="Data">
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
        <Field label="Descrição (opcional)">
          <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Ex.: posto da esquina" />
        </Field>
      </div>
    </Sheet>
  );
}
