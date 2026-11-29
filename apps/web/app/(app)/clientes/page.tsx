'use client';

import { AlertTriangle, ChevronRight, Search, UserPlus, Users } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useDeferredValue, useState } from 'react';
import { ClientFormSheet } from '@/components/client-form-sheet';
import { PageHeader } from '@/components/page-header';
import { ruleSummary } from '@/components/rule-summary';
import { Button } from '@/components/ui/button';
import { Badge, Banner, EmptyState, SkeletonList } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Segmented } from '@/components/ui/segmented';
import { useClients } from '@/lib/queries';

export default function ClientesPage() {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const deferred = useDeferredValue(search);
  const [status, setStatus] = useState<'active' | 'inactive'>('active');
  const [newOpen, setNewOpen] = useState(false);
  const clients = useClients(deferred, status);
  const incomplete = clients.data?.filter((c) => c.incomplete).length ?? 0;

  return (
    <>
      <PageHeader
        title="Clientes"
        subtitle="e dias fixos."
        eyebrow="Suas casas"
        action={
          <Button size="sm" onClick={() => setNewOpen(true)}>
            <UserPlus /> Nova
          </Button>
        }
      />
      <div className="space-y-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Buscar pelo nome"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-11"
            enterKeyHint="search"
          />
        </div>
        <Segmented
          value={status}
          onChange={setStatus}
          options={[
            { value: 'active', label: 'Ativas' },
            { value: 'inactive', label: 'Inativas' },
          ]}
        />

        {status === 'active' && incomplete > 0 ? (
          <Banner icon={<AlertTriangle />}>
            {incomplete === 1 ? '1 cliente está' : `${incomplete} clientes estão`} sem valor da diária. Toque para completar os
            dados.
          </Banner>
        ) : null}

        {clients.isLoading ? (
          <SkeletonList count={4} />
        ) : !clients.data?.length ? (
          <EmptyState
            icon={<Users />}
            title={search ? 'Ninguém com esse nome' : status === 'active' ? 'Nenhuma cliente ainda' : 'Nenhuma cliente inativa'}
            text={status === 'active' && !search ? 'Cadastre a primeira cliente para montar a agenda.' : undefined}
            action={
              status === 'active' && !search ? (
                <Button block onClick={() => setNewOpen(true)}>
                  <UserPlus /> Cadastrar cliente
                </Button>
              ) : undefined
            }
          />
        ) : (
          <ul className="space-y-3">
            {clients.data.map((c) => (
              <li key={c.id}>
                <Link href={`/clientes/${c.id}`} className="flex items-center gap-3 glass rounded-[1.6rem] p-4 active:scale-[0.99]">
                  <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary-soft text-xl font-bold text-primary">
                    {c.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xl font-bold">{c.name}</p>
                    {c.rules.length ? (
                      c.rules
                        .filter((r) => r.active)
                        .map((r) => (
                          <p key={r.id} className="text-[15px] leading-snug text-muted-foreground">
                            {ruleSummary(r)}
                          </p>
                        ))
                    ) : (
                      <p className="text-[15px] text-muted-foreground">Sem dia fixo</p>
                    )}
                    {c.incomplete ? (
                      <Badge tone="warning" className="mt-1">
                        <AlertTriangle className="size-3.5" /> Complete os dados
                      </Badge>
                    ) : null}
                  </div>
                  <ChevronRight className="size-6 text-muted-foreground" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
      <ClientFormSheet open={newOpen} onOpenChange={setNewOpen} onSaved={(c) => router.push(`/clientes/${c.id}`)} />
    </>
  );
}
