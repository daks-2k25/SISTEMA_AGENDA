'use client';

import { ChevronLeft, ChevronRight, PartyPopper, Plane } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  WEEKDAY_SHORT,
  addDaysISO,
  addMonthsISO,
  eachDayISO,
  endOfMonthISO,
  endOfWeekISO,
  formatBRL,
  formatLongDate,
  formatMonthYear,
  startOfMonthISO,
  startOfWeekISO,
  todayISO,
  type AgendaResponse,
  type AppointmentDTO,
} from '@app/shared';
import { AppointmentCard } from '@/components/appointment-card';
import { AppointmentSheet } from '@/components/appointment-sheet';
import { Fab, NewAppointmentSheet } from '@/components/new-appointment-sheet';
import { PageHeader } from '@/components/page-header';
import { Badge, Skeleton } from '@/components/ui/card';
import { Segmented } from '@/components/ui/segmented';
import { useAgenda } from '@/lib/queries';
import { useSwipe } from '@/lib/use-swipe';
import { capitalize, cn } from '@/lib/utils';

type View = 'week' | 'month';

function dayInfo(data: AgendaResponse | undefined, date: string) {
  const items = (data?.appointments ?? []).filter((a) => a.date === date);
  const holiday = data?.holidays.find((h) => h.date === date) ?? null;
  const timeOff = data?.timeOffs.find((t) => date >= t.startDate && date <= t.endDate) ?? null;
  return { items, holiday, timeOff };
}

function DayList({
  date,
  data,
  onOpen,
  compactEmpty,
}: {
  date: string;
  data: AgendaResponse | undefined;
  onOpen: (id: string) => void;
  compactEmpty?: boolean;
}) {
  const { items, holiday, timeOff } = dayInfo(data, date);
  const today = todayISO();
  const total = items.filter((a) => a.status !== 'CANCELADO').reduce((acc, a) => acc + a.totalCents, 0);
  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between gap-2 px-1">
        <h2 className="min-w-0 leading-tight">
          <span className={cn('block text-[19px] font-semibold', date === today && 'text-primary')}>
            {capitalize(formatLongDate(date).split(', ')[0] ?? '')}
            {date === today ? ' · hoje' : ''}
          </span>
          <span className="block text-[15px] font-medium text-title-muted">{formatLongDate(date).split(', ')[1]}</span>
        </h2>
        {total > 0 ? (
          <span className="shrink-0 whitespace-nowrap rounded-full bg-secondary-soft px-2.5 py-1 text-[14px] font-semibold tabular-nums text-secondary">
            {formatBRL(total)}
          </span>
        ) : null}
      </div>
      {holiday || timeOff ? (
        <div className="flex flex-wrap gap-1.5">
          {holiday ? (
            <Badge tone="brown">
              <PartyPopper className="size-3.5" /> {holiday.name}
            </Badge>
          ) : null}
          {timeOff ? (
            <Badge tone="warning">
              <Plane className="size-3.5" /> Folga{timeOff.reason ? `: ${timeOff.reason}` : ''}
            </Badge>
          ) : null}
        </div>
      ) : null}
      {items.length === 0 ? (
        <p className={cn('rounded-2xl border border-dashed border-black/10 bg-white/30 px-4 text-muted-foreground', compactEmpty ? 'py-2.5' : 'py-4')}>Livre</p>
      ) : (
        items.map((a) => <AppointmentCard key={a.id} a={a} onOpen={onOpen} showActions={false} />)
      )}
    </section>
  );
}

function WeekView({ anchor, onOpen, onMove }: { anchor: string; onOpen: (id: string) => void; onMove: (d: number) => void }) {
  const from = startOfWeekISO(anchor);
  const to = endOfWeekISO(anchor);
  const agenda = useAgenda(from, to);
  const swipe = useSwipe(() => onMove(1), () => onMove(-1));
  const total = (agenda.data?.appointments ?? [])
    .filter((a) => a.status !== 'CANCELADO')
    .reduce((acc, a) => acc + a.totalCents, 0);

  return (
    <div {...swipe} className="min-h-[60dvh] space-y-5">
      <div className="flex items-center justify-between">
        <button type="button" aria-label="Semana anterior" onClick={() => onMove(-1)} className="glass flex size-12 items-center justify-center rounded-full">
          <ChevronLeft className="size-6" />
        </button>
        <div className="text-center">
          <p className="font-bold">
            {from.slice(8, 10)}/{from.slice(5, 7)} a {to.slice(8, 10)}/{to.slice(5, 7)}
          </p>
          <p className="text-sm text-muted-foreground">Previsto: {agenda.isLoading ? '…' : formatBRL(total)}</p>
        </div>
        <button type="button" aria-label="Próxima semana" onClick={() => onMove(1)} className="glass flex size-12 items-center justify-center rounded-full">
          <ChevronRight className="size-6" />
        </button>
      </div>
      {agenda.isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full rounded-2xl" />
          ))}
        </div>
      ) : (
        eachDayISO(from, to).map((d) => {
          // Fim de semana vazio fica escondido para não poluir.
          const wd = new Date(`${d}T12:00:00Z`).getUTCDay();
          const { items, holiday, timeOff } = dayInfo(agenda.data, d);
          if ((wd === 0 || wd === 6) && !items.length && !holiday && !timeOff) return null;
          return <DayList key={d} date={d} data={agenda.data} onOpen={onOpen} compactEmpty />;
        })
      )}
    </div>
  );
}

function MonthView({
  anchor,
  selected,
  onSelect,
  onOpen,
  onMove,
}: {
  anchor: string;
  selected: string;
  onSelect: (d: string) => void;
  onOpen: (id: string) => void;
  onMove: (d: number) => void;
}) {
  const monthStart = startOfMonthISO(anchor);
  const monthEnd = endOfMonthISO(anchor);
  const gridStart = startOfWeekISO(monthStart);
  const gridEnd = endOfWeekISO(monthEnd);
  const agenda = useAgenda(gridStart, gridEnd);
  const swipe = useSwipe(() => onMove(1), () => onMove(-1));
  const today = todayISO();

  const byDay = useMemo(() => {
    const map = new Map<string, AppointmentDTO[]>();
    for (const a of agenda.data?.appointments ?? []) {
      if (a.status === 'CANCELADO') continue;
      map.set(a.date, [...(map.get(a.date) ?? []), a]);
    }
    return map;
  }, [agenda.data]);
  const holidays = new Set(agenda.data?.holidays.map((h) => h.date));
  const inTimeOff = (d: string) => agenda.data?.timeOffs.some((t) => d >= t.startDate && d <= t.endDate);

  return (
    <div className="space-y-5">
      <div {...swipe}>
        <div className="mb-3 flex items-center justify-between">
          <button type="button" aria-label="Mês anterior" onClick={() => onMove(-1)} className="glass flex size-12 items-center justify-center rounded-full">
            <ChevronLeft className="size-6" />
          </button>
          <p className="text-lg font-bold">{capitalize(formatMonthYear(monthStart))}</p>
          <button type="button" aria-label="Próximo mês" onClick={() => onMove(1)} className="glass flex size-12 items-center justify-center rounded-full">
            <ChevronRight className="size-6" />
          </button>
        </div>
        <div className="grid grid-cols-7 text-center text-sm font-semibold text-muted-foreground">
          {[1, 2, 3, 4, 5, 6, 0].map((wd) => (
            <div key={wd} className="py-1">
              {WEEKDAY_SHORT[wd]}
            </div>
          ))}
        </div>
        <div className={cn('grid grid-cols-7 gap-1', agenda.isLoading && 'animate-pulse')}>
          {eachDayISO(gridStart, gridEnd).map((d) => {
            const outside = d < monthStart || d > monthEnd;
            const count = byDay.get(d)?.length ?? 0;
            const isHoliday = holidays.has(d);
            const off = inTimeOff(d);
            return (
              <button
                key={d}
                type="button"
                onClick={() => onSelect(d)}
                aria-label={`${formatLongDate(d)}${count ? `, ${count} atendimento(s)` : ''}${isHoliday ? ', feriado' : ''}`}
                className={cn(
                  'relative flex aspect-square flex-col items-center justify-center rounded-2xl text-[17px] font-semibold',
                  outside && 'text-muted-foreground/50',
                  off && 'bg-warning-soft',
                  d === selected ? 'bg-ink text-ink-foreground shadow-[0_8px_16px_-8px_rgba(35,26,23,0.9)]' : d === today ? 'ring-2 ring-primary' : '',
                )}
              >
                {Number(d.slice(8, 10))}
                <span className="mt-0.5 flex h-2 gap-0.5">
                  {Array.from({ length: Math.min(count, 3) }).map((_, i) => (
                    <span key={i} className={cn('size-1.5 rounded-full', 'bg-primary')} />
                  ))}
                  {isHoliday ? <span className={cn('size-1.5 rounded-full', d === selected ? 'bg-[#e0a77a]' : 'bg-secondary')} /> : null}
                </span>
              </button>
            );
          })}
        </div>
        <div className="mt-2 flex flex-wrap gap-3 text-sm text-muted-foreground">
          <span className="flex items-center gap-1">
            <span className="size-2 rounded-full bg-primary" /> Diária
          </span>
          <span className="flex items-center gap-1">
            <span className="size-2 rounded-full bg-secondary" /> Feriado
          </span>
          <span className="flex items-center gap-1">
            <span className="size-3 rounded bg-warning-soft" /> Folga
          </span>
        </div>
      </div>
      <DayList date={selected} data={agenda.data} onOpen={onOpen} />
    </div>
  );
}

export default function AgendaPage() {
  const today = todayISO();
  const [view, setView] = useState<View>('week');
  const [weekAnchor, setWeekAnchor] = useState(today);
  const [monthAnchor, setMonthAnchor] = useState(today);
  const [selectedDay, setSelectedDay] = useState(today);
  const [openId, setOpenId] = useState<string | null>(null);
  const [newOpen, setNewOpen] = useState(false);

  // O atendimento aberto é lido das agendas em cache (semana e mês).
  const weekQ = useAgenda(startOfWeekISO(weekAnchor), endOfWeekISO(weekAnchor));
  const monthQ = useAgenda(startOfWeekISO(startOfMonthISO(monthAnchor)), endOfWeekISO(endOfMonthISO(monthAnchor)));
  const opened =
    [...(weekQ.data?.appointments ?? []), ...(monthQ.data?.appointments ?? [])].find((a) => a.id === openId) ?? null;

  const goToday = () => {
    setWeekAnchor(today);
    setMonthAnchor(today);
    setSelectedDay(today);
  };

  return (
    <>
      <PageHeader
        title="Agenda"
        subtitle="dos seus dias."
        eyebrow="Semana e mês"
        action={
          <button type="button" onClick={goToday} className="min-h-11 rounded-full bg-primary-soft px-4 font-semibold text-primary">
            Hoje
          </button>
        }
      />
      <Segmented
        className="mb-5"
        value={view}
        onChange={setView}
        options={[
          { value: 'week', label: 'Semana' },
          { value: 'month', label: 'Mês' },
        ]}
      />
      {view === 'week' ? (
        <WeekView anchor={weekAnchor} onOpen={setOpenId} onMove={(d) => setWeekAnchor((w) => addDaysISO(w, d * 7))} />
      ) : (
        <MonthView
          anchor={monthAnchor}
          selected={selectedDay}
          onSelect={setSelectedDay}
          onOpen={setOpenId}
          onMove={(d) => {
            const next = addMonthsISO(startOfMonthISO(monthAnchor), d);
            setMonthAnchor(next);
            setSelectedDay(next.slice(0, 7) === today.slice(0, 7) ? today : next);
          }}
        />
      )}
      <Fab onClick={() => setNewOpen(true)} />
      <AppointmentSheet appointment={opened} onOpenChange={(o) => !o && setOpenId(null)} />
      <NewAppointmentSheet
        open={newOpen}
        onOpenChange={setNewOpen}
        defaultDate={
          view === 'month'
            ? selectedDay
            : startOfWeekISO(weekAnchor) <= today && today <= endOfWeekISO(weekAnchor)
              ? today
              : startOfWeekISO(weekAnchor)
        }
      />
    </>
  );
}
