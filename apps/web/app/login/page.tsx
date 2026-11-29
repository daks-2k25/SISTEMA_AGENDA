'use client';

import { useEffect, useState } from 'react';
import { DesignPanel } from '@/components/dev/design-panel';
import { PhoneFrame, useDevPreviewMode } from '@/components/dev/phone-frame';
import { api, errorMessage } from '@/lib/api';
import { LOGIN_ALIGN_DEFAULT, LoginDesign, type LoginAlign } from './designs';

const ALIGNS: Array<{ value: LoginAlign; label: string }> = [
  { value: 'left', label: 'Esquerda' },
  { value: 'center', label: 'Centro' },
  { value: 'right', label: 'Direita' },
];
const DEV = process.env.NODE_ENV === 'development';
const DEV_STORE = 'dev-login-design';
const EMAIL_KEY = 'login-email';

function readDevAlign(): LoginAlign | undefined {
  try {
    const s = JSON.parse(localStorage.getItem(DEV_STORE) ?? 'null');
    return ALIGNS.some((a) => a.value === s?.align) ? s.align : undefined;
  } catch {
    return undefined;
  }
}

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [remember, setRemember] = useState(true);
  const [align, setAlign] = useState<LoginAlign>(LOGIN_ALIGN_DEFAULT);
  const mode = useDevPreviewMode(DEV);

  // "Lembrar meu e-mail": preenche o e-mail salvo neste aparelho (a senha o próprio iPhone guarda).
  useEffect(() => {
    const saved = localStorage.getItem(EMAIL_KEY);
    if (saved) setEmail(saved);
  }, []);

  // Só no computador: alinhamento escolhido no painel (a tela na moldura acompanha via "storage").
  useEffect(() => {
    if (!DEV) return;
    const apply = () => {
      const a = readDevAlign();
      if (a) setAlign(a);
    };
    apply();
    window.addEventListener('storage', apply);
    return () => window.removeEventListener('storage', apply);
  }, []);

  function pickAlign(a: LoginAlign) {
    setAlign(a);
    localStorage.setItem(DEV_STORE, JSON.stringify({ align: a }));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await api('/auth/login', { method: 'POST', body: { email: email.trim(), password } });
      if (remember) localStorage.setItem(EMAIL_KEY, email.trim());
      else localStorage.removeItem(EMAIL_KEY);
      const next = new URLSearchParams(window.location.search).get('next');
      const target = next && next.startsWith('/') && !next.startsWith('//') ? next : '/';
      // Navegação "cheia" para o proxy enxergar o cookie novo (dentro da moldura, navega a página toda).
      (mode === 'embed' ? window.top! : window).location.replace(target);
    } catch (err) {
      setError(errorMessage(err));
      setLoading(false);
    }
  }

  const panel = DEV && mode !== 'embed' && (
    <DesignPanel
      title="Login"
      groups={[{ label: 'Posição', options: ALIGNS, value: align, onChange: (v) => pickAlign(v as LoginAlign) }]}
    />
  );

  // `DEV &&` deixa o build de produção remover a moldura inteira (e o painel) do código.
  if (DEV && mode === 'frame') {
    return (
      <>
        <PhoneFrame src="/login?embed=1" />
        {panel}
      </>
    );
  }

  return (
    <main>
      <LoginDesign
        align={align}
        f={{ email, password, remember, loading, error, setEmail, setPassword, setRemember, onSubmit }}
      />
      {panel}
    </main>
  );
}
