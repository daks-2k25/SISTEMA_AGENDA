'use client';

import { useEffect, useState } from 'react';
import type { ClientDTO } from '@app/shared';
import { Button } from '@/components/ui/button';
import { Field, Input, Textarea } from '@/components/ui/input';
import { Sheet } from '@/components/ui/sheet';
import { api } from '@/lib/api';
import { keys, useApiMutation } from '@/lib/queries';

export function ClientFormSheet({
  open,
  onOpenChange,
  client,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  client?: ClientDTO | null;
  onSaved?: (c: ClientDTO) => void;
}) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (open) {
      setName(client?.name ?? '');
      setPhone(client?.phone ?? '');
      setAddress(client?.address ?? '');
      setNotes(client?.notes ?? '');
    }
  }, [open, client]);

  const save = useApiMutation(
    () =>
      client
        ? api<ClientDTO>(`/clients/${client.id}`, { method: 'PATCH', body: { name, phone, address, notes } })
        : api<ClientDTO>('/clients', { method: 'POST', body: { name, phone, address, notes } }),
    { success: client ? 'Cliente atualizada' : 'Cliente criada', invalidate: [keys.clients, keys.appointments] },
  );

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title={client ? 'Editar cliente' : 'Nova cliente'}
      footer={
        <Button
          size="lg"
          block
          disabled={!name.trim()}
          loading={save.isPending}
          onClick={() =>
            save.mutate(undefined, {
              onSuccess: (c) => {
                onOpenChange(false);
                onSaved?.(c);
              },
            })
          }
        >
          Salvar
        </Button>
      }
    >
      <div className="space-y-4">
        <Field label="Nome">
          <Input value={name} onChange={(e) => setName(e.target.value)} autoCapitalize="words" placeholder="Ex.: Emily" />
        </Field>
        <Field label="Telefone (WhatsApp)" hint="Com DDD. Ex.: 11 98765-4321">
          <Input type="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="(11) 98765-4321" />
        </Field>
        <Field label="Endereço" hint="Usado nos botões do Maps e do Waze">
          <Textarea
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="min-h-20"
            placeholder="Rua, número, bairro, cidade"
          />
        </Field>
        <Field label="Observações" hint="Chave, alarme, pets, produtos…">
          <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Ex.: chave com o porteiro; cachorro bravo" />
        </Field>
      </div>
    </Sheet>
  );
}
