'use client';

import { CheckCircle2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { InstallSteps } from '@/components/install-steps';
import { PageHeader } from '@/components/page-header';
import { Banner, Card } from '@/components/ui/card';
import { isStandalone } from '@/lib/pwa';

export default function InstalarPage() {
  const [standalone, setStandalone] = useState(false);
  useEffect(() => setStandalone(isStandalone()), []);
  return (
    <>
      <PageHeader title="Instalar" subtitle="na Tela de Início." back="/mais" />
      <div className="space-y-4">
        {standalone ? (
          <Banner tone="primary" icon={<CheckCircle2 />}>
            Tudo certo! Você já está usando o app pela Tela de Início.
          </Banner>
        ) : null}
        <Card>
          <p className="mb-4 text-lg">Assim o app abre em tela cheia, como um aplicativo de verdade, e os lembretes funcionam.</p>
          <InstallSteps />
        </Card>
      </div>
    </>
  );
}
