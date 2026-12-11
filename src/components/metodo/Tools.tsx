import React, { useMemo, useState } from 'react';
import { Copy, Check, Search, Info, Lightbulb, RotateCcw } from 'lucide-react';
import { ANSWERS, CHECKLIST, IDEAS } from './toolsData';
import { FEES_DATE } from './content';

export const cx = (...c: Array<string | false | null | undefined>) => c.filter(Boolean).join(' ');
const brl = (v: number) => (Number.isFinite(v) ? v : 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const numStr = (v: string) => {
  // aceita "29,90" e "29.90"
  const x = parseFloat(v.includes(',') ? v.replace(/\./g, '').replace(',', '.') : v);
  return Number.isFinite(x) ? x : 0;
};

export const inputCls =
  'w-full h-11 px-3.5 rounded-xl bg-white border border-slate-200 text-[14px] text-slate-900 placeholder:text-slate-400 outline-none focus:border-slate-900 focus:ring-4 focus:ring-slate-900/5 transition';

const Label: React.FC<React.PropsWithChildren<{ text: string; hint?: string; className?: string }>> = ({ text, hint, className, children }) => (
  <label className={cx('block', className)}>
    <span className="block text-[12px] font-semibold text-slate-600 mb-1.5">{text}</span>
    {children}
    {hint && <span className="block text-[11px] text-slate-400 mt-1">{hint}</span>}
  </label>
);

export function useCopy() {
  const [copied, setCopied] = useState('');
  const copy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    setCopied(key);
    setTimeout(() => setCopied(''), 1800);
  };
  return { copied, copy };
}

const CopyBtn: React.FC<{ id: string; text: string; c: ReturnType<typeof useCopy>; label?: string; dark?: boolean }> = ({ id, text, c, label = 'Copiar', dark }) => (
  <button
    type="button"
    onClick={() => c.copy(id, text)}
    className={cx(
      'inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full text-[12.5px] font-bold transition shrink-0',
      c.copied === id ? 'bg-emerald-500 text-white' : dark ? 'bg-slate-900 text-white hover:bg-black' : 'bg-slate-100 text-slate-800 hover:bg-slate-200',
    )}
  >
    {c.copied === id ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />} {c.copied === id ? 'Copiado!' : label}
  </button>
);

const Panel: React.FC<React.PropsWithChildren<{ className?: string }>> = ({ className, children }) => (
  <div className={cx('rounded-3xl bg-white border border-slate-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_18px_40px_-28px_rgba(15,23,42,0.35)]', className)}>{children}</div>
);

/* ------------------------------------------------------------------ */
/* Calculadora de preço                                                */
/* ------------------------------------------------------------------ */

interface Fees {
  mlClassico: string;
  mlPremium: string;
  mlAbaixo79: string;
  mlFrete: string;
  shopeeExtra: string;
}

const SHOPEE_TIERS: Array<{ max: number; pct: number; fixed: number; label: string }> = [
  { max: 79.99, pct: 20, fixed: 4.5, label: 'até R$ 79,99: 20% + R$ 4,50' },
  { max: 99.99, pct: 14, fixed: 16, label: 'R$ 80 a 99,99: 14% + R$ 16' },
  { max: 199.99, pct: 14, fixed: 20, label: 'R$ 100 a 199,99: 14% + R$ 20' },
  { max: Infinity, pct: 14, fixed: 26, label: 'a partir de R$ 200: 14% + R$ 26' },
];

type Channel = { key: string; name: string; sub: string; color: string; fee: (p: number) => number; detail: (p: number) => string };

export const PriceCalculator: React.FC = () => {
  const [price, setPrice] = useState('39,90');
  const [cost, setCost] = useState('8,50');
  const [pack, setPack] = useState('2,50');
  const [target, setTarget] = useState(30);
  const [open, setOpen] = useState(false);
  const [f, setF] = useState<Fees>({ mlClassico: '12', mlPremium: '17', mlAbaixo79: '6,25', mlFrete: '20', shopeeExtra: '0' });
  const up = (p: Partial<Fees>) => setF((x) => ({ ...x, ...p }));

  const channels: Channel[] = [
    {
      key: 'mlc',
      name: 'Mercado Livre',
      sub: 'Clássico',
      color: '#eab308',
      fee: (p) => (p * numStr(f.mlClassico)) / 100 + (p < 79 ? numStr(f.mlAbaixo79) : numStr(f.mlFrete)),
      detail: (p) => `${f.mlClassico}% + ${p < 79 ? `${brl(numStr(f.mlAbaixo79))} por unidade` : `${brl(numStr(f.mlFrete))} de frete`}`,
    },
    {
      key: 'mlp',
      name: 'Mercado Livre',
      sub: 'Premium',
      color: '#ca8a04',
      fee: (p) => (p * numStr(f.mlPremium)) / 100 + (p < 79 ? numStr(f.mlAbaixo79) : numStr(f.mlFrete)),
      detail: (p) => `${f.mlPremium}% + ${p < 79 ? `${brl(numStr(f.mlAbaixo79))} por unidade` : `${brl(numStr(f.mlFrete))} de frete`}`,
    },
    {
      key: 'sh',
      name: 'Shopee',
      sub: 'Comissão por faixa',
      color: '#f97316',
      fee: (p) => {
        const t = SHOPEE_TIERS.find((x) => p <= x.max)!;
        return (p * t.pct) / 100 + t.fixed + numStr(f.shopeeExtra);
      },
      detail: (p) => {
        const t = SHOPEE_TIERS.find((x) => p <= x.max)!;
        return `${t.pct}% + ${brl(t.fixed)}${numStr(f.shopeeExtra) ? ` + ${brl(numStr(f.shopeeExtra))}` : ''}`;
      },
    },
  ];

  const p = numStr(price);
  const base = numStr(cost) + numStr(pack);
  const ideal = (c: Channel) => {
    for (let x = Math.max(1, Math.ceil(base)); x < 5000; x += 0.1) {
      const profit = x - c.fee(x) - base;
      if (profit / x >= target / 100) return Math.round(x * 100) / 100;
    }
    return NaN;
  };

  return (
    <div className="space-y-5">
      <div className="grid lg:grid-cols-[360px_1fr] gap-5 items-start">
        <Panel className="p-5 space-y-4">
          <Label text="Preço de venda (R$)">
            <input className={cx(inputCls, 'h-14 text-[22px] font-extrabold')} inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} />
          </Label>
          <div className="grid grid-cols-2 gap-3">
            <Label text="Custo da peça (R$)" hint="filamento + energia + falhas">
              <input className={inputCls} inputMode="decimal" value={cost} onChange={(e) => setCost(e.target.value)} />
            </Label>
            <Label text="Embalagem (R$)" hint="caixa, bolha, etiqueta">
              <input className={inputCls} inputMode="decimal" value={pack} onChange={(e) => setPack(e.target.value)} />
            </Label>
          </div>
          <Label text={`Lucro mínimo desejado: ${target}% do preço`}>
            <input type="range" min={5} max={60} step={5} value={target} onChange={(e) => setTarget(Number(e.target.value))} className="w-full accent-slate-900" />
          </Label>
          <button type="button" onClick={() => setOpen((o) => !o)} className="text-[12.5px] font-bold text-slate-700 underline underline-offset-4">
            {open ? 'Esconder taxas' : 'Ajustar taxas das plataformas'}
          </button>
          {open && (
            <div className="rounded-2xl bg-slate-50 p-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <Label text="ML Clássico (%)">
                  <input className={inputCls} inputMode="decimal" value={f.mlClassico} onChange={(e) => up({ mlClassico: e.target.value })} />
                </Label>
                <Label text="ML Premium (%)">
                  <input className={inputCls} inputMode="decimal" value={f.mlPremium} onChange={(e) => up({ mlPremium: e.target.value })} />
                </Label>
                <Label text="ML abaixo de R$ 79 (R$)" hint="custo por unidade">
                  <input className={inputCls} inputMode="decimal" value={f.mlAbaixo79} onChange={(e) => up({ mlAbaixo79: e.target.value })} />
                </Label>
                <Label text="ML frete acima de R$ 79 (R$)" hint="veja no seu anúncio">
                  <input className={inputCls} inputMode="decimal" value={f.mlFrete} onChange={(e) => up({ mlFrete: e.target.value })} />
                </Label>
                <Label text="Shopee extra por item (R$)" hint="ex.: adicional CPF" className="col-span-2">
                  <input className={inputCls} inputMode="decimal" value={f.shopeeExtra} onChange={(e) => up({ shopeeExtra: e.target.value })} />
                </Label>
              </div>
              <div className="text-[11.5px] text-slate-500 leading-relaxed">
                Shopee: {SHOPEE_TIERS.map((t) => t.label).join(' • ')}
              </div>
            </div>
          )}
          <p className="text-[11px] text-slate-400 flex gap-1.5">
            <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" /> Taxas de referência de {FEES_DATE}. Elas mudam: confirme nas páginas oficiais de cada plataforma.
          </p>
        </Panel>

        <div className="grid sm:grid-cols-3 gap-4">
          {channels.map((c) => {
            const fee = c.fee(p);
            const profit = p - fee - base;
            const margin = p > 0 ? profit / p : 0;
            const id = ideal(c);
            const good = margin >= target / 100;
            return (
              <Panel key={c.key} className="overflow-hidden flex flex-col">
                <div className="h-1.5" style={{ background: c.color }} />
                <div className="p-5 flex-1 flex flex-col">
                  <div className="text-[15px] font-extrabold text-slate-900">{c.name}</div>
                  <div className="text-[12px] text-slate-500">{c.sub}</div>
                  <div className="mt-4 space-y-1.5 text-[13px]">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Taxas</span>
                      <span className="font-semibold text-rose-600">-{brl(fee)}</span>
                    </div>
                    <div className="text-[11px] text-slate-400">{c.detail(p)}</div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Custos</span>
                      <span className="font-semibold text-slate-700">-{brl(base)}</span>
                    </div>
                  </div>
                  <div className={cx('mt-4 rounded-2xl p-3.5', profit < 0 ? 'bg-rose-50' : good ? 'bg-emerald-50' : 'bg-amber-50')}>
                    <div className="text-[11.5px] font-semibold text-slate-500">Lucro por venda</div>
                    <div className={cx('text-[26px] font-extrabold leading-tight', profit < 0 ? 'text-rose-600' : good ? 'text-emerald-600' : 'text-amber-600')}>{brl(profit)}</div>
                    <div className="text-[12px] font-semibold text-slate-600">{Math.round(margin * 100)}% do preço</div>
                  </div>
                  <div className="mt-3 text-[12px] text-slate-500">
                    Para lucrar {target}%: <b className="text-slate-900">{Number.isFinite(id) ? brl(id) : '—'}</b>
                  </div>
                </div>
              </Panel>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Gerador de títulos                                                  */
/* ------------------------------------------------------------------ */

const titleCase = (s: string) =>
  s
    .trim()
    .replace(/\s+/g, ' ')
    .split(' ')
    .map((w) => (/^(de|da|do|das|dos|para|com|e|em|a|o)$/i.test(w) ? w.toLowerCase() : /^\d/.test(w) ? w : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(' ')
    .replace(/^./, (c) => c.toUpperCase());

const cut60 = (s: string) => {
  if (s.length <= 60) return s;
  const w = s.split(' ');
  let out = '';
  for (const x of w) {
    if ((out ? out.length + 1 : 0) + x.length > 60) break;
    out = out ? `${out} ${x}` : x;
  }
  return out.replace(/\s+(de|da|do|para|com|e|em)$/i, '');
};

export const TitleGenerator: React.FC = () => {
  const [d, setD] = useState({ produto: 'Vaso Decorativo', carac: 'Geométrico Low Poly', uso: 'para Suculenta e Cactos', medida: '12cm', extra: 'Kit 3', cor: 'Branco' });
  const c = useCopy();
  const up = (k: keyof typeof d, v: string) => setD((x) => ({ ...x, [k]: v }));
  const list = useMemo(() => {
    const { produto, carac, uso, medida, extra, cor } = d;
    const raw = [
      `${produto} ${carac} ${uso} ${medida}`,
      `${extra} ${produto} ${carac} ${uso}`,
      `${produto} ${uso} ${carac} ${cor} ${medida}`,
      `${produto} ${carac} ${medida} ${extra} ${cor}`,
      `${produto} ${cor} ${carac} ${uso} ${extra}`,
    ];
    return [...new Set(raw.map(titleCase).filter((t) => t.length > 3))];
  }, [d]);
  const fields: Array<[keyof typeof d, string, string]> = [
    ['produto', 'Produto (o que é)', 'Ex.: Organizador de Gaveta'],
    ['carac', 'Característica principal', 'Ex.: Modular, Geométrico'],
    ['uso', 'Uso ou ambiente', 'Ex.: para Cozinha, Escritório'],
    ['medida', 'Tamanho', 'Ex.: 15cm'],
    ['extra', 'Diferencial', 'Ex.: Personalizado, Kit 6'],
    ['cor', 'Cor', 'Ex.: Preto'],
  ];
  return (
    <div className="grid lg:grid-cols-[360px_1fr] gap-5 items-start">
      <Panel className="p-5 grid grid-cols-2 gap-3">
        {fields.map(([k, l, ph]) => (
          <Label key={k} text={l} className={k === 'produto' || k === 'uso' ? 'col-span-2' : ''}>
            <input className={inputCls} value={d[k]} onChange={(e) => up(k, e.target.value)} placeholder={ph} maxLength={40} />
          </Label>
        ))}
        <p className="col-span-2 text-[11.5px] text-slate-400">Use as palavras que o cliente digita na busca. Não use marcas, emojis, “promoção” ou “frete grátis”.</p>
      </Panel>
      <div className="space-y-3">
        {list.map((t, i) => {
          const ml = cut60(t);
          return (
            <Panel key={i} className="p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[15px] font-bold text-slate-900 break-words">{t}</div>
                  <div className="flex flex-wrap gap-2 mt-2">
                    <span className={cx('text-[11px] font-bold px-2 py-0.5 rounded-full', t.length <= 60 ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700')}>
                      {t.length} caracteres {t.length <= 60 ? '• cabe no Mercado Livre' : '• longo para o Mercado Livre'}
                    </span>
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-orange-50 text-orange-700">Shopee ✓</span>
                  </div>
                </div>
                <CopyBtn id={`t${i}`} text={t} c={c} />
              </div>
              {t.length > 60 && (
                <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                  <div className="text-[13px] text-slate-600 min-w-0">
                    <span className="text-[11px] font-bold text-slate-400 block">Versão Mercado Livre ({ml.length})</span>
                    {ml}
                  </div>
                  <CopyBtn id={`m${i}`} text={ml} c={c} />
                </div>
              )}
            </Panel>
          );
        })}
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Gerador de descrição                                                */
/* ------------------------------------------------------------------ */

export const DescriptionGenerator: React.FC = () => {
  const [d, setD] = useState({
    produto: 'Vaso Decorativo Geométrico',
    beneficio: 'Deixa qualquer cantinho da casa mais bonito e moderno. Perfeito para suculentas, cactos e plantas pequenas.',
    material: 'PLA (plástico biodegradável de alta qualidade)',
    medidas: '12 cm de altura x 10 cm de largura',
    cores: 'Branco, Preto, Rosa, Verde e Cinza',
    prazo: '2',
    personalizado: false,
    inclui: '1 vaso decorativo',
    cuidados: 'Limpe com pano úmido. Não deixe exposto ao sol forte por muito tempo nem perto de fontes de calor.',
  });
  const c = useCopy();
  const up = (p: Partial<typeof d>) => setD((x) => ({ ...x, ...p }));
  const text = [
    d.produto.toUpperCase(),
    '',
    d.beneficio,
    '',
    'CARACTERÍSTICAS',
    `- Material: ${d.material}`,
    `- Medidas: ${d.medidas}`,
    `- Cores disponíveis: ${d.cores}`,
    '- Produzido em impressora 3D com acabamento caprichado',
    '',
    'O QUE VEM NA EMBALAGEM',
    `- ${d.inclui}`,
    '',
    'PRODUÇÃO E ENVIO',
    `Cada peça é feita sob encomenda. O prazo de produção é de até ${d.prazo} dia(s) útil(eis) e depois enviamos pela própria plataforma.`,
    ...(d.personalizado ? ['', 'PERSONALIZAÇÃO', 'Depois da compra, envie pelo chat o nome ou texto desejado. Confirmamos tudo com você antes de produzir.'] : []),
    '',
    'CUIDADOS',
    d.cuidados,
    '',
    'Ficou com alguma dúvida? Mande uma pergunta que respondemos rapidinho!',
  ].join('\n');
  const area = (k: 'beneficio' | 'cuidados', l: string) => (
    <Label text={l} className="col-span-2">
      <textarea className={cx(inputCls, 'h-20 py-2.5 resize-none')} value={d[k]} onChange={(e) => up({ [k]: e.target.value })} />
    </Label>
  );
  const inp = (k: 'produto' | 'material' | 'medidas' | 'cores' | 'prazo' | 'inclui', l: string, full = true) => (
    <Label text={l} className={full ? 'col-span-2' : ''}>
      <input className={inputCls} value={d[k]} onChange={(e) => up({ [k]: e.target.value })} />
    </Label>
  );
  return (
    <div className="grid lg:grid-cols-[400px_1fr] gap-5 items-start">
      <Panel className="p-5 grid grid-cols-2 gap-3">
        {inp('produto', 'Nome do produto')}
        {area('beneficio', 'Para que serve / benefício')}
        {inp('material', 'Material')}
        {inp('medidas', 'Medidas')}
        {inp('cores', 'Cores')}
        {inp('inclui', 'O que vem', false)}
        {inp('prazo', 'Prazo (dias)', false)}
        {area('cuidados', 'Cuidados')}
        <label className="col-span-2 flex items-center gap-2 text-[13px] font-semibold text-slate-700">
          <input type="checkbox" className="w-4 h-4 accent-slate-900" checked={d.personalizado} onChange={(e) => up({ personalizado: e.target.checked })} /> Produto personalizado
        </label>
      </Panel>
      <Panel className="p-5">
        <div className="flex items-center justify-between gap-3 mb-3">
          <div className="text-[13px] font-bold text-slate-900">Descrição pronta</div>
          <CopyBtn id="desc" text={text} c={c} dark label="Copiar descrição" />
        </div>
        <pre className="whitespace-pre-wrap font-[inherit] text-[13.5px] leading-relaxed text-slate-700 bg-slate-50 rounded-2xl p-4 max-h-[560px] overflow-y-auto">{text}</pre>
        <p className="text-[11.5px] text-slate-400 mt-3">Sem telefone, e-mail, redes sociais ou links: as plataformas não permitem.</p>
      </Panel>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Respostas prontas                                                   */
/* ------------------------------------------------------------------ */

export const Answers: React.FC = () => {
  const [v, setV] = useState({ prazo: '3', material: 'PLA', medidas: '12 x 10 cm', data: 'amanhã' });
  const [cat, setCat] = useState(ANSWERS[0].cat);
  const c = useCopy();
  const cats = [...new Set(ANSWERS.map((a) => a.cat))];
  const fill = (t: string) => t.replace(/\{(\w+)\}/g, (_, k: keyof typeof v) => v[k] || `{${k}}`);
  return (
    <div className="space-y-4">
      <Panel className="p-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
        {(
          [
            ['prazo', 'Prazo (dias)'],
            ['material', 'Material'],
            ['medidas', 'Medidas'],
            ['data', 'Data de envio'],
          ] as const
        ).map(([k, l]) => (
          <Label key={k} text={l}>
            <input className={inputCls} value={v[k]} onChange={(e) => setV((x) => ({ ...x, [k]: e.target.value }))} />
          </Label>
        ))}
      </Panel>
      <div className="flex gap-2 overflow-x-auto">
        {cats.map((x) => (
          <button
            key={x}
            type="button"
            onClick={() => setCat(x)}
            className={cx('h-9 px-4 rounded-full text-[12.5px] font-bold whitespace-nowrap border', cat === x ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-600 border-slate-200')}
          >
            {x}
          </button>
        ))}
      </div>
      <div className="grid md:grid-cols-2 gap-4">
        {ANSWERS.filter((a) => a.cat === cat).map((a, i) => (
          <Panel key={a.title} className="p-5 flex flex-col">
            <div className="flex items-center justify-between gap-3">
              <div className="text-[14px] font-extrabold text-slate-900">{a.title}</div>
              <CopyBtn id={`a${i}${cat}`} text={fill(a.text)} c={c} />
            </div>
            <p className="text-[13.5px] text-slate-600 leading-relaxed mt-3">{fill(a.text)}</p>
          </Panel>
        ))}
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Ideias de produtos                                                  */
/* ------------------------------------------------------------------ */

export const Ideas: React.FC = () => {
  const [q, setQ] = useState('');
  const term = q.trim().toLowerCase();
  return (
    <div className="space-y-4">
      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input className={cx(inputCls, 'pl-10')} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar ideia..." aria-label="Buscar ideia" />
      </div>
      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
        {IDEAS.map((g) => {
          const items = g.items.filter(([t, n]) => !term || `${t} ${n}`.toLowerCase().includes(term));
          if (!items.length) return null;
          return (
            <Panel key={g.cat} className="p-5">
              <div className="flex items-center gap-2 mb-3">
                <Lightbulb className="w-4 h-4 text-amber-500" />
                <span className="text-[14px] font-extrabold text-slate-900">{g.cat}</span>
              </div>
              <ul className="space-y-2">
                {items.map(([t, n]) => (
                  <li key={t} className="flex gap-2.5 text-[13px]">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400 mt-2 shrink-0" />
                    <span>
                      <b className="text-slate-800 font-semibold">{t}</b>
                      <span className="text-slate-400"> — {n}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </Panel>
          );
        })}
      </div>
      <p className="text-[11.5px] text-slate-400">Lembre-se: só venda modelos próprios ou com licença comercial, e sem personagens ou marcas de terceiros.</p>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Checklist                                                           */
/* ------------------------------------------------------------------ */

export const Checklist: React.FC<{ checks: string[]; toggle: (id: string) => void; reset: () => void }> = ({ checks, toggle, reset }) => {
  const total = CHECKLIST.reduce((a, g) => a + g.items.length, 0);
  const done = checks.length;
  return (
    <div className="space-y-4">
      <Panel className="p-5 flex items-center gap-5">
        <div className="relative w-16 h-16 shrink-0">
          <svg viewBox="0 0 36 36" className="w-16 h-16 -rotate-90">
            <circle cx="18" cy="18" r="15.5" fill="none" stroke="#eef2f7" strokeWidth="4" />
            <circle cx="18" cy="18" r="15.5" fill="none" stroke="#10b981" strokeWidth="4" strokeLinecap="round" strokeDasharray={`${(done / total) * 97.4} 97.4`} />
          </svg>
          <span className="absolute inset-0 flex items-center justify-center text-[13px] font-extrabold">{Math.round((done / total) * 100)}%</span>
        </div>
        <div className="flex-1">
          <div className="text-[15px] font-extrabold text-slate-900">
            {done} de {total} itens concluídos
          </div>
          <div className="text-[12.5px] text-slate-500">Seu progresso fica salvo neste aparelho.</div>
        </div>
        {done > 0 && (
          <button type="button" onClick={reset} className="text-[12px] font-bold text-slate-400 hover:text-slate-700 flex items-center gap-1">
            <RotateCcw className="w-3.5 h-3.5" /> Zerar
          </button>
        )}
      </Panel>
      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
        {CHECKLIST.map((g) => (
          <Panel key={g.group} className="p-5">
            <div className="text-[14px] font-extrabold text-slate-900 mb-3">{g.group}</div>
            <div className="space-y-1">
              {g.items.map((it) => {
                const id = `${g.group}:${it}`;
                const on = checks.includes(id);
                return (
                  <button key={it} type="button" onClick={() => toggle(id)} className="w-full flex items-start gap-3 rounded-xl px-2 py-2 hover:bg-slate-50 text-left">
                    <span className={cx('w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 mt-0.5 transition', on ? 'bg-emerald-500 border-emerald-500 text-white' : 'border-slate-300')}>
                      {on && <Check className="w-3.5 h-3.5" />}
                    </span>
                    <span className={cx('text-[13.5px]', on ? 'text-slate-400 line-through' : 'text-slate-700')}>{it}</span>
                  </button>
                );
              })}
            </div>
          </Panel>
        ))}
      </div>
    </div>
  );
};

