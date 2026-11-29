'use client';

import { ChevronLeft } from 'lucide-react';
import Link from 'next/link';
import { Eyebrow } from '@/components/ui/card';
import { cn } from '@/lib/utils';

/**
 * Cabeçalho das páginas no estilo da referência: etiqueta com pontinho + título grande,
 * com a segunda parte (subtitle) em cinza claro.
 */
export function PageHeader({
  title,
  subtitle,
  eyebrow,
  back,
  action,
  className,
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  eyebrow?: React.ReactNode;
  back?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <header className={cn('-mx-4 mb-4 px-4 pt-safe', className)}>
      <div className="flex min-h-14 items-center gap-2 pt-3">
        {back ? (
          <Link
            href={back}
            aria-label="Voltar"
            className="glass flex size-11 items-center justify-center rounded-full text-foreground active:scale-95"
          >
            <ChevronLeft className="size-6" />
          </Link>
        ) : eyebrow ? (
          <Eyebrow>{eyebrow}</Eyebrow>
        ) : null}
        <div className="flex-1" />
        {action}
      </div>
      <div className="pt-3">
        {back && eyebrow ? <Eyebrow className="mb-3">{eyebrow}</Eyebrow> : null}
        <h1 className="text-[32px] font-semibold leading-[1.08]">
          <span className="block">{title}</span>
          {subtitle ? <span className="block text-title-muted">{subtitle}</span> : null}
        </h1>
      </div>
    </header>
  );
}
