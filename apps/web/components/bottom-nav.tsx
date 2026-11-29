'use client';

import { CalendarDays, Ellipsis, Sun, Users, Wallet } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';

const TABS = [
  { href: '/', label: 'Hoje', icon: Sun, match: (p: string) => p === '/' || p.startsWith('/a-receber') },
  { href: '/agenda', label: 'Agenda', icon: CalendarDays, match: (p: string) => p.startsWith('/agenda') },
  { href: '/clientes', label: 'Clientes', icon: Users, match: (p: string) => p.startsWith('/clientes') },
  { href: '/financeiro', label: 'Finanças', icon: Wallet, match: (p: string) => p.startsWith('/financeiro') },
  { href: '/mais', label: 'Mais', icon: Ellipsis, match: (p: string) => p.startsWith('/mais') },
];

/** Menu flutuante em pílula "de vidro", ao alcance do polegar. */
export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Navegação principal"
      className="fixed inset-x-0 z-30 px-3"
      style={{
        bottom: 'calc(var(--safe-bottom) + var(--nav-gap))',
        paddingLeft: 'max(0.75rem, var(--safe-left))',
        paddingRight: 'max(0.75rem, var(--safe-right))',
      }}
    >
      <ul className="glass mx-auto flex h-[var(--nav-height)] max-w-md items-center gap-0.5 rounded-full px-1.5 shadow-[0_18px_40px_-16px_rgba(35,26,23,0.45)]">
        {TABS.map(({ href, label, icon: Icon, match }) => {
          const active = match(pathname);
          return (
            <li key={href} className="h-full flex-1 py-1.5">
              <Link
                href={href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex h-full flex-col items-center justify-center gap-0.5 rounded-full text-[11.5px] font-semibold transition',
                  active
                    ? 'bg-ink text-ink-foreground shadow-[0_8px_16px_-8px_rgba(35,26,23,0.9)]'
                    : 'text-muted-foreground active:bg-black/5',
                )}
              >
                <Icon className={cn('size-[22px]', active && 'text-primary')} strokeWidth={active ? 2.3 : 2} />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
