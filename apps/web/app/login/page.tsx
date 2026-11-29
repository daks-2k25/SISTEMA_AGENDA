'use client';

import { ArrowRight, CalendarHeart } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Eyebrow } from '@/components/ui/card';
import { Field, Input } from '@/components/ui/input';
import { api, errorMessage } from '@/lib/api';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await api('/auth/login', { method: 'POST', body: { email, password } });
      const next = new URLSearchParams(window.location.search).get('next');
      // Navegação "cheia" para o proxy enxergar o cookie novo.
      window.location.replace(next && next.startsWith('/') && !next.startsWith('//') ? next : '/');
    } catch (err) {
      setError(errorMessage(err));
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-5 pt-safe pb-safe">
      <div className="flex flex-1 flex-col justify-center py-8">
        <div className="hero-ink relative mb-7 flex size-[4.5rem] items-center justify-center overflow-hidden rounded-[1.4rem]">
          <div className="hero-grid pointer-events-none absolute inset-0" aria-hidden />
          <CalendarHeart className="relative size-9 text-primary" strokeWidth={2.2} />
        </div>
        <Eyebrow>Diárias organizadas</Eyebrow>
        <h1 className="mt-4 text-[40px] font-semibold leading-[1.02]">
          <span className="block">Minha</span>
          <span className="block text-title-muted">Agenda.</span>
        </h1>
        <p className="mt-3 text-muted-foreground">Clientes, dias fixos e o dinheiro das diárias num lugar só.</p>

        <form onSubmit={submit} className="glass mt-7 space-y-4 rounded-[1.8rem] p-4">
          <Field label="E-mail">
            <Input
              type="email"
              inputMode="email"
              autoComplete="username"
              autoCapitalize="none"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </Field>
          <Field label="Senha">
            <Input
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </Field>
          {error ? (
            <p role="alert" className="rounded-2xl bg-danger-soft px-4 py-3 font-medium text-danger">
              {error}
            </p>
          ) : null}
          <Button type="submit" size="lg" block loading={loading}>
            Entrar {loading ? null : <ArrowRight />}
          </Button>
        </form>
        <p className="mt-5 text-center text-sm text-muted-foreground">Você continua conectada por 90 dias.</p>
      </div>
    </main>
  );
}
