'use client';

import { GripVertical, Minus, Palette, Plus } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

/**
 * Painel flutuante de testes de design — SÓ no computador (next dev).
 * Em produção este componente não renderiza nada (e o código é removido do build).
 * Pode ser arrastado pela alça; posição e escolhas ficam salvas no navegador.
 */
export interface PanelGroup {
  label: string;
  options: Array<{ value: string; label: string }>;
  value: string;
  onChange: (v: string) => void;
}

export function DesignPanel({ title, groups }: { title: string; groups: PanelGroup[] }) {
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const [open, setOpen] = useState(true);
  const drag = useRef<{ dx: number; dy: number } | null>(null);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('dev-design-panel') ?? 'null');
      if (saved) {
        setPos(saved.pos ?? null);
        setOpen(saved.open ?? true);
      }
    } catch {
      /* ignora */
    }
  }, []);

  function persist(next: { pos: { x: number; y: number } | null; open: boolean }) {
    localStorage.setItem('dev-design-panel', JSON.stringify(next));
  }

  function clamp(x: number, y: number) {
    const w = box.current?.offsetWidth ?? 240;
    const h = box.current?.offsetHeight ?? 120;
    return {
      x: Math.min(Math.max(4, x), window.innerWidth - w - 4),
      y: Math.min(Math.max(4, y), window.innerHeight - h - 4),
    };
  }

  function onPointerDown(e: React.PointerEvent) {
    const rect = box.current!.getBoundingClientRect();
    drag.current = { dx: e.clientX - rect.left, dy: e.clientY - rect.top };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  }
  function onPointerMove(e: React.PointerEvent) {
    if (!drag.current) return;
    setPos(clamp(e.clientX - drag.current.dx, e.clientY - drag.current.dy));
  }
  function onPointerUp() {
    if (drag.current) persist({ pos, open });
    drag.current = null;
  }

  if (process.env.NODE_ENV !== 'development') return null;

  return (
    <div
      ref={box}
      role="dialog"
      aria-label="Painel de design (só no computador)"
      className="fixed z-[100] w-[15rem] select-none rounded-2xl border border-white/10 bg-[#1d1614]/95 text-[12px] leading-tight text-white shadow-2xl backdrop-blur"
      style={pos ? { left: pos.x, top: pos.y } : { right: 12, top: 12 }}
    >
      <div className="flex items-center gap-1.5 px-2 py-1.5">
        <span
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          className="flex flex-1 cursor-grab touch-none items-center gap-1.5 rounded-lg px-1 py-1 active:cursor-grabbing"
          title="Arraste para mover"
        >
          <GripVertical className="size-4 text-white/40" />
          <Palette className="size-4 text-primary" />
          <span className="font-semibold">{title}</span>
          <span className="ml-auto rounded bg-white/10 px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-white/50">
            dev
          </span>
        </span>
        <button
          type="button"
          onClick={() => {
            setOpen(!open);
            persist({ pos, open: !open });
          }}
          aria-label={open ? 'Recolher' : 'Expandir'}
          className="flex size-7 items-center justify-center rounded-lg hover:bg-white/10"
        >
          {open ? <Minus className="size-4" /> : <Plus className="size-4" />}
        </button>
      </div>

      {open ? (
        <div className="space-y-2.5 border-t border-white/10 p-2.5">
          {groups.map((g) => (
            <Group key={g.label} {...g} />
          ))}
        </div>
      ) : null}
    </div>
  );
}

function Group({ label, options, value, onChange }: PanelGroup) {
  return (
    <div>
      <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-white/50">{label}</p>
      <div className="grid grid-cols-3 gap-1 rounded-xl bg-white/5 p-1">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            onClick={() => onChange(o.value)}
            className={cn(
              'whitespace-nowrap rounded-lg px-1 py-1.5 font-semibold transition',
              o.value === value ? 'bg-primary text-white' : 'text-white/70 hover:bg-white/10',
            )}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}
