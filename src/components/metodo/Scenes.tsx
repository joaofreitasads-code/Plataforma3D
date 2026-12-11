import React from 'react';

/** Cena principal: celular com anúncio, notificações de venda, caixa e impressora. */
export const StoreScene: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="0 0 640 520" className={className} role="img" aria-label="Celular com anúncio de produto 3D vendendo">
    <defs>
      <linearGradient id="ms-bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#fde68a" />
        <stop offset="1" stopColor="#fdba74" />
      </linearGradient>
      <linearGradient id="ms-phone" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#1e293b" />
        <stop offset="1" stopColor="#0f172a" />
      </linearGradient>
      <linearGradient id="ms-vase" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#f472b6" />
        <stop offset="1" stopColor="#db2777" />
      </linearGradient>
      <linearGradient id="ms-box" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#e2b17a" />
        <stop offset="1" stopColor="#c48a4f" />
      </linearGradient>
      <filter id="ms-sh" x="-30%" y="-30%" width="160%" height="160%">
        <feDropShadow dx="0" dy="14" stdDeviation="14" floodColor="#0f172a" floodOpacity="0.28" />
      </filter>
      <filter id="ms-sh2" x="-30%" y="-30%" width="160%" height="160%">
        <feDropShadow dx="0" dy="8" stdDeviation="8" floodColor="#0f172a" floodOpacity="0.18" />
      </filter>
    </defs>

    <circle cx="330" cy="270" r="220" fill="url(#ms-bg)" opacity="0.55" />
    <circle cx="520" cy="110" r="60" fill="#fef3c7" />
    <circle cx="110" cy="420" r="48" fill="#ffedd5" />

    {/* impressora 3D */}
    <g transform="translate(40 150)" filter="url(#ms-sh2)">
      <rect x="0" y="0" width="150" height="190" rx="14" fill="#334155" />
      <rect x="12" y="14" width="126" height="150" rx="8" fill="#0f172a" />
      <rect x="20" y="40" width="110" height="8" rx="4" fill="#64748b" />
      <rect x="62" y="48" width="26" height="22" rx="4" fill="#f59e0b" />
      <path d="M 75 70 l -5 10 h 10 z" fill="#fbbf24" />
      <path d="M 52 150 q 23 -12 46 0 l -6 -48 q -17 -8 -34 0 z" fill="url(#ms-vase)" />
      <path d="M 58 104 q 17 -6 34 0" stroke="#fbcfe8" strokeWidth="2" fill="none" />
      <path d="M 56 120 q 19 -6 38 0" stroke="#fbcfe8" strokeWidth="2" fill="none" />
      <rect x="24" y="150" width="102" height="8" rx="3" fill="#475569" />
      <rect x="0" y="176" width="150" height="14" rx="6" fill="#1e293b" />
      <circle cx="128" cy="183" r="3" fill="#22c55e" />
    </g>

    {/* celular */}
    <g transform="translate(220 40)" filter="url(#ms-sh)">
      <rect x="0" y="0" width="230" height="440" rx="36" fill="url(#ms-phone)" />
      <rect x="10" y="10" width="210" height="420" rx="28" fill="#ffffff" />
      <rect x="85" y="18" width="60" height="14" rx="7" fill="#0f172a" />
      {/* barra de busca */}
      <rect x="24" y="44" width="182" height="30" rx="15" fill="#f1f5f9" />
      <circle cx="42" cy="59" r="6" fill="none" stroke="#94a3b8" strokeWidth="2" />
      <rect x="56" y="55" width="90" height="8" rx="4" fill="#cbd5e1" />
      {/* foto do produto */}
      <rect x="24" y="86" width="182" height="160" rx="16" fill="#fdf2f8" />
      <ellipse cx="115" cy="226" rx="52" ry="8" fill="#000" opacity="0.06" />
      <path d="M 82 222 q 33 -16 66 0 l -10 -82 q -23 -10 -46 0 z" fill="url(#ms-vase)" />
      <path d="M 90 168 q 25 -8 50 0 M 86 194 q 29 -8 58 0" stroke="#fbcfe8" strokeWidth="2.5" fill="none" />
      <path d="M 104 140 q -10 -22 -24 -28 M 115 138 q 2 -26 14 -36 M 124 141 q 14 -14 28 -16" stroke="#16a34a" strokeWidth="3" fill="none" strokeLinecap="round" />
      <ellipse cx="80" cy="112" rx="10" ry="5" fill="#22c55e" transform="rotate(30 80 112)" />
      <ellipse cx="129" cy="102" rx="10" ry="5" fill="#16a34a" transform="rotate(-50 129 102)" />
      <ellipse cx="152" cy="125" rx="10" ry="5" fill="#22c55e" />
      <rect x="34" y="96" width="62" height="18" rx="9" fill="#10b981" />
      <text x="65" y="109" fontSize="9" fontWeight="700" fill="#fff" textAnchor="middle" fontFamily="Poppins, sans-serif">
        Mais vendido
      </text>
      {/* textos */}
      <rect x="24" y="258" width="170" height="10" rx="5" fill="#334155" />
      <rect x="24" y="274" width="120" height="10" rx="5" fill="#334155" />
      <text x="24" y="310" fontSize="24" fontWeight="800" fill="#0f172a" fontFamily="Poppins, sans-serif">
        R$ 49,90
      </text>
      <text x="24" y="328" fontSize="10" fill="#16a34a" fontWeight="700" fontFamily="Poppins, sans-serif">
        Chega amanhã
      </text>
      {[0, 1, 2, 3, 4].map((i) => (
        <path key={i} d={`M ${30 + i * 16} 342 l 3 6 h 7 l -5.5 4 l 2 7 l -6.5 -4 l -6.5 4 l 2 -7 l -5.5 -4 h 7 z`} fill="#f59e0b" />
      ))}
      <text x="112" y="356" fontSize="10" fill="#64748b" fontFamily="Poppins, sans-serif">
        (1.248)
      </text>
      <rect x="24" y="372" width="182" height="40" rx="20" fill="#0f172a" />
      <text x="115" y="397" fontSize="13" fontWeight="700" fill="#fff" textAnchor="middle" fontFamily="Poppins, sans-serif">
        Comprar agora
      </text>
    </g>

    {/* notificações */}
    {[
      { x: 400, y: 70, t: 'Nova venda!', v: 'R$ 49,90' },
      { x: 430, y: 160, t: 'Nova venda!', v: 'R$ 89,70' },
      { x: 400, y: 250, t: 'Avaliação ★★★★★', v: '“Amei, chegou rápido!”' },
    ].map((n, i) => (
      <g key={i} transform={`translate(${n.x} ${n.y})`} filter="url(#ms-sh2)">
        <rect x="0" y="0" width="200" height="62" rx="18" fill="#ffffff" />
        <circle cx="31" cy="31" r="17" fill={i === 2 ? '#fef3c7' : '#dcfce7'} />
        {i === 2 ? (
          <path d="M 31 21 l 3 7 h 7 l -5.6 4.2 l 2.2 7.2 l -6.6 -4.4 l -6.6 4.4 l 2.2 -7.2 l -5.6 -4.2 h 7 z" fill="#f59e0b" />
        ) : (
          <text x="31" y="37" fontSize="16" fontWeight="800" fill="#16a34a" textAnchor="middle" fontFamily="Poppins, sans-serif">
            $
          </text>
        )}
        <text x="58" y="27" fontSize="12" fontWeight="800" fill="#0f172a" fontFamily="Poppins, sans-serif">
          {n.t}
        </text>
        <text x="58" y="45" fontSize="11" fill="#64748b" fontFamily="Poppins, sans-serif">
          {n.v}
        </text>
      </g>
    ))}

    {/* caixas */}
    <g transform="translate(470 360)" filter="url(#ms-sh2)">
      <path d="M 0 30 L 70 0 L 140 30 L 140 110 L 70 140 L 0 110 Z" fill="url(#ms-box)" />
      <path d="M 0 30 L 70 60 L 140 30 M 70 60 L 70 140" stroke="#a16207" strokeWidth="2" fill="none" opacity="0.5" />
      <path d="M 35 15 L 105 45 L 105 62 L 35 32 Z" fill="#fef3c7" opacity="0.65" />
      <rect x="84" y="78" width="40" height="26" rx="3" fill="#fff" transform="skewY(-23) translate(0 40)" />
    </g>
    <g transform="translate(60 380)" filter="url(#ms-sh2)">
      <path d="M 0 20 L 50 0 L 100 20 L 100 76 L 50 96 L 0 76 Z" fill="url(#ms-box)" />
      <path d="M 0 20 L 50 40 L 100 20 M 50 40 L 50 96" stroke="#a16207" strokeWidth="2" fill="none" opacity="0.5" />
    </g>

    {/* gráfico */}
    <g transform="translate(470 296)">
      <path d="M 0 44 L 30 30 L 58 36 L 100 4" stroke="#16a34a" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M 88 2 L 102 2 L 102 16" stroke="#16a34a" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  </svg>
);
