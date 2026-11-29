'use client';

import { ArrowRight, Check, Eye, EyeOff, Lock, Mail, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';

/*
 * Tela de login — design "Carrossel", pensado 100% para o celular (iPhone, app instalado):
 * cartões de apresentação em cima (passam sozinhos e com o dedo) e o formulário embaixo,
 * ao alcance do polegar. Referência: login com painel de apresentação do app.
 */

export type LoginAlign = 'left' | 'center' | 'right';

/**
 * Alinhamento dos textos no app PUBLICADO.
 * (No computador, o painel de testes sobrepõe isso; depois de escolher, fixe aqui.)
 */
export const LOGIN_ALIGN_DEFAULT: LoginAlign = 'left';

export interface LoginFormState {
  email: string;
  password: string;
  remember: boolean;
  loading: boolean;
  error: string | null;
  setEmail: (v: string) => void;
  setPassword: (v: string) => void;
  setRemember: (v: boolean) => void;
  onSubmit: (e: React.FormEvent) => void;
}

const ALIGN = {
  left: 'items-start text-left',
  center: 'items-center text-center',
  right: 'items-end text-right',
} as const;

const SCREEN = 'relative mx-auto flex min-h-dvh w-full max-w-md flex-col overflow-hidden';
const SIDE = 'px-[max(1.25rem,var(--safe-left))]';
const BOTTOM = 'pb-[calc(var(--safe-bottom)+0.875rem)]';
const TOP = 'pt-[calc(var(--safe-top)+0.75rem)]';
/* ------------------------------------------------------------------ */
/* Formulário: campos com ícone, olho da senha, lembrar e-mail         */
/* ------------------------------------------------------------------ */
function IconInput({
  icon,
  trailing,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { icon: React.ReactNode; trailing?: React.ReactNode }) {
  return (
    <div className="flex min-h-[3.375rem] items-center rounded-2xl border-[1.5px] border-[#ddd3d6] bg-white transition focus-within:border-secondary focus-within:shadow-[0_0_0_4px_rgba(160,98,46,0.14)]">
      <span className="flex h-6 items-center border-r border-[#e6dde0] pl-4 pr-3 text-muted-foreground [&_svg]:size-[18px]">
        {icon}
      </span>
      <input
        {...props}
        className="h-[3.25rem] min-w-0 flex-1 bg-transparent px-3 text-[17px] text-foreground outline-none placeholder:text-muted-foreground/55"
      />
      {trailing}
    </div>
  );
}

function LoginForm({
  f,
  title,
  subtitle,
  ctaClass,
}: {
  f: LoginFormState;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  ctaClass?: string;
}) {
  const [show, setShow] = useState(false);
  const [forgot, setForgot] = useState(false);
  return (
    <form onSubmit={f.onSubmit} className="w-full space-y-3.5 text-left">
      {title ? (
        <div className="pb-1 text-center">
          <h2 className="text-[26px] font-bold tracking-[-0.02em] text-foreground">{title}</h2>
          {subtitle ? <p className="mt-0.5 text-[15px] text-muted-foreground">{subtitle}</p> : null}
        </div>
      ) : null}

      <label className="block space-y-1.5">
        <span className="block pl-0.5 text-[15px] font-semibold text-foreground">E-mail</span>
        <IconInput
          icon={<Mail />}
          type="email"
          inputMode="email"
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="next"
          placeholder="seu@email.com"
          required
          value={f.email}
          onChange={(e) => f.setEmail(e.target.value)}
        />
      </label>

      <label className="block space-y-1.5">
        <span className="block pl-0.5 text-[15px] font-semibold text-foreground">Senha</span>
        <IconInput
          icon={<Lock />}
          type={show ? 'text' : 'password'}
          autoComplete="current-password"
          enterKeyHint="go"
          placeholder="Sua senha"
          required
          value={f.password}
          onChange={(e) => f.setPassword(e.target.value)}
          trailing={
            <button
              type="button"
              onClick={() => setShow((s) => !s)}
              aria-label={show ? 'Esconder senha' : 'Mostrar senha'}
              className="flex size-12 items-center justify-center text-muted-foreground active:scale-95"
            >
              {show ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
            </button>
          }
        />
      </label>

      <div className="flex min-h-9 items-center justify-between gap-2">
        <label className="flex items-center gap-2 text-[15px] text-muted-foreground">
          <span
            className={cn(
              'flex size-[22px] items-center justify-center rounded-md border-[1.5px] transition',
              f.remember ? 'border-primary bg-primary text-white' : 'border-[#cfc5c9] bg-white',
            )}
          >
            {f.remember ? <Check className="size-3.5" strokeWidth={3.5} /> : null}
          </span>
          <input
            type="checkbox"
            className="sr-only"
            checked={f.remember}
            onChange={(e) => f.setRemember(e.target.checked)}
          />
          Lembrar meu e-mail
        </label>
        <button
          type="button"
          onClick={() => setForgot((v) => !v)}
          className="text-[15px] font-semibold text-secondary underline decoration-secondary/40 underline-offset-4"
        >
          Esqueceu a senha?
        </button>
      </div>
      {forgot ? (
        <p className="rounded-2xl bg-secondary-soft px-4 py-3 text-[15px] text-secondary">
          Sem problema! Peça para quem cuida do app criar uma senha nova para você.
        </p>
      ) : null}

      {f.error ? (
        <p role="alert" className="rounded-2xl bg-danger-soft px-4 py-3 font-medium text-danger">
          {f.error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={f.loading}
        className={cn(
          'flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl text-[18px] font-semibold text-white transition active:scale-[0.98] disabled:opacity-70',
          ctaClass ?? 'bg-primary shadow-[0_12px_24px_-12px_rgba(214,69,122,0.9)]',
        )}
      >
        {f.loading ? <span className="size-5 animate-spin rounded-full border-2 border-white border-t-transparent" /> : null}
        {f.loading ? 'Entrando…' : 'Entrar'}
        {f.loading ? null : <ArrowRight className="size-5" />}
      </button>
    </form>
  );
}

function Brand({ className, light = false }: { className?: string; light?: boolean }) {
  return (
    <p className={cn('text-[19px] font-extrabold tracking-[-0.03em]', light ? 'text-white' : 'text-primary', className)}>
      Minha Agenda<span className={light ? 'text-white/60' : 'text-secondary'}>.</span>
    </p>
  );
}

/* ================================================================== */
/* ================================================================== */
/* 4 · CARROSSEL — cartões de apresentação que passam sozinhos (e com  */
/*     o dedo), bolinhas indicadoras; formulário embaixo               */
/* ================================================================== */
const SLIDES = [
  {
    title: 'Sua semana num olhar',
    text: 'Os dias fixos de cada cliente aparecem sozinhos.',
    tint: '#fbe0e8',
    art: (
      <div className="w-full rounded-2xl bg-white p-3 shadow-[0_14px_30px_-18px_rgba(74,46,34,0.5)]">
        <div className="grid grid-cols-5 gap-1.5">
          {['Seg', 'Ter', 'Qua', 'Qui', 'Sex'].map((d, i) => (
            <div
              key={d}
              className={cn(
                'flex flex-col items-center gap-1.5 rounded-xl py-2 text-[11px] font-bold',
                i === 2 ? 'bg-primary text-white' : 'bg-[#f6eef1] text-foreground',
              )}
            >
              {d}
              <span className="flex gap-0.5">
                {Array.from({ length: i % 2 ? 1 : 2 }).map((_, j) => (
                  <span key={j} className={cn('size-1.5 rounded-full', i === 2 ? 'bg-white' : 'bg-primary')} />
                ))}
              </span>
            </div>
          ))}
        </div>
        <div className="mt-2.5 flex items-center gap-2 rounded-xl bg-[#f6eef1] p-2">
          <span className="flex size-7 items-center justify-center rounded-full bg-primary-soft text-[11px] font-bold text-primary">
            TI
          </span>
          <span className="flex-1 text-[12px] font-semibold">Tila · 8h</span>
          <span className="text-[12px] font-bold text-secondary">R$ 170</span>
        </div>
      </div>
    ),
  },
  {
    title: 'Recebeu? Um toque.',
    text: 'Marque o Pix na hora e veja quanto falta receber.',
    tint: '#e8efe9',
    art: (
      <div className="w-full space-y-2">
        <div className="flex items-center gap-3 rounded-2xl bg-white p-3 shadow-[0_14px_30px_-18px_rgba(74,46,34,0.5)]">
          <span className="flex size-10 items-center justify-center rounded-full bg-success text-white">
            <Check className="size-5" strokeWidth={3} />
          </span>
          <div className="flex-1">
            <p className="text-[12px] text-muted-foreground">Pix de Caryn</p>
            <p className="text-[17px] font-bold text-success">+ R$ 200,00</p>
          </div>
        </div>
        <div className="ml-6 flex items-center justify-between rounded-2xl bg-white/80 p-3 text-[12px]">
          <span className="font-semibold text-muted-foreground">A receber</span>
          <span className="font-bold text-warning">R$ 375,00</span>
        </div>
      </div>
    ),
  },
  {
    title: 'Lembrete às 20h',
    text: 'Toda noite, a agenda de amanhã no seu celular.',
    tint: '#efe4dc',
    art: (
      <div className="w-full rounded-2xl bg-white/90 p-3 shadow-[0_14px_30px_-18px_rgba(74,46,34,0.5)] backdrop-blur">
        <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
          <span className="flex size-5 items-center justify-center rounded-md bg-primary text-white">
            <Sparkles className="size-3" />
          </span>
          MINHA AGENDA · agora
        </div>
        <p className="mt-1.5 text-[14px] font-bold">Amanhã você tem 2 diárias</p>
        <p className="text-[13px] text-muted-foreground">Emily às 8h30 e Charlote às 14h.</p>
      </div>
    ),
  },
];

function Carrossel({ f, align }: { f: LoginFormState; align: LoginAlign }) {
  const [i, setI] = useState(0);
  const [touchX, setTouchX] = useState<number | null>(null);
  useEffect(() => {
    const t = setInterval(() => setI((v) => (v + 1) % SLIDES.length), 4200);
    return () => clearInterval(t);
  }, [i]);
  const slide = SLIDES[i]!;
  return (
    <div className={cn(SCREEN, 'bg-white')}>
      <div className={cn('flex flex-1 flex-col', TOP, SIDE)}>
        <div className={cn('flex flex-col', ALIGN[align])}>
          <Brand />
        </div>
        <div
          className="relative mt-3 flex flex-1 flex-col overflow-hidden rounded-[1.9rem] p-5 transition-colors duration-500"
          style={{ background: slide.tint }}
          onTouchStart={(e) => setTouchX(e.touches[0]!.clientX)}
          onTouchEnd={(e) => {
            if (touchX == null) return;
            const dx = e.changedTouches[0]!.clientX - touchX;
            if (Math.abs(dx) > 40) setI((v) => (v + (dx < 0 ? 1 : SLIDES.length - 1)) % SLIDES.length);
            setTouchX(null);
          }}
        >
          <div key={i} className="flex flex-1 flex-col motion-safe:animate-[fade-up_0.5s_ease-out]">
            <div className="flex flex-1 items-center">{slide.art}</div>
            <div className={cn('mt-4 flex flex-col', ALIGN[align])}>
              <h1 className="text-[26px] font-bold leading-tight tracking-[-0.03em]">{slide.title}</h1>
              <p className="mt-1 text-[15px] text-muted-foreground">{slide.text}</p>
            </div>
          </div>
          <div className={cn('mt-4 flex gap-1.5', align === 'center' ? 'justify-center' : align === 'right' ? 'justify-end' : '')}>
            {SLIDES.map((_, k) => (
              <button
                key={k}
                type="button"
                aria-label={`Cartão ${k + 1}`}
                onClick={() => setI(k)}
                className={cn('h-2 rounded-full transition-all', k === i ? 'w-7 bg-primary' : 'w-2 bg-black/15')}
              />
            ))}
          </div>
        </div>
      </div>
      <div className={cn('pt-5', SIDE, BOTTOM)}>
        <LoginForm f={f} />
      </div>
    </div>
  );
}

export function LoginDesign({ align, f }: { align: LoginAlign; f: LoginFormState }) {
  return <Carrossel f={f} align={align} />;
}
