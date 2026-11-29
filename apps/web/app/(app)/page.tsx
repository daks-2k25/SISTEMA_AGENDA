'use client';

import { ArrowRight, Coffee, PartyPopper, Plane, Wallet } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { addDaysISO, formatBRL, formatLongDate, formatTimeSpeech, nowTimeHHmm, todayISO } from '@app/shared';
import { AppointmentCard } from '@/components/appointment-card';
import { AppointmentSheet } from '@/components/appointment-sheet';
import { Fab, NewAppointmentSheet } from '@/components/new-appointment-sheet';
import { AvatarStack, Banner, EmptyState, Eyebrow, Skeleton, SkeletonList } from '@/components/ui/card';
import { useAgenda, usePending } from '@/lib/queries';

function greeting(time: string) {
  const h = Number(time.slice(0, 2));
  if (h < 12) return 'Bom dia!';
  if (h < 18) return 'Boa tarde!';
  return 'Boa noite!';
}

export default function HojePage() {
  const today = todayISO();
  const tomorrow = addDaysISO(today, 1);
  const now = nowTimeHHmm();
  const agenda = useAgenda(today, tomorrow);
  const pending = usePending();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [newOpen, setNewOpen] = useState(false);

  const all = agenda.data?.appointments ?? [];
  const todays = all.filter((a) => a.date === today);
  const tomorrows = all.filter((a) => a.date === tomorrow && a.status !== 'CANCELADO');
  const active = todays.filter((a) => a.status !== 'CANCELADO');
  const toEarn = active.reduce((acc, a) => acc + a.totalCents, 0);
  const paid = active.filter((a) => a.paymentStatus === 'PAGO');
  const received = paid.reduce((acc, a) => acc + a.totalCents, 0);
  const progress = toEarn > 0 ? Math.round((received / toEarn) * 100) : 0;
  const upcoming = active.filter((a) => a.status === 'AGENDADO');
  const next = upcoming.find((a) => a.startTime >= now) ?? upcoming[0];
  const holiday = agenda.data?.holidays.find((h) => h.date === today);
  const timeOff = agenda.data?.timeOffs.find((t) => today >= t.startDate && today <= t.endDate);
  const selected = all.find((a) => a.id === selectedId) ?? null;

  const countText = agenda.isLoading
    ? '…'
    : active.length === 0
      ? 'Dia de descanso.'
      : active.length === 1
        ? '1 diária hoje.'
        : `${active.length} diárias hoje.`;

  return (
    <>
      <header className="pt-safe">
        <div className="pt-4">
          <Eyebrow>{formatLongDate(today)}</Eyebrow>
        </div>
        <h1 className="mt-4 text-[36px] font-semibold leading-[1.04]">
          <span className="block" suppressHydrationWarning>
            {greeting(now)}
          </span>
          <span className="block text-title-muted">{countText}</span>
        </h1>
      </header>

      <div className="mt-5 space-y-4">
        {holiday ? (
          <Banner tone="brown" icon={<PartyPopper />}>
            Hoje é feriado: {holiday.name}
          </Banner>
        ) : null}
        {timeOff ? (
          <Banner icon={<Plane />}>Hoje você marcou folga{timeOff.reason ? ` (${timeOff.reason})` : ''}.</Banner>
        ) : null}

        {/* Cartão de destaque: o dinheiro do dia */}
        <section className="hero-ink relative overflow-hidden rounded-[1.9rem] p-5" aria-label="Resumo do dia">
          <div className="hero-grid pointer-events-none absolute inset-0" aria-hidden />
          <div className="relative">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-white/60">Vai ganhar hoje</p>
              {active.length ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[12.5px] font-semibold text-white/85">
                  <span className="size-1.5 rounded-full bg-primary" aria-hidden />
                  {paid.length} de {active.length} pagas
                </span>
              ) : null}
            </div>

            {agenda.isLoading ? (
              <Skeleton className="mt-3 h-12 w-48 bg-white/10" />
            ) : (
              <p className="mt-2 text-[46px] font-semibold leading-none tracking-[-0.03em] tabular-nums">
                {formatBRL(toEarn)}
              </p>
            )}

            <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10" aria-hidden>
              <div
                className="h-full rounded-full bg-gradient-to-r from-primary to-[#ee8bb0] transition-[width] duration-500"
                style={{ width: `${progress}%` }}
              />
            </div>
            <div className="mt-2 flex justify-between text-[15px] text-white/65">
              <span>
                Já recebeu <b className="font-semibold text-white">{formatBRL(received)}</b>
              </span>
              <span className="tabular-nums">{progress}%</span>
            </div>

            <div className="mt-5 flex items-center gap-3 border-t border-white/10 pt-4">
              {active.length ? <AvatarStack names={active.map((a) => a.client.name)} /> : null}
              <p className="min-w-0 flex-1 text-[15px] leading-snug text-white/70">
                {active.length === 0 ? (
                  'Nenhuma diária marcada para hoje.'
                ) : next ? (
                  <>
                    Próxima: <b className="font-semibold text-white">{next.client.name}</b> às{' '}
                    {formatTimeSpeech(next.startTime)}
                  </>
                ) : (
                  'Tudo feito por hoje 💗'
                )}
              </p>
            </div>
          </div>
        </section>

        {pending.data && pending.data.totalCents > 0 ? (
          <Link href="/a-receber" className="glass flex min-h-16 items-center gap-3 rounded-full py-2 pl-2 pr-2">
            <span className="flex size-12 items-center justify-center rounded-full bg-warning-soft text-warning">
              <Wallet className="size-6" />
            </span>
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block text-[13px] font-semibold uppercase tracking-[0.06em] text-muted-foreground">
                A receber
              </span>
              <span className="block text-xl font-semibold tabular-nums">{formatBRL(pending.data.totalCents)}</span>
            </span>
            <span className="flex size-12 items-center justify-center rounded-full bg-ink text-ink-foreground">
              <ArrowRight className="size-5" />
            </span>
          </Link>
        ) : null}

        <section className="space-y-3 pt-2">
          <h2 className="text-[22px] font-semibold">
            Atendimentos <span className="text-title-muted">de hoje</span>
          </h2>
          {agenda.isLoading ? (
            <SkeletonList count={2} className="h-36" />
          ) : agenda.isError ? (
            <EmptyState title="Não deu para carregar" text="Confira a internet e puxe para atualizar." />
          ) : todays.length === 0 ? (
            <EmptyState icon={<Coffee />} title="Nenhuma diária hoje" text="Aproveite o descanso! 💗" />
          ) : (
            todays.map((a) => <AppointmentCard key={a.id} a={a} onOpen={setSelectedId} />)
          )}
        </section>

        {!agenda.isLoading && tomorrows.length > 0 ? (
          <Link href="/agenda" className="glass flex items-center gap-3 rounded-[1.6rem] p-4">
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-semibold uppercase tracking-[0.06em] text-muted-foreground">Amanhã</p>
              <p className="mt-0.5 font-semibold leading-snug">
                {tomorrows.map((a) => `${a.client.name} às ${formatTimeSpeech(a.startTime)}`).join(' · ')}
              </p>
            </div>
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-black/[0.06]">
              <ArrowRight className="size-5" />
            </span>
          </Link>
        ) : null}
      </div>

      <Fab onClick={() => setNewOpen(true)} />
      <AppointmentSheet appointment={selected} onOpenChange={(o) => !o && setSelectedId(null)} />
      <NewAppointmentSheet open={newOpen} onOpenChange={setNewOpen} defaultDate={today} />
    </>
  );
}
