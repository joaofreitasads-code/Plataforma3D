import React from 'react';
import { ArrowUpRight, BellRing, Send } from 'lucide-react';

/** Convite para o grupo exclusivo de membros no Telegram (Central 3D Prime). */
export const TELEGRAM_GROUP_URL = 'https://t.me/+cX0kM-XxpC41N2Q5';

const FIGURES = [
  '/modelos/colecionaveis/vegeta-full-power.png',
  '/modelos/colecionaveis/darth-vader-chibi.png',
  '/modelos/colecionaveis/popeye-justiceiro.png',
];

const PERKS = ['Lançamentos em primeira mão', 'Modelos novos toda semana', 'Ofertas só para membros'];

export function TelegramGroupBanner() {
  return (
    <a
      href={TELEGRAM_GROUP_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Entrar no grupo exclusivo de membros no Telegram"
      className="group relative block overflow-hidden rounded-3xl border-2 border-[#2AABEE]/70 bg-gradient-to-r from-[#0b2236] via-panel to-ink p-5 shadow-[0_0_40px_rgba(42,171,238,0.25)] transition-shadow hover:shadow-[0_0_60px_rgba(42,171,238,0.45)] sm:p-7"
    >
      <div className="pointer-events-none absolute -right-20 -top-24 size-80 rounded-full bg-[#2AABEE]/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 left-1/4 size-72 rounded-full bg-neon/10 blur-3xl" />
      <div className="relative flex flex-col items-center gap-5 text-center sm:flex-row sm:justify-between sm:text-left">
        <div className="max-w-xl space-y-3">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#2AABEE]/60 bg-[#2AABEE]/10 px-3 py-1 text-[11px] font-black uppercase tracking-wider text-[#5cc4f5] sm:text-xs">
            <Send className="size-3.5" /> Central 3D Prime • Telegram
          </span>
          <h2 className="text-2xl font-black uppercase leading-tight tracking-tight text-white sm:text-4xl">
            Grupo exclusivo para{' '}
            <span className="text-[#5cc4f5] drop-shadow-[0_0_18px_rgba(42,171,238,0.7)]">membros</span>
          </h2>
          <p className="text-sm leading-relaxed text-neutral-300 sm:text-base">
            Entre no nosso grupo do Telegram e receba primeiro os lançamentos, modelos novos e produtos da Central 3D.
          </p>
          <ul className="flex flex-wrap justify-center gap-2 sm:justify-start">
            {PERKS.map((perk) => (
              <li
                key={perk}
                className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-bold text-neutral-200 sm:text-xs"
              >
                {perk}
              </li>
            ))}
          </ul>
          <span className="inline-flex items-center gap-2 rounded-2xl bg-[#2AABEE] px-6 py-3.5 text-sm font-black uppercase text-white shadow-[0_10px_30px_-8px_rgba(42,171,238,0.9)] transition-transform group-hover:scale-[1.03] sm:text-base">
            <Send className="size-5" /> Entrar no grupo <ArrowUpRight className="size-5" />
          </span>
          <p className="flex items-center justify-center gap-1.5 text-[11px] text-neutral-400 sm:justify-start sm:text-xs">
            <BellRing className="size-3.5" /> Ative as notificações para não perder nenhuma oferta.
          </p>
        </div>
        <div className="relative flex h-36 w-64 shrink-0 items-end justify-center sm:h-44 sm:w-80" aria-hidden="true">
          {FIGURES.map((src, i) => (
            <img
              key={src}
              src={src}
              alt=""
              loading="lazy"
              className={`absolute bottom-0 object-contain drop-shadow-[0_0_18px_rgba(42,171,238,0.45)] ${
                i === 0 ? 'z-10 h-full' : i === 1 ? 'left-0 h-[78%]' : 'right-0 h-[78%]'
              }`}
            />
          ))}
        </div>
      </div>
    </a>
  );
}

export default TelegramGroupBanner;
