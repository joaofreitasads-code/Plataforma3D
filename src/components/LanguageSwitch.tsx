import React from 'react';
import { getLang, setLang, type Lang } from '../i18n';

const OPTIONS: { lang: Lang; flag: string; label: string }[] = [
  { lang: 'pt', flag: '🇧🇷', label: 'PT' },
  { lang: 'en', flag: '🇺🇸', label: 'EN' },
];

/** Seletor de idioma: Português (BR) ou English (US). */
export function LanguageSwitch({ className = '' }: { className?: string }) {
  const current = getLang();
  return (
    <div
      data-no-translate
      role="group"
      aria-label="Idioma / Language"
      className={`inline-flex items-center rounded-full border border-edge bg-panel p-0.5 text-[11px] font-black ${className}`}
    >
      {OPTIONS.map((o) => (
        <button
          key={o.lang}
          type="button"
          onClick={() => o.lang !== current && setLang(o.lang)}
          aria-pressed={o.lang === current}
          title={o.lang === 'pt' ? 'Português (Brasil)' : 'English (US)'}
          className={`flex items-center gap-1 rounded-full px-2 py-1 transition-colors cursor-pointer ${
            o.lang === current ? 'bg-neon text-black' : 'text-neutral-300 hover:text-white'
          }`}
        >
          <span aria-hidden="true">{o.flag}</span>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export default LanguageSwitch;
