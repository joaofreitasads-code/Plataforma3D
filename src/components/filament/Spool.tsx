import React, { useId } from 'react';
import type { Finish } from './data';

function shade(hex: string, amt: number) {
  const n = parseInt(hex.replace('#', '').padEnd(6, '0').slice(0, 6), 16);
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(amt < 0 ? v * (1 + amt) : v + (255 - v) * amt)));
  const r = f((n >> 16) & 255);
  const g = f((n >> 8) & 255);
  const b = f(n & 255);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

function lum(hex: string) {
  const n = parseInt(hex.replace('#', '').padEnd(6, '0').slice(0, 6), 16);
  return (0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255;
}

/**
 * Carretel de filamento ilustrado (vista frontal), com o nível que resta.
 * `level` de 0 a 1.
 */
export const Spool: React.FC<{
  color: string;
  level: number;
  finish?: Finish;
  size?: number | string;
  className?: string;
  flange?: 'preto' | 'cinza' | 'transparente';
}> = ({ color, level, finish = 'normal', size = 120, className, flange = 'preto' }) => {
  const id = 'sp' + useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const hub = 34;
  const max = 87;
  const lv = Math.max(0, Math.min(1, level));
  const rF = lv <= 0 ? hub : hub + 4 + (max - hub - 4) * lv;
  const light = lum(color) > 0.8;
  const base = finish === 'transparente' ? shade(color, 0.15) : color;
  const fl =
    flange === 'transparente'
      ? { a: 'rgba(210,215,225,0.55)', b: 'rgba(160,168,180,0.55)', rim: 'rgba(255,255,255,0.8)' }
      : flange === 'cinza'
        ? { a: '#5b6170', b: '#353a44', rim: '#8a90a0' }
        : { a: '#34343a', b: '#141417', rim: '#55555e' };
  // linhas do enrolamento
  const rings: number[] = [];
  for (let r = hub + 3; r < rF - 0.6; r += 2.1) rings.push(r);
  const sparkles =
    finish === 'glitter'
      ? Array.from({ length: 46 }, (_, i) => {
          const a = (i * 137.5 * Math.PI) / 180;
          const rr = hub + 4 + ((i * 53) % 100) / 100 * Math.max(1, rF - hub - 6);
          return { x: 100 + rr * Math.cos(a), y: 100 + rr * Math.sin(a), s: 0.6 + ((i * 7) % 5) / 5 };
        })
      : [];

  return (
    <svg viewBox="0 0 200 200" width={size} height={size} className={className} role="img" aria-label="Carretel de filamento">
      <defs>
        <radialGradient id={`fl-${id}`} cx="40%" cy="35%" r="75%">
          <stop offset="0%" stopColor={fl.a} />
          <stop offset="100%" stopColor={fl.b} />
        </radialGradient>
        <radialGradient id={`fil-${id}`} cx="50%" cy="50%" r="50%">
          <stop offset={`${(hub / 100) * 100}%`} stopColor={shade(base, -0.28)} />
          <stop offset={`${((hub + (rF - hub) * 0.55) / 100) * 100}%`} stopColor={base} />
          <stop offset={`${(rF / 100) * 100}%`} stopColor={shade(base, -0.18)} />
        </radialGradient>
        <linearGradient id={`hl-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity={finish === 'silk' ? 0.75 : finish === 'matte' ? 0.08 : 0.32} />
          <stop offset="42%" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="58%" stopColor="#000000" stopOpacity="0" />
          <stop offset="100%" stopColor="#000000" stopOpacity={finish === 'matte' ? 0.1 : 0.22} />
        </linearGradient>
        {finish === 'silk' && (
          <linearGradient id={`silk-${id}`} x1="0" y1="1" x2="1" y2="0">
            <stop offset="30%" stopColor="#ffffff" stopOpacity="0" />
            <stop offset="48%" stopColor="#ffffff" stopOpacity="0.55" />
            <stop offset="56%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
        )}
        <radialGradient id={`hub-${id}`} cx="45%" cy="40%" r="60%">
          <stop offset="0%" stopColor="#3a3a42" />
          <stop offset="100%" stopColor="#18181c" />
        </radialGradient>
        <filter id={`sh-${id}`} x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="5" stdDeviation="5" floodColor="#1b1408" floodOpacity="0.28" />
        </filter>
        <mask id={`m-${id}`}>
          <circle cx="100" cy="100" r={rF} fill="#fff" />
          <circle cx="100" cy="100" r={hub} fill="#000" />
        </mask>
      </defs>

      <g filter={`url(#sh-${id})`}>
        <circle cx="100" cy="100" r="96" fill={`url(#fl-${id})`} />
      </g>
      <circle cx="100" cy="100" r="95" fill="none" stroke={fl.rim} strokeWidth="1.4" />
      <circle cx="100" cy="100" r="90.5" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
      {[0, 60, 120, 180, 240, 300].map((a) => (
        <circle key={a} cx={100 + 91.5 * Math.cos((a * Math.PI) / 180)} cy={100 + 91.5 * Math.sin((a * Math.PI) / 180)} r="1.4" fill="rgba(0,0,0,0.45)" />
      ))}

      {lv > 0 && (
        <g mask={`url(#m-${id})`}>
          <circle cx="100" cy="100" r={rF} fill={`url(#fil-${id})`} opacity={finish === 'transparente' ? 0.78 : 1} />
          {rings.map((r) => (
            <circle key={r} cx="100" cy="100" r={r} fill="none" stroke={light ? 'rgba(0,0,0,0.07)' : 'rgba(0,0,0,0.13)'} strokeWidth="0.55" />
          ))}
          {rings
            .filter((_, i) => i % 2 === 0)
            .map((r) => (
              <circle key={`w${r}`} cx="100" cy="100" r={r + 1} fill="none" stroke="rgba(255,255,255,0.10)" strokeWidth="0.4" />
            ))}
          <circle cx="100" cy="100" r={rF} fill={`url(#hl-${id})`} />
          {finish === 'silk' && <circle cx="100" cy="100" r={rF} fill={`url(#silk-${id})`} />}
          {sparkles.map((p, i) => (
            <circle key={i} cx={p.x} cy={p.y} r={p.s} fill="#ffffff" opacity="0.85" />
          ))}
          <circle cx="100" cy="100" r={rF - 0.5} fill="none" stroke="rgba(0,0,0,0.25)" strokeWidth="1" />
        </g>
      )}

      {/* cubo central */}
      <circle cx="100" cy="100" r={hub} fill={`url(#hub-${id})`} />
      {[0, 72, 144, 216, 288].map((a) => {
        const r1 = 19;
        const r2 = 30;
        const w = 22;
        const p = (r: number, ang: number) => `${100 + r * Math.cos(((ang - 90) * Math.PI) / 180)} ${100 + r * Math.sin(((ang - 90) * Math.PI) / 180)}`;
        return (
          <path
            key={a}
            d={`M ${p(r1, a - w / 2)} L ${p(r2, a - w / 2)} A ${r2} ${r2} 0 0 1 ${p(r2, a + w / 2)} L ${p(r1, a + w / 2)} A ${r1} ${r1} 0 0 0 ${p(r1, a - w / 2)} Z`}
            fill="rgba(0,0,0,0.55)"
          />
        );
      })}
      <circle cx="100" cy="100" r="13" fill="#f2efe9" />
      <circle cx="100" cy="100" r="13" fill="none" stroke="rgba(0,0,0,0.35)" strokeWidth="2.2" />
      <circle cx="100" cy="100" r={hub} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
      <path d="M 40 52 A 70 70 0 0 1 84 26" stroke="rgba(255,255,255,0.18)" strokeWidth="3" fill="none" strokeLinecap="round" />
    </svg>
  );
};

export default Spool;
