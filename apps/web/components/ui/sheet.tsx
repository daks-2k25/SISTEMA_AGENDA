'use client';

import * as React from 'react';
import { Drawer } from 'vaul';
import { cn } from '@/lib/utils';

/** Bottom sheet (gaveta que sobe de baixo) — usado no lugar de modais. */
export function Sheet({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  className,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: React.ReactNode;
  description?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
}) {
  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange}>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-40 bg-ink/45 backdrop-blur-[2px]" />
        <Drawer.Content
          className={cn(
            'fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[94dvh] w-full max-w-lg flex-col rounded-t-[2rem] border-t border-edge bg-background outline-none shadow-[0_-20px_50px_-20px_rgba(35,26,23,0.5)]',
            className,
          )}
        >
          <div className="mx-auto mt-3 h-1.5 w-11 shrink-0 rounded-full bg-black/15" aria-hidden />
          <div className="shrink-0 px-5 pb-2 pt-3">
            <Drawer.Title className="text-[22px] font-semibold tracking-tight">{title}</Drawer.Title>
            {description ? (
              <Drawer.Description className="mt-0.5 text-muted-foreground">{description}</Drawer.Description>
            ) : (
              <Drawer.Description className="sr-only">{typeof title === 'string' ? title : ''}</Drawer.Description>
            )}
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-4 pt-2">{children}</div>
          {footer ? (
            <div className="shrink-0 border-t border-black/5 bg-background px-5 pt-3 pb-[calc(var(--safe-bottom)+0.75rem)]">{footer}</div>
          ) : (
            <div className="shrink-0 pb-[calc(var(--safe-bottom)+0.5rem)]" />
          )}
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}

export function ConfirmSheet({
  open,
  onOpenChange,
  title,
  text,
  confirmLabel = 'Confirmar',
  danger,
  loading,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  text?: string;
  confirmLabel?: string;
  danger?: boolean;
  loading?: boolean;
  onConfirm: () => void;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange} title={title} description={text}>
      <div className="space-y-3 pb-2">
        <button
          type="button"
          disabled={loading}
          onClick={onConfirm}
          className={cn(
            'min-h-14 w-full rounded-full text-lg font-semibold disabled:opacity-50',
            danger ? 'bg-danger text-white' : 'bg-ink text-ink-foreground',
          )}
        >
          {loading ? 'Aguarde…' : confirmLabel}
        </button>
        <button
          type="button"
          onClick={() => onOpenChange(false)}
          className="glass min-h-14 w-full rounded-full text-lg font-semibold"
        >
          Voltar
        </button>
      </div>
    </Sheet>
  );
}
