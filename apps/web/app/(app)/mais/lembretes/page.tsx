'use client';

import { Bell, BellOff, BellRing, Info, Send } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { InstallSteps } from '@/components/install-steps';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Banner, Card, Skeleton } from '@/components/ui/card';
import { api, errorMessage } from '@/lib/api';
import { currentSubscription, isIOS, isStandalone, pushSupported, subscribePush } from '@/lib/pwa';
import { keys, useIntegrations } from '@/lib/queries';
import { useQueryClient } from '@tanstack/react-query';

type State = 'checking' | 'needs-install' | 'unsupported' | 'off' | 'on' | 'denied';

export default function LembretesPage() {
  const info = useIntegrations();
  const qc = useQueryClient();
  const [state, setState] = useState<State>('checking');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    (async () => {
      if (isIOS() && !isStandalone()) return setState('needs-install');
      if (!pushSupported()) return setState('unsupported');
      if (Notification.permission === 'denied') return setState('denied');
      const sub = await currentSubscription().catch(() => null);
      setState(sub ? 'on' : 'off');
    })();
  }, []);

  async function enable() {
    if (!info.data?.push.publicKey) return;
    setBusy(true);
    try {
      const sub = await subscribePush(info.data.push.publicKey);
      await api('/push/subscribe', { method: 'POST', body: sub.toJSON() });
      setState('on');
      qc.invalidateQueries({ queryKey: keys.integrations });
      toast.success('Lembretes ativados!');
    } catch (err) {
      if (Notification.permission === 'denied') setState('denied');
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function disable() {
    setBusy(true);
    try {
      const sub = await currentSubscription();
      if (sub) {
        await api('/push/unsubscribe', { method: 'POST', body: { endpoint: sub.endpoint } });
        await sub.unsubscribe();
      }
      setState('off');
      toast.success('Lembretes desativados');
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function test() {
    setBusy(true);
    try {
      await api('/push/test', { method: 'POST' });
      toast.success('Notificação enviada. Ela chega em alguns segundos.');
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader title="Lembretes" subtitle="das diárias." back="/mais" />
      <div className="space-y-4">
        <Card className="space-y-2">
          <p className="text-lg">Todo dia às <strong>20h</strong> você recebe:</p>
          <ul className="list-disc space-y-1 pl-6 text-lg">
            <li>a agenda de amanhã (ex.: “Amanhã: Caryn às 8h”);</li>
            <li>o aviso se amanhã for feriado;</li>
            <li>quanto ainda tem a receber.</li>
          </ul>
        </Card>

        {info.isLoading || state === 'checking' ? (
          <Skeleton className="h-32 w-full rounded-2xl" />
        ) : !info.data?.push.configured ? (
          <Banner icon={<Info />}>Os lembretes ainda não foram configurados no servidor (faltam as chaves VAPID).</Banner>
        ) : state === 'needs-install' ? (
          <Card className="space-y-4">
            <Banner icon={<Info />}>
              No iPhone, os lembretes só funcionam com o app aberto pela <strong>Tela de Início</strong> (iOS 16.4 ou mais novo).
            </Banner>
            <InstallSteps />
            <p className="text-muted-foreground">Depois, abra o app pelo ícone e volte aqui em Mais &gt; Lembretes.</p>
          </Card>
        ) : state === 'unsupported' ? (
          <Banner icon={<Info />}>Este aparelho ou navegador não aceita notificações. Atualize o iPhone para o iOS 16.4 ou mais novo.</Banner>
        ) : state === 'denied' ? (
          <Banner icon={<BellOff />}>
            As notificações estão bloqueadas. Vá em <strong>Ajustes &gt; Notificações &gt; Minha Agenda</strong> e ative “Permitir
            Notificações”.
          </Banner>
        ) : state === 'off' ? (
          <Button size="lg" block loading={busy} onClick={enable}>
            <Bell /> Ativar lembretes
          </Button>
        ) : (
          <div className="space-y-3">
            <Banner tone="primary" icon={<BellRing />}>
              Lembretes ativados neste aparelho.
            </Banner>
            <Button size="lg" block variant="soft" loading={busy} onClick={test}>
              <Send /> Enviar notificação de teste
            </Button>
            <Button block variant="outline" disabled={busy} onClick={disable}>
              <BellOff /> Desativar lembretes
            </Button>
          </div>
        )}
      </div>
    </>
  );
}
