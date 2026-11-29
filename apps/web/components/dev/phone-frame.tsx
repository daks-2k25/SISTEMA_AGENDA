'use client';

import { useEffect, useState } from 'react';

/**
 * Moldura de iPhone (390×844) para ver uma tela no computador exatamente como no celular.
 * Ferramenta de desenvolvimento — usada só no `next dev`.
 * A página carregada com `?embed=1` deve simular as áreas seguras (ver `useDevPreviewMode`).
 */
export function PhoneFrame({ src }: { src: string }) {
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const fit = () => setScale(Math.min(1, (window.innerHeight - 48) / 868));
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);
  return (
    <div className="flex min-h-dvh items-center justify-center bg-[#d9d6d7] py-6">
      <div style={{ transform: `scale(${scale})`, transformOrigin: 'center' }}>
        <div className="relative h-[868px] w-[414px] rounded-[3.6rem] bg-[#1a1412] p-3 shadow-[0_50px_80px_-30px_rgba(35,26,23,0.6),inset_0_0_0_2px_#3b2c27]">
          <div className="absolute left-1/2 top-[22px] z-10 h-[30px] w-[118px] -translate-x-1/2 rounded-full bg-black" />
          <iframe title="Prévia no iPhone" src={src} className="h-[844px] w-[390px] rounded-[2.9rem] bg-background" />
        </div>
        <p className="mt-3 text-center text-[13px] font-medium text-muted-foreground">
          Prévia iPhone 390×844 · só no computador
        </p>
      </div>
    </div>
  );
}

/**
 * Só no computador (dev): decide se a página mostra a moldura ("frame"), se ela própria
 * está dentro da moldura ("embed" — simula entalhe e barra de gestos) ou o modo normal.
 */
export function useDevPreviewMode(enabled: boolean) {
  const [mode, setMode] = useState<'normal' | 'frame' | 'embed'>('normal');
  useEffect(() => {
    if (!enabled) return;
    if (new URLSearchParams(window.location.search).has('embed')) {
      document.documentElement.style.setProperty('--safe-top', '47px');
      document.documentElement.style.setProperty('--safe-bottom', '34px');
      setMode('embed');
      return;
    }
    const check = () => setMode(window.innerWidth >= 640 ? 'frame' : 'normal');
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, [enabled]);
  return mode;
}
