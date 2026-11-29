'use client';

import { CalendarPlus, Copy, Info } from 'lucide-react';
import { toast } from 'sonner';
import { Steps } from '@/components/install-steps';
import { PageHeader } from '@/components/page-header';
import { Button, LinkButton } from '@/components/ui/button';
import { Banner, Card, Skeleton } from '@/components/ui/card';
import { copyText } from '@/lib/download';
import { useIntegrations } from '@/lib/queries';

export default function CalendarioPage() {
  const info = useIntegrations();
  const cal = info.data?.calendar;

  return (
    <>
      <PageHeader title="Calendário" subtitle="do iPhone." back="/mais" />
      <div className="space-y-4">
        <p className="text-lg">Suas diárias aparecem no app <strong>Calendário</strong>, com aviso 1 hora antes.</p>

        {info.isLoading ? (
          <Skeleton className="h-40 w-full rounded-2xl" />
        ) : !cal?.configured ? (
          <Banner icon={<Info />}>
            O calendário ainda não foi configurado no servidor (falta a variável CALENDAR_TOKEN). Peça para quem instalou o app.
          </Banner>
        ) : (
          <>
            <Card className="space-y-3">
              <h2 className="text-lg font-bold">Jeito mais fácil</h2>
              <LinkButton href={cal.webcalUrl ?? undefined} size="lg" block>
                <CalendarPlus /> Adicionar ao Calendário
              </LinkButton>
              <p className="text-muted-foreground">O iPhone pergunta se você quer assinar. Toque em “Assinar”.</p>
            </Card>

            <Card className="space-y-4">
              <h2 className="text-lg font-bold">Se o botão não funcionar</h2>
              <Button
                variant="soft"
                block
                onClick={async () => {
                  if (await copyText(cal.httpsUrl!)) toast.success('Link copiado');
                  else toast.error('Não deu para copiar');
                }}
              >
                <Copy /> Copiar link
              </Button>
              <Steps
                steps={[
                  <>Abra <strong>Ajustes</strong> do iPhone.</>,
                  <>Toque em <strong>Calendário</strong> &gt; <strong>Contas</strong> &gt; <strong>Adicionar Conta</strong>.</>,
                  <>Toque em <strong>Outra</strong> &gt; <strong>Adicionar Calendário Assinado</strong>.</>,
                  <>Cole o link no campo “Servidor” e toque em <strong>Seguinte</strong> e depois <strong>Salvar</strong>.</>,
                ]}
              />
            </Card>

            <Banner tone="muted" icon={<Info />}>
              O iPhone atualiza calendários assinados de tempos em tempos (pode levar algumas horas), não na hora. Para ver
              mudanças de última hora, use este app.
            </Banner>
          </>
        )}
      </div>
    </>
  );
}
