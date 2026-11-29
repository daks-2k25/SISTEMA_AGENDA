'use client';

import { AlertTriangle, CalendarPlus, MapPin, MessageCircle, Navigation, Pencil, Phone, Trash2 } from 'lucide-react';
import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import type { RuleDTO } from '@app/shared';
import { ClientFormSheet } from '@/components/client-form-sheet';
import { PageHeader } from '@/components/page-header';
import { RuleFormSheet } from '@/components/rule-form-sheet';
import { ruleSummary } from '@/components/rule-summary';
import { Button, LinkButton } from '@/components/ui/button';
import { Banner, Card, EmptyState, Skeleton } from '@/components/ui/card';
import { ConfirmSheet } from '@/components/ui/sheet';
import { api } from '@/lib/api';
import { formatPhone, mapsUrl, wazeUrl, whatsappUrl } from '@/lib/links';
import { keys, useApiMutation, useClient } from '@/lib/queries';

export default function ClienteDetalhePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const client = useClient(id);
  const [editOpen, setEditOpen] = useState(false);
  const [ruleOpen, setRuleOpen] = useState(false);
  const [rule, setRule] = useState<RuleDTO | null>(null);
  const [confirmToggle, setConfirmToggle] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const c = client.data;
  const toggle = useApiMutation(() => api(`/clients/${id}`, { method: 'PATCH', body: { active: !c?.active } }), {
    success: c?.active ? 'Cliente desativada' : 'Cliente ativada',
  });
  const remove = useApiMutation(() => api(`/clients/${id}`, { method: 'DELETE' }), {
    success: 'Cliente excluída',
    invalidate: [keys.clients, keys.appointments],
  });

  if (client.isLoading) {
    return (
      <>
        <PageHeader title="…" back="/clientes" />
        <div className="space-y-3">
          <Skeleton className="h-28 w-full rounded-2xl" />
          <Skeleton className="h-40 w-full rounded-2xl" />
        </div>
      </>
    );
  }
  if (!c) {
    return (
      <>
        <PageHeader title="Cliente" back="/clientes" />
        <EmptyState title="Cliente não encontrada" />
      </>
    );
  }

  const wa = whatsappUrl(c.phone);
  const maps = mapsUrl(c.address);
  const waze = wazeUrl(c.address);

  return (
    <>
      <PageHeader
        title={c.name}
        subtitle={c.active ? undefined : 'Inativa'}
        back="/clientes"
        action={
          <Button size="icon" variant="soft" aria-label="Editar cliente" onClick={() => setEditOpen(true)}>
            <Pencil />
          </Button>
        }
      />
      <div className="space-y-5">
        {c.incomplete ? (
          <Banner icon={<AlertTriangle />}>Complete os dados: falta o valor da diária no dia fixo.</Banner>
        ) : null}

        <div className="grid grid-cols-3 gap-2">
          <LinkButton variant="soft" href={wa ?? undefined} target="_blank" rel="noopener noreferrer" disabled={!wa} className="min-h-20 flex-col gap-1 rounded-[1.4rem] text-sm">
            <MessageCircle className="size-6" /> WhatsApp
          </LinkButton>
          <LinkButton variant="brown" href={maps ?? undefined} target="_blank" rel="noopener noreferrer" disabled={!maps} className="min-h-20 flex-col gap-1 rounded-[1.4rem] text-sm">
            <MapPin className="size-6" /> Maps
          </LinkButton>
          <LinkButton variant="brown" href={waze ?? undefined} target="_blank" rel="noopener noreferrer" disabled={!waze} className="min-h-20 flex-col gap-1 rounded-[1.4rem] text-sm">
            <Navigation className="size-6" /> Waze
          </LinkButton>
        </div>
        {wa ? null : <p className="-mt-3 text-sm text-muted-foreground">Cadastre telefone e endereço para liberar os botões.</p>}

        <Card className="space-y-3">
          <div>
            <p className="text-sm font-semibold text-muted-foreground">Telefone</p>
            <p className="flex items-center gap-2 text-lg">
              <Phone className="size-4 text-muted-foreground" /> {c.phone ? formatPhone(c.phone) : '—'}
            </p>
          </div>
          <div>
            <p className="text-sm font-semibold text-muted-foreground">Endereço</p>
            <p className="whitespace-pre-line text-lg">{c.address || '—'}</p>
          </div>
          <div>
            <p className="text-sm font-semibold text-muted-foreground">Observações</p>
            <p className="whitespace-pre-line text-lg">{c.notes || '—'}</p>
          </div>
        </Card>

        <section className="space-y-3">
          <h2 className="text-lg font-bold">Dias fixos</h2>
          {c.rules.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-black/10 bg-white/30 px-4 py-4 text-muted-foreground">Nenhum dia fixo. Adicione abaixo.</p>
          ) : (
            c.rules.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => {
                  setRule(r);
                  setRuleOpen(true);
                }}
                className="flex w-full items-center justify-between gap-3 glass rounded-[1.6rem] p-4 text-left active:scale-[0.99]"
              >
                <div>
                  <p className="text-lg font-semibold">{ruleSummary(r)}</p>
                  {r.extras.length ? (
                    <p className="text-muted-foreground">Extras: {r.extras.map((e) => e.description).join(', ')}</p>
                  ) : null}
                  {r.endDate ? <p className="text-sm text-muted-foreground">Até {r.endDate.split('-').reverse().join('/')}</p> : null}
                  {r.priceCents === 0 ? <p className="text-sm font-semibold text-warning">Falta o valor</p> : null}
                </div>
                <Pencil className="size-5 shrink-0 text-muted-foreground" />
              </button>
            ))
          )}
          <Button
            variant="soft"
            size="lg"
            block
            onClick={() => {
              setRule(null);
              setRuleOpen(true);
            }}
          >
            <CalendarPlus /> Adicionar dia fixo
          </Button>
        </section>

        <div className="space-y-2 pt-4">
          <Button variant="outline" block onClick={() => setConfirmToggle(true)}>
            {c.active ? 'Desativar cliente' : 'Ativar cliente'}
          </Button>
          <Button variant="danger" block onClick={() => setConfirmDelete(true)}>
            <Trash2 /> Excluir cliente
          </Button>
        </div>
      </div>

      <ClientFormSheet open={editOpen} onOpenChange={setEditOpen} client={c} />
      <RuleFormSheet open={ruleOpen} onOpenChange={setRuleOpen} clientId={c.id} rule={rule} />
      <ConfirmSheet
        open={confirmToggle}
        onOpenChange={setConfirmToggle}
        title={c.active ? 'Desativar cliente?' : 'Ativar cliente?'}
        text={
          c.active
            ? 'Os próximos dias agendados dela saem da agenda. O histórico continua.'
            : 'Os dias fixos dela voltam para a agenda.'
        }
        confirmLabel={c.active ? 'Sim, desativar' : 'Sim, ativar'}
        loading={toggle.isPending}
        onConfirm={() => toggle.mutate(undefined, { onSuccess: () => setConfirmToggle(false) })}
      />
      <ConfirmSheet
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="Excluir cliente?"
        text="Isso não pode ser desfeito. Se ela já teve diárias concluídas, prefira desativar."
        confirmLabel="Sim, excluir"
        danger
        loading={remove.isPending}
        onConfirm={() => remove.mutate(undefined, { onSuccess: () => router.replace('/clientes') })}
      />
    </>
  );
}
