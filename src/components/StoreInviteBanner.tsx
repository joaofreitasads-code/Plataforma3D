import React from 'react';
import { ArrowUpRight, Store } from 'lucide-react';

/** Convite para a loja da Central 3D (abre a loja externa em nova aba). */
export const STORE_INVITE_URL = 'https://loja3d-plum.vercel.app/';

const FIGURES = [
  '/modelos/colecionaveis/goku-blue.png',
  '/modelos/colecionaveis/homem-aranha-chibi.png',
  '/modelos/colecionaveis/sonic-mini.png',
];

export function StoreInviteBanner() {
  return (
    <a
      href={STORE_INVITE_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Venha fazer parte da nossa loja"
      className="group relative block overflow-hidden rounded-3xl border-2 border-neon/60 bg-gradient-to-r from-forest via-panel to-ink p-5 shadow-[0_0_40px_rgba(57,255,20,0.25)] transition-shadow hover:shadow-[0_0_60px_rgba(57,255,20,0.45)] sm:p-7"
    >
      <div className="pointer-events-none absolute -right-20 -top-24 size-80 rounded-full bg-neon/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 left-1/4 size-72 rounded-full bg-neon/10 blur-3xl" />
      <div className="relative flex flex-col items-center gap-5 text-center sm:flex-row sm:justify-between sm:text-left">
        <div className="max-w-xl space-y-3">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-neon/60 bg-neon/10 px-3 py-1 text-[11px] font-black uppercase tracking-wider text-neon sm:text-xs">
            <Store className="size-3.5" /> Loja Central 3D
          </span>
          <h2 className="text-2xl font-black uppercase leading-tight tracking-tight text-white sm:text-4xl">
            Venha fazer parte da <span className="text-neon drop-shadow-[0_0_18px_rgba(57,255,20,0.7)]">nossa loja</span>
          </h2>
          <p className="text-sm leading-relaxed text-neutral-300 sm:text-base">
            Conheça a loja da Central 3D e aproveite tudo o que preparamos para você.
          </p>
          <span className="inline-flex items-center gap-2 rounded-2xl bg-neon px-6 py-3.5 text-sm font-black uppercase text-black shadow-[0_10px_30px_-8px_rgba(57,255,20,0.9)] transition-transform group-hover:scale-[1.03] sm:text-base">
            Acessar a loja <ArrowUpRight className="size-5" />
          </span>
        </div>
        <div className="relative flex h-36 w-64 shrink-0 items-end justify-center sm:h-44 sm:w-80" aria-hidden="true">
          {FIGURES.map((src, i) => (
            <img
              key={src}
              src={src}
              alt=""
              loading="lazy"
              className={`absolute bottom-0 object-contain drop-shadow-[0_0_18px_rgba(57,255,20,0.45)] ${
                i === 0 ? 'z-10 h-full' : i === 1 ? 'left-0 h-[78%]' : 'right-0 h-[78%]'
              }`}
            />
          ))}
        </div>
      </div>
    </a>
  );
}

export default StoreInviteBanner;
