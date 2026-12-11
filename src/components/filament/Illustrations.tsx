import React from 'react';
import Spool from './Spool';

/** Cena "prateleira do ateliê" em estilo editorial (tons suaves). */
export const ShelfScene: React.FC<{ colors?: string[]; className?: string }> = ({ colors = ['#f4a6b8', '#8fb8de', '#e9c46a', '#9ad3bc'], className }) => {
  const c = [...colors, '#f4a6b8', '#8fb8de', '#e9c46a', '#9ad3bc'].slice(0, 4);
  return (
    <svg viewBox="0 0 560 300" className={className} role="img" aria-label="Prateleira com carretéis de filamento">
      <defs>
        <linearGradient id="ps-wood" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d9a877" />
          <stop offset="1" stopColor="#b9834f" />
        </linearGradient>
        <linearGradient id="ps-pot" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#e7a07c" />
          <stop offset="1" stopColor="#c97a56" />
        </linearGradient>
        <linearGradient id="ps-vase" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fbe3d6" />
          <stop offset="1" stopColor="#f2c3ae" />
        </linearGradient>
      </defs>
      {/* manchas de fundo */}
      <circle cx="120" cy="110" r="96" fill="#f6dfe3" />
      <circle cx="430" cy="90" r="80" fill="#e4e7f7" />
      <ellipse cx="300" cy="70" rx="60" ry="46" fill="#fbefd9" />
      {/* planta pendurada */}
      <path d="M 500 0 L 500 34" stroke="#b9834f" strokeWidth="2" />
      <path d="M 482 34 h 36 l -5 26 h -26 z" fill="url(#ps-pot)" />
      {[
        'M 490 60 q -8 30 -2 58',
        'M 500 60 q 2 34 -6 70',
        'M 510 60 q 12 26 8 52',
      ].map((d, i) => (
        <path key={i} d={d} stroke="#5b8c6a" strokeWidth="2" fill="none" />
      ))}
      {[
        [486, 76, -30], [490, 96, 20], [486, 112, -25], [500, 82, 30], [497, 104, -20], [494, 124, 25], [513, 74, 35], [517, 94, -15], [517, 108, 30],
      ].map(([x, y, r], i) => (
        <ellipse key={i} cx={x} cy={y} rx="6" ry="3.6" fill={i % 2 ? '#7fb08b' : '#6a9d78'} transform={`rotate(${r} ${x} ${y})`} />
      ))}
      {/* brilhos */}
      {[
        [60, 40], [250, 26], [380, 180], [545, 160],
      ].map(([x, y], i) => (
        <path key={i} d={`M ${x} ${y - 7} L ${x + 2} ${y - 2} L ${x + 7} ${y} L ${x + 2} ${y + 2} L ${x} ${y + 7} L ${x - 2} ${y + 2} L ${x - 7} ${y} L ${x - 2} ${y - 2} Z`} fill="#e9b949" opacity="0.8" />
      ))}

      {/* prateleira */}
      <rect x="30" y="236" width="500" height="16" rx="3" fill="url(#ps-wood)" />
      <rect x="30" y="250" width="500" height="5" rx="2" fill="#a06f40" opacity="0.6" />
      <path d="M 80 255 v 26 h 18" stroke="#3d3a36" strokeWidth="5" fill="none" strokeLinecap="round" />
      <path d="M 480 255 v 26 h -18" stroke="#3d3a36" strokeWidth="5" fill="none" strokeLinecap="round" />
      <ellipse cx="280" cy="292" rx="230" ry="6" fill="#000" opacity="0.05" />

      {/* carretéis */}
      <g transform="translate(46 98)">
        <Spool color={c[0]} level={0.9} size={140} />
      </g>
      <g transform="translate(166 120)">
        <Spool color={c[1]} level={0.6} size={118} flange="cinza" />
      </g>
      <g transform="translate(274 106)">
        <Spool color={c[2]} level={0.75} size={132} finish="silk" />
      </g>

      {/* vaso impresso em 3D (low poly) com folhas */}
      <path d="M 428 150 q -14 -30 -30 -40" stroke="#5b8c6a" strokeWidth="3" fill="none" />
      <path d="M 432 150 q 6 -40 22 -54" stroke="#5b8c6a" strokeWidth="3" fill="none" />
      <path d="M 436 152 q 22 -22 40 -24" stroke="#5b8c6a" strokeWidth="3" fill="none" />
      <ellipse cx="398" cy="110" rx="16" ry="8" fill="#7fb08b" transform="rotate(35 398 110)" />
      <ellipse cx="454" cy="98" rx="16" ry="8" fill="#6a9d78" transform="rotate(-55 454 98)" />
      <ellipse cx="474" cy="128" rx="15" ry="7" fill="#7fb08b" transform="rotate(-10 474 128)" />
      <path d="M 404 150 L 466 150 L 476 190 L 458 236 L 412 236 L 394 190 Z" fill="url(#ps-vase)" />
      <path d="M 404 150 L 435 190 L 466 150 M 394 190 L 435 190 L 476 190 M 412 236 L 435 190 L 458 236" stroke="#e3a98f" strokeWidth="1.5" fill="none" />

      {/* cubo de calibração */}
      <g transform="translate(482 206)">
        <path d="M 0 10 L 16 2 L 32 10 L 32 30 L 16 38 L 0 30 Z" fill={c[3]} />
        <path d="M 0 10 L 16 18 L 32 10 M 16 18 L 16 38" stroke="rgba(0,0,0,0.18)" strokeWidth="1.2" fill="none" />
        <path d="M 16 2 L 32 10 L 16 18 L 0 10 Z" fill="#fff" opacity="0.35" />
      </g>
    </svg>
  );
};

/** Ilustração para telas vazias. */
export const EmptyScene: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="0 0 320 220" className={className} role="img" aria-label="Caixa com carretéis">
    <circle cx="160" cy="112" r="96" fill="#f6dfe3" />
    <circle cx="246" cy="60" r="34" fill="#e4e7f7" />
    <g transform="translate(70 30)">
      <Spool color="#8fb8de" level={0.8} size={96} />
    </g>
    <g transform="translate(150 22)">
      <Spool color="#f4a6b8" level={0.55} size={104} flange="cinza" />
    </g>
    <path d="M 60 120 L 260 120 L 248 200 L 72 200 Z" fill="#d9a877" />
    <path d="M 60 120 L 260 120 L 268 104 L 52 104 Z" fill="#e8bd8f" />
    <path d="M 150 142 h 20 v 22 l -10 -6 l -10 6 Z" fill="#fff" opacity="0.7" />
    <ellipse cx="160" cy="206" rx="104" ry="6" fill="#000" opacity="0.06" />
  </svg>
);

/** Caixa seca com sílica (guia de armazenamento). */
export const DryBoxScene: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="0 0 240 160" className={className} role="img" aria-label="Caixa seca com sílica">
    <circle cx="120" cy="84" r="70" fill="#e4f1ea" />
    <rect x="34" y="56" width="172" height="88" rx="10" fill="#ffffff" stroke="#cfd8d3" strokeWidth="2" />
    <rect x="30" y="46" width="180" height="16" rx="6" fill="#9ad3bc" />
    <g transform="translate(46 66)">
      <Spool color="#f4a6b8" level={0.7} size={70} />
    </g>
    <g transform="translate(118 66)">
      <Spool color="#e9c46a" level={0.5} size={70} />
    </g>
    {Array.from({ length: 14 }, (_, i) => (
      <circle key={i} cx={56 + i * 9.5} cy={138} r="3.2" fill={i % 3 === 0 ? '#f59e0b' : '#60a5fa'} opacity="0.85" />
    ))}
    <rect x="176" y="70" width="22" height="16" rx="3" fill="#1f2937" />
    <text x="187" y="81.5" fontSize="8" fill="#6ee7b7" textAnchor="middle" fontFamily="monospace">
      18%
    </text>
  </svg>
);
