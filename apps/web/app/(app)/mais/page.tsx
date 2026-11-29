'use client';

import { Bell, CalendarSync, ChevronRight, LogOut, Mic, Plane, Smartphone } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { PageHeader } from '@/components/page-header';
import { ConfirmSheet } from '@/components/ui/sheet';
import { api } from '@/lib/api';

const ITEMS = [
  { href: '/mais/folgas', icon: Plane, title: 'Folgas e férias', text: 'Dias em que você não vai trabalhar' },
  { href: '/mais/calendario', icon: CalendarSync, title: 'Calendário do iPhone', text: 'Ver as diárias no app Calendário' },
  { href: '/mais/lembretes', icon: Bell, title: 'Lembretes', text: 'Aviso toda noite com a agenda de amanhã' },
  { href: '/mais/siri', icon: Mic, title: 'Siri', text: '"E aí Siri, quanto ganhei?"' },
  { href: '/mais/instalar', icon: Smartphone, title: 'Colocar na Tela de Início', text: 'Abrir como um aplicativo' },
];

export default function MaisPage() {
  const [confirm, setConfirm] = useState(false);
  const [loading, setLoading] = useState(false);

  return (
    <>
      <PageHeader title="Mais" subtitle="opções." eyebrow="Ajustes" />
      <ul className="space-y-3">
        {ITEMS.map(({ href, icon: Icon, title, text }) => (
          <li key={href}>
            <Link href={href} className="flex min-h-16 items-center gap-4 glass rounded-[1.6rem] p-4 active:scale-[0.99]">
              <span className="flex size-12 items-center justify-center rounded-full bg-primary-soft text-primary">
                <Icon className="size-6" />
              </span>
              <span className="flex-1">
                <span className="block text-lg font-semibold">{title}</span>
                <span className="block text-muted-foreground">{text}</span>
              </span>
              <ChevronRight className="size-5 text-muted-foreground" />
            </Link>
          </li>
        ))}
        <li>
          <button
            type="button"
            onClick={() => setConfirm(true)}
            className="flex min-h-16 w-full items-center gap-4 glass rounded-[1.6rem] p-4 text-left active:scale-[0.99]"
          >
            <span className="flex size-12 items-center justify-center rounded-full bg-black/[0.06] text-muted-foreground">
              <LogOut className="size-6" />
            </span>
            <span className="text-lg font-semibold">Sair</span>
          </button>
        </li>
      </ul>
      <ConfirmSheet
        open={confirm}
        onOpenChange={setConfirm}
        title="Sair do app?"
        text="Você vai precisar do e-mail e da senha para entrar de novo."
        confirmLabel="Sair"
        loading={loading}
        onConfirm={async () => {
          setLoading(true);
          await api('/auth/logout', { method: 'POST' }).catch(() => undefined);
          window.location.replace('/login');
        }}
      />
    </>
  );
}
