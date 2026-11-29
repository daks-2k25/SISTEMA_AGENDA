import * as React from 'react';
import { cn } from '@/lib/utils';

/** Cartão "de vidro" (translúcido, borda clara). */
export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('glass rounded-[1.6rem] p-4', className)} {...props} />;
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-2xl bg-black/[0.06]', className)} aria-hidden />;
}

export function SkeletonList({ count = 3, className }: { count?: number; className?: string }) {
  return (
    <div className="space-y-3" aria-label="Carregando">
      {Array.from({ length: count }).map((_, i) => (
        <Skeleton key={i} className={cn('h-24 w-full rounded-[1.6rem]', className)} />
      ))}
    </div>
  );
}

/** Etiqueta em pílula com pontinho colorido (como "● DIGITAL INNOVATION PARTNER"). */
export function Eyebrow({
  children,
  tone = 'primary',
  className,
}: {
  children: React.ReactNode;
  tone?: 'primary' | 'brown' | 'muted';
  className?: string;
}) {
  const dot = { primary: 'bg-primary', brown: 'bg-secondary', muted: 'bg-title-muted' }[tone];
  return (
    <span
      className={cn(
        'glass inline-flex w-fit items-center gap-2 self-start rounded-full px-3 py-1.5 text-[12.5px] font-semibold uppercase tracking-[0.06em] text-foreground/80',
        className,
      )}
    >
      <span className={cn('size-2 rounded-full', dot)} aria-hidden />
      {children}
    </span>
  );
}

export function Badge({
  tone = 'muted',
  className,
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & {
  tone?: 'muted' | 'primary' | 'brown' | 'success' | 'warning' | 'danger';
}) {
  const tones = {
    muted: 'bg-black/[0.05] text-muted-foreground',
    primary: 'bg-primary-soft text-primary',
    brown: 'bg-secondary-soft text-secondary',
    success: 'bg-success-soft text-success',
    warning: 'bg-warning-soft text-warning',
    danger: 'bg-danger-soft text-danger',
  };
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[13px] font-semibold leading-none',
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}

export function EmptyState({
  icon,
  title,
  text,
  action,
}: {
  icon?: React.ReactNode;
  title: string;
  text?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="glass flex flex-col items-center rounded-[1.6rem] px-6 py-10 text-center">
      {icon ? (
        <div className="mb-4 flex size-14 items-center justify-center rounded-full bg-primary-soft text-primary [&_svg]:size-7">
          {icon}
        </div>
      ) : null}
      <p className="text-lg font-semibold tracking-tight">{title}</p>
      {text ? <p className="mt-1 text-muted-foreground">{text}</p> : null}
      {action ? <div className="mt-5 w-full">{action}</div> : null}
    </div>
  );
}

export function Banner({
  tone = 'warning',
  icon,
  children,
  className,
}: {
  tone?: 'warning' | 'brown' | 'primary' | 'muted';
  icon?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  const tones = {
    warning: 'bg-warning-soft text-warning',
    brown: 'bg-secondary-soft text-secondary',
    primary: 'bg-primary-soft text-primary',
    muted: 'bg-black/[0.05] text-muted-foreground',
  };
  return (
    <div className={cn('flex items-start gap-3 rounded-[1.4rem] px-4 py-3 font-medium', tones[tone], className)}>
      {icon ? <span className="mt-0.5 [&_svg]:size-5">{icon}</span> : null}
      <div className="flex-1">{children}</div>
    </div>
  );
}

/** Bolinhas com as iniciais, empilhadas (como os avatares da referência). */
export function AvatarStack({ names, max = 4 }: { names: string[]; max?: number }) {
  const tones = ['bg-primary text-white', 'bg-secondary text-white', 'bg-[#b9b2b5] text-ink', 'bg-primary-soft text-primary'];
  const shown = names.slice(0, max);
  const rest = names.length - shown.length;
  return (
    <div className="flex -space-x-2.5" aria-hidden>
      {shown.map((n, i) => (
        <span
          key={`${n}-${i}`}
          className={cn(
            'flex size-9 items-center justify-center rounded-full text-[13px] font-bold ring-2 ring-[var(--ink)]',
            tones[i % tones.length],
          )}
        >
          {initials(n)}
        </span>
      ))}
      {rest > 0 ? (
        <span className="flex size-9 items-center justify-center rounded-full bg-white/15 text-[13px] font-bold text-white ring-2 ring-[var(--ink)]">
          +{rest}
        </span>
      ) : null}
    </div>
  );
}

export function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  const first = parts[0]!;
  const last = parts.length > 1 ? parts[parts.length - 1]! : '';
  return (first[0]! + (last[0] ?? first[1] ?? '')).toUpperCase();
}
