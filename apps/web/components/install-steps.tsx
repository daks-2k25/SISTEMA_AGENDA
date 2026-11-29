import { PlusSquare, Share } from 'lucide-react';

export function Steps({ steps }: { steps: React.ReactNode[] }) {
  return (
    <ol className="space-y-3">
      {steps.map((s, i) => (
        <li key={i} className="flex gap-3">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-ink text-base font-bold text-ink-foreground">
            {i + 1}
          </span>
          <div className="pt-0.5 text-lg leading-snug">{s}</div>
        </li>
      ))}
    </ol>
  );
}

/** Passo a passo: Safari > Compartilhar > Adicionar à Tela de Início */
export function InstallSteps() {
  return (
    <Steps
      steps={[
        <>Abra este site no <strong>Safari</strong>.</>,
        <>
          Toque no botão <strong>Compartilhar</strong> <Share className="inline size-5 align-text-bottom text-primary" /> (na
          barra de baixo).
        </>,
        <>
          Role e toque em <strong>Adicionar à Tela de Início</strong>{' '}
          <PlusSquare className="inline size-5 align-text-bottom text-primary" />.
        </>,
        <>Toque em <strong>Adicionar</strong>. Pronto: abra pelo ícone “Minha Agenda”.</>,
      ]}
    />
  );
}
