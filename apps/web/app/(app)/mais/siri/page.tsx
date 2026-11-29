'use client';

import { Copy, Info } from 'lucide-react';
import { toast } from 'sonner';
import { Steps } from '@/components/install-steps';
import { PageHeader } from '@/components/page-header';
import { Banner, Card, Skeleton } from '@/components/ui/card';
import { copyText } from '@/lib/download';
import { useIntegrations } from '@/lib/queries';

function CopyRow({ label, value }: { label: string; value: string }) {
  return (
    <button
      type="button"
      onClick={async () => ((await copyText(value)) ? toast.success(`${label} copiado`) : toast.error('Não deu para copiar'))}
      className="flex min-h-14 w-full items-center gap-3 rounded-2xl border border-edge bg-white/55 px-4 py-2 text-left active:bg-white"
    >
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-muted-foreground">{label}</span>
        <span className="block break-all font-mono text-[15px]">{value}</span>
      </span>
      <Copy className="size-5 shrink-0 text-primary" />
    </button>
  );
}

export default function SiriPage() {
  const info = useIntegrations();
  const s = info.data?.shortcuts;

  return (
    <>
      <PageHeader title="Siri" subtitle="e Atalhos." back="/mais" />
      <div className="space-y-4">
        <p className="text-lg">
          Pergunte para a Siri: <strong>“E aí Siri, quanto ganhei?”</strong> ou <strong>“E aí Siri, minha agenda”</strong>.
        </p>

        {info.isLoading ? (
          <Skeleton className="h-48 w-full rounded-2xl" />
        ) : !s?.configured ? (
          <Banner icon={<Info />}>A Siri ainda não foi configurada no servidor (falta a variável SHORTCUTS_API_KEY).</Banner>
        ) : (
          <>
            <Card className="space-y-2">
              <h2 className="text-lg font-bold">Seus dados (toque para copiar)</h2>
              <CopyRow label="Chave" value={s.apiKey!} />
              <CopyRow label="Link “Quanto ganhei” (mês)" value={s.resumoMesUrl} />
              <CopyRow label="Link “Quanto ganhei” (semana)" value={s.resumoSemanaUrl} />
              <CopyRow label="Link “Minha agenda” (amanhã)" value={s.agendaAmanhaUrl} />
              <CopyRow label="Link “Minha agenda” (hoje)" value={s.agendaHojeUrl} />
            </Card>

            <Card className="space-y-4">
              <h2 className="text-lg font-bold">Criar o atalho “Quanto ganhei”</h2>
              <Steps
                steps={[
                  <>Abra o app <strong>Atalhos</strong> e toque em <strong>+</strong>.</>,
                  <>Toque em <strong>Adicionar Ação</strong>, busque <strong>Obter Conteúdo do URL</strong> e escolha.</>,
                  <>No campo URL, cole o link <strong>“Quanto ganhei” (mês)</strong>.</>,
                  <>
                    Toque na setinha <strong>›</strong> da ação: Método <strong>GET</strong>. Em <strong>Cabeçalhos</strong>, toque
                    em “Adicionar novo cabeçalho”: chave <strong>x-api-key</strong> e valor = a <strong>Chave</strong> acima.
                  </>,
                  <>Adicione a ação <strong>Falar Texto</strong> (ela usa o resultado automaticamente).</>,
                  <>Toque no nome lá em cima e chame de <strong>Quanto ganhei</strong>. Pronto!</>,
                ]}
              />
            </Card>

            <Card className="space-y-2">
              <h2 className="text-lg font-bold">Criar o atalho “Minha agenda”</h2>
              <p className="text-lg">
                Faça igual, usando o link <strong>“Minha agenda” (amanhã)</strong> e chame de <strong>Minha agenda</strong>.
              </p>
            </Card>

            <Banner tone="muted" icon={<Info />}>
              Não compartilhe a chave: com ela dá para ouvir seus ganhos e sua agenda.
            </Banner>
          </>
        )}
      </div>
    </>
  );
}
