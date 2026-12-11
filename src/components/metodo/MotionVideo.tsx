import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Play, Pause, SkipBack, SkipForward, Maximize, Minimize, Check, X, Lightbulb, AlertTriangle, Wrench, ArrowRight, ShieldCheck, Sparkles, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { Rocket, Store, ShoppingBag, Search, Calculator, Camera, Package, TrendingUp } from 'lucide-react';
import { ALL_LESSONS, MODULES, TOTAL_MINUTES, type Block, type Module } from './content';
import { StoreScene } from './Scenes';

const MOD_ICONS: Record<Module['icon'], typeof Rocket> = { rocket: Rocket, shield: ShieldCheck, store: Store, bag: ShoppingBag, search: Search, calc: Calculator, camera: Camera, box: Package, trend: TrendingUp };

/* ------------------------------------------------------------------ */
/* Cenas                                                               */
/* ------------------------------------------------------------------ */

type Base = { dur: number; delays?: number[] };
export type Scene = Base &
  (
    | { k: 'intro'; tag: string; title: string; sub: string; num?: string; meta?: string; icon?: Module['icon']; art?: 'store' }
    | { k: 'tiles'; head?: string; items: string[] }
    | { k: 'text'; head?: string; text: string }
    | { k: 'list'; head?: string; items: string[] }
    | { k: 'steps'; head?: string; items: Array<[string, string]>; start: number }
    | { k: 'table'; head?: string; cols: string[]; rows: string[][] }
    | { k: 'callout'; tone: 'tip' | 'warn' | 'ok'; title?: string; text: string }
    | { k: 'tool'; title: string; text: string }
    | { k: 'big'; text: string; accent?: string; sub?: string; art?: 'store' }
    | { k: 'stats'; head?: string; items: Array<[string, string]> }
    | { k: 'cards'; head?: string; tone?: 'bad' | 'good'; items: Array<[string, string]> }
    | { k: 'calc' }
    | { k: 'end'; title: string; text: string; next?: string }
  );

const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;
/** Tempo confortável de leitura (s). */
const read = (s: string) => 0.9 + words(s) / 2.6;

function stagger(texts: string[], first = 0.9, gap = 0.5) {
  const delays: number[] = [];
  let t = first;
  texts.forEach((x) => {
    delays.push(t);
    t += read(x) * 0.85 + gap;
  });
  return { delays, dur: t + 1.6 };
}

function chunkText(t: string, max = 230) {
  if (t.length <= max) return [t];
  const sent = t.match(/[^.!?]+[.!?]+["”]?\s*|[^.!?]+$/g) || [t];
  const out: string[] = [];
  let cur = '';
  sent.forEach((s) => {
    if ((cur + s).length > max && cur) {
      out.push(cur.trim());
      cur = s;
    } else cur += s;
  });
  if (cur.trim()) out.push(cur.trim());
  return out;
}

const pages = <T,>(a: T[], n: number) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n));

export function lessonScenes(lessonId: string): { scenes: Scene[]; color: string } {
  const idx = ALL_LESSONS.findIndex((l) => l.id === lessonId);
  const l = ALL_LESSONS[idx];
  const next = ALL_LESSONS[idx + 1];
  const scenes: Scene[] = [
    {
      k: 'intro',
      tag: `Módulo ${l.moduleN} • ${l.moduleTitle}`,
      num: `AULA ${String(idx + 1).padStart(2, '0')}`,
      title: l.title,
      sub: l.summary,
      meta: `Videoaula • ${l.minutes} min`,
      icon: MODULES.find((m) => m.id === l.moduleId)?.icon,
      dur: 3.5 + read(l.title + ' ' + l.summary) * 0.8,
    },
  ];
  let head: string | undefined;
  let task = '';
  const blocks: Block[] = l.blocks;
  blocks.forEach((b, i) => {
    if (b.t === 'h') {
      if (/^tarefa$/i.test(b.x)) {
        const nb = blocks[i + 1];
        if (nb && nb.t === 'p') task = nb.x;
        head = '__skip__';
        return;
      }
      head = b.x;
      return;
    }
    if (head === '__skip__') {
      head = undefined;
      return;
    }
    const h = head;
    head = undefined;
    if (b.t === 'p') {
      chunkText(b.x).forEach((c, j) => scenes.push({ k: 'text', head: j === 0 ? h : undefined, text: c, dur: 1.6 + read(c) }));
    } else if (b.t === 'list') {
      pages(b.items, 4).forEach((pg, j, all) => {
        const s = stagger(pg);
        scenes.push({ k: 'list', head: h ? `${h}${all.length > 1 ? ` (${j + 1}/${all.length})` : ''}` : all.length > 1 ? `(${j + 1}/${all.length})` : undefined, items: pg, ...s });
      });
    } else if (b.t === 'steps') {
      pages(b.items, 4).forEach((pg, j, all) => {
        const s = stagger(pg.map(([a, c]) => `${a} ${c}`));
        scenes.push({ k: 'steps', head: h ? `${h}${all.length > 1 ? ` (${j + 1}/${all.length})` : ''}` : undefined, items: pg, start: j * 4, ...s });
      });
    } else if (b.t === 'table') {
      pages(b.rows, 5).forEach((pg, j, all) => {
        const s = stagger(pg.map((r) => r.join(' ')), 1.2, 0.4);
        scenes.push({ k: 'table', head: h ? `${h}${all.length > 1 ? ` (${j + 1}/${all.length})` : ''}` : undefined, cols: b.head, rows: pg, ...s });
      });
    } else if (b.t === 'tip' || b.t === 'warn') {
      scenes.push({ k: 'callout', tone: b.t, text: b.x, dur: 2.4 + read(b.x) });
    } else if (b.t === 'tool') {
      scenes.push({ k: 'tool', title: b.tool, text: b.x, dur: 2.6 + read(b.x) });
    }
  });
  const endText = task || 'Coloque em prática o que você viu nesta aula e marque a aula como concluída.';
  scenes.push({ k: 'end', title: 'Agora é com você', text: endText, next: next?.title, dur: 3.5 + read(endText) });
  return { scenes, color: l.color };
}

export function welcomeScenes(): Scene[] {
  const combos = ['Siga as aulas na ordem e faça a tarefa de cada uma.', 'Use as ferramentas: elas economizam horas de trabalho.', 'Seja constante: um anúncio bem feito por dia vale mais que dez às pressas.'];
  const path: Array<[string, string]> = [
    ['Base', 'O que pode vender, MEI e nota fiscal'],
    ['Lojas', 'Mercado Livre e Shopee configurados'],
    ['Produto', 'O que as pessoas já procuram'],
    ['Preço', 'Lucro real, com todas as taxas'],
    ['Anúncio', 'Título, fotos e descrição que vendem'],
    ['Operação', 'Produção, embalagem e envio no prazo'],
    ['Escala', 'Anúncios pagos, kits e novos produtos'],
  ];
  return [
    { k: 'intro', tag: 'Área do aluno', num: 'BOAS-VINDAS', title: 'Seja muito bem-vindo ao Método ML & Shopee 3D', sub: 'Em poucos minutos você vai entender como tudo funciona e por onde começar.', art: 'store', dur: 7 },
    { k: 'stats', head: 'O que você tem aqui', items: [[String(MODULES.length), 'módulos'], [String(ALL_LESSONS.length), 'aulas'], ['6', 'ferramentas'], [`${Math.floor(TOTAL_MINUTES / 60)}h${String(TOTAL_MINUTES % 60).padStart(2, '0')}`, 'de conteúdo']], dur: 6 },
    { k: 'steps', head: 'O caminho do método (1/2)', items: path.slice(0, 4), start: 0, ...stagger(path.slice(0, 4).map((x) => x.join(' '))) },
    { k: 'steps', head: 'O caminho do método (2/2)', items: path.slice(4), start: 4, ...stagger(path.slice(4).map((x) => x.join(' '))) },
    { k: 'list', head: 'Três combinados para dar certo', items: combos, ...stagger(combos) },
    { k: 'callout', tone: 'tip', text: 'Salve esta página nos favoritos do celular e do computador. Seu progresso fica salvo no aparelho.', dur: 7 },
    { k: 'end', title: 'Vamos começar?', text: 'Clique em “Começar agora” e assista à primeira aula.', next: ALL_LESSONS[0].title, dur: 6 },
  ];
}

export function vslScenes(price = 'R$ 197'): Scene[] {
  const tools: Array<[string, string]> = [
    ['Calculadora de preço', 'Lucro real no ML e na Shopee'],
    ['Gerador de títulos', 'Aparece na busca'],
    ['Gerador de descrição', 'Pronta em 1 minuto'],
    ['Respostas prontas', 'Atendimento rápido'],
    ['60 ideias de produtos', 'Por onde começar'],
    ['Checklist de lançamento', 'Nada fica para trás'],
  ];
  const mods = MODULES.map((m) => m.title);
  return [
    { k: 'big', text: 'Você tem uma impressora 3D…', sub: '…mas as peças ficam paradas na prateleira?', dur: 5.5 },
    {
      k: 'cards',
      tone: 'bad',
      head: 'Se você passa por isso:',
      items: [
        ['Anúncio que ninguém vê', 'Publica e as visitas não chegam'],
        ['Vende e não sobra nada', 'Taxas, frete e filamento comem o lucro'],
        ['Não sabe o que vender', 'Imprime o que acha bonito, não o que procuram'],
      ],
      ...stagger(['Anúncio que ninguém vê publica', 'Vende e não sobra nada taxas', 'Não sabe o que vender imprime'], 1, 0.6),
    },
    { k: 'big', text: 'Vender não é sorte.', accent: 'É método.', sub: 'Produto certo + preço certo + anúncio certo + operação no prazo', dur: 7 },
    { k: 'intro', tag: 'Apresentando', num: 'CENTRAL 3D', title: 'Método Mercado Livre e Shopee 3D', sub: 'O passo a passo para montar sua loja e vender peças impressas em 3D todos os dias.', art: 'store', dur: 8 },
    { k: 'stats', head: 'Tudo em um só lugar', items: [[String(MODULES.length), 'módulos'], [String(ALL_LESSONS.length), 'aulas'], ['6', 'ferramentas'], ['∞', 'acesso vitalício']], dur: 6 },
    { k: 'tiles', head: 'O que você vai aprender', items: mods, delays: mods.map((_, i) => 0.8 + i * 0.55), dur: 0.8 + mods.length * 0.55 + 4 },
    { k: 'calc', dur: 10 },
    { k: 'cards', tone: 'good', head: '+ 6 ferramentas prontas', items: tools, ...stagger(tools.map((t) => t[0]), 0.8, 0.15) },
    { k: 'big', text: 'Acesso vitalício por', accent: price, sub: 'Pagamento único • acesso imediato • celular e computador', dur: 6.5 },
    { k: 'callout', tone: 'ok', title: 'Garantia de 7 dias', text: 'Se não gostar, pede o reembolso e recebe 100% de volta. Sem perguntas.', dur: 6.5 },
    { k: 'end', title: 'Comece hoje', text: 'Clique no botão abaixo do vídeo e garanta o seu acesso.', dur: 6 },
  ];
}

/* ------------------------------------------------------------------ */
/* Desenho das cenas                                                   */
/* ------------------------------------------------------------------ */

const TOOL_NAMES: Record<string, string> = {
  calculadora: 'Calculadora de preço',
  titulos: 'Gerador de títulos',
  descricao: 'Gerador de descrição',
  respostas: 'Respostas prontas',
  ideias: '60 ideias de produtos',
  checklist: 'Checklist de lançamento',
};

const In: React.FC<React.PropsWithChildren<{ show?: boolean; className?: string; from?: 'up' | 'left' | 'scale' }>> = ({ show = true, className = '', from = 'up', children }) =>
  show ? <div className={`mv-in-${from} ${className}`}>{children}</div> : <div className={`opacity-0 ${className}`} aria-hidden="true">{children}</div>;

const Head: React.FC<{ text?: string; color: string }> = ({ text, color }) =>
  text ? (
    <In className="flex items-center gap-[1cqw] mb-[2.6cqw]">
      <span className="h-[0.35cqw] w-[3cqw] rounded-full" style={{ background: color }} />
      <span className="text-[2.1cqw] font-extrabold tracking-wide text-white/90">{text}</span>
    </In>
  ) : null;

const SceneView: React.FC<{ s: Scene; t: number; color: string }> = ({ s, t, color }) => {
  const on = (i: number) => t >= (s.delays?.[i] ?? 0);
  switch (s.k) {
    case 'intro': {
      const Icon = s.icon ? MOD_ICONS[s.icon] : null;
      return (
        <div className="h-full flex flex-col justify-center px-[8cqw] relative">
          {s.art === 'store' && (
            <In show={t > 0.4} from="scale" className="absolute right-[3cqw] top-1/2 -translate-y-1/2 w-[40cqw]">
              <StoreScene className="w-full" />
            </In>
          )}
          {Icon && (
            <In show={t > 0.4} from="scale" className="absolute right-[8cqw] top-1/2 -translate-y-1/2">
              <div className="relative w-[24cqw] h-[24cqw] rounded-[6cqw] flex items-center justify-center rotate-[-6deg]" style={{ background: `linear-gradient(140deg, ${color}, ${color}66)`, boxShadow: `0 3cqw 8cqw -2cqw ${color}aa` }}>
                <div className="absolute inset-[1.4cqw] rounded-[4.8cqw] border border-white/25" />
                <Icon className="w-[11cqw] h-[11cqw] text-white" strokeWidth={1.5} />
              </div>
            </In>
          )}
          <In className="flex items-center gap-[1.2cqw]">
            <span className="px-[1.4cqw] py-[0.6cqw] rounded-full text-[1.5cqw] font-bold" style={{ background: `${color}33`, color }}>
              {s.tag}
            </span>
            {s.meta && <span className="text-[1.4cqw] text-white/50 font-semibold">{s.meta}</span>}
          </In>
          {s.num && (
            <In show={t > 0.3} className="mt-[2.4cqw] text-[2.4cqw] font-extrabold tracking-[0.3em]" from="left">
              <span style={{ color }}>{s.num}</span>
            </In>
          )}
          <In show={t > 0.6} className={`mt-[1cqw] text-[5.4cqw] leading-[1.05] font-extrabold text-white ${s.art ? 'max-w-[46cqw] !text-[4.6cqw]' : s.icon ? 'max-w-[52cqw]' : 'max-w-[80cqw]'}`}>
            {s.title}
          </In>
          <In show={t > 1.4} className={`mt-[2cqw] text-[2.3cqw] leading-snug text-white/70 ${s.art ? 'max-w-[44cqw]' : s.icon ? 'max-w-[48cqw]' : 'max-w-[70cqw]'}`}>
            {s.sub}
          </In>
        </div>
      );
    }
    case 'tiles':
      return (
        <div className="h-full flex flex-col justify-center px-[7cqw]">
          <Head text={s.head} color={color} />
          <div className="grid grid-cols-3 gap-[1.6cqw]">
            {s.items.map((x, i) => (
              <In key={x} show={on(i)} from="scale" className="rounded-[1.6cqw] bg-white/[0.07] border border-white/10 px-[1.8cqw] py-[1.8cqw] flex items-center gap-[1.4cqw]">
                <span className="text-[3.2cqw] font-extrabold leading-none" style={{ color }}>
                  {String(i).padStart(2, '0')}
                </span>
                <span className="text-[1.95cqw] font-bold text-white leading-tight">{x}</span>
              </In>
            ))}
          </div>
        </div>
      );
    case 'text':
      return (
        <div className="h-full flex flex-col justify-center px-[9cqw] relative">
          <span className="absolute left-[5cqw] top-[14cqw] text-[22cqw] leading-none font-extrabold opacity-[0.08] pointer-events-none" style={{ color }}>
            “
          </span>
          <Head text={s.head} color={color} />
          <In show={t > 0.2} className="flex gap-[2.4cqw]">
            <span className="w-[0.5cqw] rounded-full shrink-0" style={{ background: `linear-gradient(${color}, transparent)` }} />
            <span className={`${s.text.length > 160 ? 'text-[3.1cqw]' : 'text-[3.7cqw]'} leading-[1.35] font-semibold text-white max-w-[76cqw]`}>{s.text}</span>
          </In>
        </div>
      );
    case 'list':
      return (
        <div className="h-full flex flex-col justify-center px-[8cqw]">
          <Head text={s.head} color={color} />
          <div className="space-y-[1.6cqw]">
            {s.items.map((x, i) => (
              <In key={x} show={on(i)} from="left" className="flex items-start gap-[1.6cqw]">
                <span className="w-[3.4cqw] h-[3.4cqw] rounded-full flex items-center justify-center shrink-0" style={{ background: color }}>
                  <Check className="w-[2cqw] h-[2cqw] text-white" strokeWidth={3} />
                </span>
                <span className={`${x.length > 110 ? 'text-[2.15cqw]' : 'text-[2.6cqw]'} leading-snug text-white font-semibold pt-[0.2cqw]`}>{x}</span>
              </In>
            ))}
          </div>
        </div>
      );
    case 'steps':
      return (
        <div className="h-full flex flex-col justify-center px-[8cqw]">
          <Head text={s.head} color={color} />
          <div className="grid grid-cols-2 gap-[1.8cqw]">
            {s.items.map(([a, b], i) => (
              <In key={a} show={on(i)} from="scale" className="rounded-[1.6cqw] bg-white/[0.07] border border-white/10 p-[2cqw] flex gap-[1.6cqw]">
                <span className="w-[4.4cqw] h-[4.4cqw] rounded-[1.1cqw] flex items-center justify-center text-[2.2cqw] font-extrabold text-[#0b1222] shrink-0" style={{ background: color }}>
                  {s.start + i + 1}
                </span>
                <span>
                  <span className="block text-[2.3cqw] font-extrabold text-white leading-tight">{a}</span>
                  <span className={`block ${b.length > 90 ? 'text-[1.55cqw]' : 'text-[1.8cqw]'} text-white/70 leading-snug mt-[0.5cqw]`}>{b}</span>
                </span>
              </In>
            ))}
          </div>
        </div>
      );
    case 'table':
      return (
        <div className="h-full flex flex-col justify-center px-[7cqw]">
          <Head text={s.head} color={color} />
          <div className="rounded-[1.6cqw] overflow-hidden border border-white/10">
            <In className="grid text-[1.75cqw] font-extrabold text-[#0b1222]" from="up">
              <div className="grid" style={{ gridTemplateColumns: `repeat(${s.cols.length}, minmax(0,1fr))`, background: color }}>
                {s.cols.map((c, i) => (
                  <div key={i} className="px-[1.6cqw] py-[1.1cqw]">
                    {c}
                  </div>
                ))}
              </div>
            </In>
            {s.rows.map((r, i) => (
              <In key={i} show={on(i)} from="left">
                <div className={`grid ${i % 2 ? 'bg-white/[0.04]' : 'bg-white/[0.08]'}`} style={{ gridTemplateColumns: `repeat(${s.cols.length}, minmax(0,1fr))` }}>
                  {r.map((c, j) => (
                    <div key={j} className={`px-[1.6cqw] py-[1.1cqw] text-[1.7cqw] leading-snug ${j === 0 ? 'font-bold text-white' : 'text-white/75'}`}>
                      {c}
                    </div>
                  ))}
                </div>
              </In>
            ))}
          </div>
        </div>
      );
    case 'callout': {
      const tone = s.tone === 'tip' ? { c: '#fbbf24', I: Lightbulb, t: s.title || 'Dica de ouro' } : s.tone === 'warn' ? { c: '#fb7185', I: AlertTriangle, t: s.title || 'Atenção' } : { c: '#34d399', I: ShieldCheck, t: s.title || '' };
      return (
        <div className="h-full flex items-center justify-center px-[9cqw]">
          <In from="scale" className="w-full">
            <div className="w-full rounded-[2.4cqw] p-[3.6cqw] flex gap-[3cqw] items-start" style={{ background: `${tone.c}1f`, borderColor: tone.c, borderWidth: '0.25cqw' }}>
              <span className="w-[8cqw] h-[8cqw] rounded-[2cqw] flex items-center justify-center shrink-0" style={{ background: tone.c }}>
                <tone.I className="w-[4.4cqw] h-[4.4cqw] text-[#0b1222]" strokeWidth={2.4} />
              </span>
              <div>
                <div className="text-[2.2cqw] font-extrabold uppercase tracking-wider" style={{ color: tone.c }}>
                  {tone.t}
                </div>
                <div className={`${s.text.length > 170 ? 'text-[2.5cqw]' : 'text-[3cqw]'} leading-snug text-white font-semibold mt-[0.8cqw]`}>{s.text}</div>
              </div>
            </div>
          </In>
        </div>
      );
    }
    case 'tool':
      return (
        <div className="h-full flex flex-col items-center justify-center text-center px-[10cqw]">
          <In from="scale" className="w-[11cqw] h-[11cqw] rounded-[3cqw] flex items-center justify-center" >
            <div className="w-[11cqw] h-[11cqw] rounded-[3cqw] flex items-center justify-center" style={{ background: color, boxShadow: `0 2cqw 5cqw -1.5cqw ${color}` }}>
              <Wrench className="w-[5.4cqw] h-[5.4cqw] text-white" />
            </div>
          </In>
          <In show={t > 0.5} className="mt-[3cqw] text-[1.7cqw] font-extrabold uppercase tracking-[0.25em] text-white/50">
            Ferramenta
          </In>
          <In show={t > 0.7} className="mt-[0.8cqw] text-[4.4cqw] font-extrabold text-white leading-tight">
            {TOOL_NAMES[s.title] || s.title}
          </In>
          <In show={t > 1.2} className="mt-[1.4cqw] text-[2.4cqw] text-white/70 max-w-[60cqw]">
            {s.text}
          </In>
          <In show={t > 1.8} className="mt-[2cqw] text-[1.6cqw] text-white/45">
            Abra no menu: Ferramentas
          </In>
        </div>
      );
    case 'big':
      return (
        <div className="h-full flex flex-col items-center justify-center text-center px-[8cqw]">
          {s.art === 'store' && (
            <In from="scale" className="w-[30cqw] mb-[1cqw]">
              <StoreScene className="w-full" />
            </In>
          )}
          <In from="scale" className="text-[6.2cqw] leading-[1.05] font-extrabold text-white">
            {s.text}
          </In>
          {s.accent && (
            <In show={t > 0.9} from="scale" className="text-[8.4cqw] leading-none font-extrabold mt-[1cqw]">
              <span className="bg-gradient-to-r from-amber-200 via-amber-300 to-orange-400 bg-clip-text text-transparent">{s.accent}</span>
            </In>
          )}
          {s.sub && (
            <In show={t > 1.8} className="text-[2.5cqw] text-white/70 mt-[2.4cqw] max-w-[72cqw]">
              {s.sub}
            </In>
          )}
        </div>
      );
    case 'stats':
      return (
        <div className="h-full flex flex-col justify-center px-[8cqw]">
          <Head text={s.head} color={color} />
          <div className="grid grid-cols-4 gap-[2cqw]">
            {s.items.map(([n, l], i) => (
              <In key={l} show={t > 0.4 + i * 0.45} from="scale" className="rounded-[2cqw] bg-white/[0.07] border border-white/10 py-[3.4cqw] text-center">
                <div className="text-[6.4cqw] font-extrabold leading-none" style={{ color }}>
                  {n}
                </div>
                <div className="text-[1.9cqw] text-white/70 font-semibold mt-[1cqw]">{l}</div>
              </In>
            ))}
          </div>
        </div>
      );
    case 'cards':
      return (
        <div className="h-full flex flex-col justify-center px-[7cqw]">
          <Head text={s.head} color={color} />
          <div className={`grid ${s.items.length > 3 ? 'grid-cols-3' : 'grid-cols-3'} gap-[1.8cqw]`}>
            {s.items.map(([a, b], i) => (
              <In key={a} show={on(i)} from="scale" className={`rounded-[1.8cqw] p-[2.2cqw] border ${s.tone === 'bad' ? 'bg-rose-500/10 border-rose-400/30' : 'bg-white/[0.07] border-white/10'}`}>
                <span className={`w-[4.4cqw] h-[4.4cqw] rounded-full flex items-center justify-center ${s.tone === 'bad' ? 'bg-rose-500/25 text-rose-300' : 'text-[#0b1222]'}`} style={s.tone === 'bad' ? undefined : { background: color }}>
                  {s.tone === 'bad' ? <X className="w-[2.4cqw] h-[2.4cqw]" strokeWidth={3} /> : <Sparkles className="w-[2.3cqw] h-[2.3cqw]" />}
                </span>
                <div className="text-[2.2cqw] font-extrabold text-white mt-[1.4cqw] leading-tight">{a}</div>
                <div className="text-[1.6cqw] text-white/65 mt-[0.6cqw] leading-snug">{b}</div>
              </In>
            ))}
          </div>
        </div>
      );
    case 'calc': {
      const rows: Array<[string, string, string, string]> = [
        ['Mercado Livre Clássico', 'R$ 11,04', 'R$ 17,86', '#eab308'],
        ['Mercado Livre Premium', 'R$ 13,03', 'R$ 15,87', '#ca8a04'],
        ['Shopee', 'R$ 12,48', 'R$ 16,42', '#f97316'],
      ];
      return (
        <div className="h-full flex flex-col justify-center px-[8cqw]">
          <Head text="Exemplo da calculadora: peça vendida por R$ 39,90" color={color} />
          <In show={t > 0.6} className="text-[1.9cqw] text-white/65 mb-[2cqw]">
            Custo da peça R$ 8,50 + embalagem R$ 2,50
          </In>
          <div className="grid grid-cols-3 gap-[2cqw]">
            {rows.map(([n, fee, profit, c], i) => (
              <In key={n} show={t > 1.4 + i * 1.3} from="scale" className="rounded-[1.8cqw] bg-white overflow-hidden">
                <div className="h-[0.7cqw]" style={{ background: c }} />
                <div className="p-[2cqw]">
                  <div className="text-[1.9cqw] font-extrabold text-slate-900 leading-tight">{n}</div>
                  <div className="text-[1.6cqw] text-slate-500 mt-[1cqw] flex justify-between">
                    <span>Taxas</span>
                    <span className="text-rose-600 font-bold">-{fee}</span>
                  </div>
                  <div className="rounded-[1.2cqw] bg-emerald-50 p-[1.4cqw] mt-[1.2cqw]">
                    <div className="text-[1.3cqw] text-slate-500 font-semibold">Lucro por venda</div>
                    <div className="text-[3.4cqw] font-extrabold text-emerald-600 leading-tight">{profit}</div>
                  </div>
                </div>
              </In>
            ))}
          </div>
          <In show={t > 6} className="text-[1.6cqw] text-white/50 mt-[2cqw]">
            Taxas de referência de dezembro de 2026. Você ajusta tudo na calculadora.
          </In>
        </div>
      );
    }
    case 'end':
      return (
        <div className="h-full flex flex-col items-center justify-center text-center px-[10cqw]">
          <In from="scale" className="w-[9cqw] h-[9cqw] rounded-full flex items-center justify-center" >
            <div className="w-[9cqw] h-[9cqw] rounded-full flex items-center justify-center" style={{ background: color }}>
              <Check className="w-[5cqw] h-[5cqw] text-[#0b1222]" strokeWidth={3} />
            </div>
          </In>
          <In show={t > 0.5} className="mt-[2.6cqw] text-[5cqw] font-extrabold text-white leading-tight">
            {s.title}
          </In>
          <In show={t > 1.1} className="mt-[1.6cqw] text-[2.5cqw] text-white/75 leading-snug max-w-[70cqw]">
            {s.text}
          </In>
          {s.next && (
            <In show={t > 2.2} className="mt-[3cqw] inline-flex items-center gap-[1cqw] rounded-full bg-white/10 px-[2.4cqw] py-[1.2cqw] text-[1.8cqw] text-white/80 font-semibold">
              Próxima aula: <b className="text-white">{s.next}</b> <ArrowRight className="w-[2cqw] h-[2cqw]" />
            </In>
          )}
        </div>
      );
  }
};

/* ------------------------------------------------------------------ */
/* Player                                                              */
/* ------------------------------------------------------------------ */

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export const MotionVideo: React.FC<{
  scenes: Scene[];
  color?: string;
  title?: string;
  bare?: boolean;
  autoPlay?: boolean;
  poster?: React.ReactNode;
  onEnd?: () => void;
}> = ({ scenes, color = '#fbbf24', title, bare, autoPlay, poster, onEnd }) => {
  const starts = useMemo(() => {
    const a: number[] = [];
    let acc = 0;
    scenes.forEach((s) => {
      a.push(acc);
      acc += s.dur;
    });
    return { a, total: acc };
  }, [scenes]);
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(!!autoPlay);
  const [started, setStarted] = useState(!!autoPlay);
  const [rate, setRate] = useState(1);
  const [full, setFull] = useState(false);
  const [hover, setHover] = useState(true);
  const wrap = useRef<HTMLDivElement>(null);
  const last = useRef<number | null>(null);
  const ended = useRef(false);
  const hideTimer = useRef<number | undefined>(undefined);
  const audio = useRef<HTMLAudioElement>(null);
  const [muted, setMuted] = useState(() => {
    try {
      return localStorage.getItem('mv-muted') === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const a = audio.current;
    if (!a) return;
    a.volume = MUSIC_VOLUME;
    if (playing && !muted) a.play().catch(() => {});
    else a.pause();
  }, [playing, muted]);

  useEffect(() => {
    if (t === 0 && audio.current) audio.current.currentTime = 0;
  }, [t]);

  const toggleMute = () =>
    setMuted((m) => {
      try {
        localStorage.setItem('mv-muted', m ? '0' : '1');
      } catch {
        /* ignore */
      }
      return !m;
    });

  useEffect(() => {
    if (!playing) {
      last.current = null;
      return;
    }
    let raf = 0;
    const tick = (now: number) => {
      if (last.current !== null) {
        const dt = Math.min(0.25, (now - last.current) / 1000) * rate;
        setT((x) => {
          const n = x + dt;
          if (n >= starts.total) {
            setPlaying(false);
            if (!ended.current) {
              ended.current = true;
              setTimeout(() => onEnd?.(), 0);
            }
            return starts.total;
          }
          return n;
        });
      }
      last.current = now;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, rate, starts.total, onEnd]);

  useEffect(() => {
    const on = () => setFull(document.fullscreenElement === wrap.current);
    document.addEventListener('fullscreenchange', on);
    return () => document.removeEventListener('fullscreenchange', on);
  }, []);

  let idx = starts.a.findIndex((st, i) => t >= st && t < st + scenes[i].dur);
  if (idx < 0) idx = scenes.length - 1;
  const local = t - starts.a[idx];
  const s = scenes[idx];

  const toggle = useCallback(() => {
    setStarted(true);
    if (t >= starts.total - 0.01) {
      ended.current = false;
      setT(0);
      setPlaying(true);
      return;
    }
    setPlaying((p) => !p);
  }, [t, starts.total]);

  const seekScene = (i: number) => {
    const j = Math.max(0, Math.min(scenes.length - 1, i));
    ended.current = false;
    setT(starts.a[j] + 0.001);
    setStarted(true);
  };

  const wake = () => {
    setHover(true);
    window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => setHover(false), 2600);
  };

  useEffect(() => {
    if (bare) return;
    const el = wrap.current;
    if (!el) return;
    const onKey = (e: KeyboardEvent) => {
      if (!el.contains(document.activeElement) && document.activeElement !== document.body) return;
      if (e.key === ' ' || e.key === 'k') {
        if (document.activeElement === document.body || el.contains(document.activeElement)) {
          e.preventDefault();
          toggle();
        }
      }
    };
    el.addEventListener('keydown', onKey);
    return () => el.removeEventListener('keydown', onKey);
  }, [bare, toggle]);

  const blobPos = idx % 3 === 0 ? ['-10%', '-30%', '70%', '60%'] : idx % 3 === 1 ? ['60%', '-40%', '-15%', '55%'] : ['30%', '55%', '75%', '-35%'];

  return (
    <div
      ref={wrap}
      tabIndex={bare ? -1 : 0}
      className={`mv-root relative w-full aspect-video overflow-hidden bg-[#0b1222] select-none outline-none ${bare ? '' : 'rounded-[22px] shadow-[0_30px_70px_-30px_rgba(15,23,42,0.7)]'} ${full ? '!rounded-none' : ''}`}
      style={{ containerType: 'size' }}
      onMouseMove={wake}
      onMouseLeave={() => setHover(false)}
      aria-label={title ? `Vídeo: ${title}` : 'Vídeo'}
    >
      <style>{`
.mv-root{font-family:MTSans,SPSans,Poppins,system-ui,sans-serif}
@keyframes mvUp{from{opacity:0;transform:translateY(2.4cqw)}to{opacity:1;transform:none}}
@keyframes mvLeft{from{opacity:0;transform:translateX(-2.4cqw)}to{opacity:1;transform:none}}
@keyframes mvScale{from{opacity:0;transform:scale(.86)}to{opacity:1;transform:none}}
@keyframes mvDrift{from{transform:translate(0,0) scale(1)}to{transform:translate(3cqw,2cqw) scale(1.08)}}
.mv-in-up{animation:mvUp .7s cubic-bezier(.2,.8,.2,1) both}.mv-in-left{animation:mvLeft .6s cubic-bezier(.2,.8,.2,1) both}.mv-in-scale{animation:mvScale .7s cubic-bezier(.2,.8,.2,1) both}
.mv-blob{position:absolute;width:60cqw;height:60cqw;border-radius:50%;filter:blur(8cqw);opacity:.35;transition:left 1.2s ease,top 1.2s ease;animation:mvDrift 9s ease-in-out infinite alternate}
.mv-paused .mv-blob{animation-play-state:paused}
`}</style>
      {!bare && <audio ref={audio} src={MUSIC_SRC} loop preload="none" />}
      <div className={playing ? '' : 'mv-paused'}>
        <div className="mv-blob" style={{ left: blobPos[0], top: blobPos[1], background: color }} />
        <div className="mv-blob" style={{ left: blobPos[2], top: blobPos[3], background: '#fb923c', opacity: 0.18 }} />
      </div>
      <div className="absolute inset-0 opacity-[0.07]" style={{ backgroundImage: 'radial-gradient(rgba(255,255,255,0.9) 1px, transparent 1.2px)', backgroundSize: '2.4cqw 2.4cqw' }} />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(0,0,0,0.35))]" />

      {/* cena */}
      <div key={idx} className="absolute inset-0">
        {(started || bare) && <SceneView s={s} t={local} color={color} />}
      </div>

      {/* marca */}
      <div className="absolute left-[3cqw] top-[2.6cqw] flex items-center gap-[0.8cqw] text-[1.3cqw] font-bold text-white/45">
        <span className="w-[1.2cqw] h-[1.2cqw] rounded-[0.3cqw]" style={{ background: color }} /> Método ML & Shopee 3D
      </div>
      {bare && (
        <div className="absolute inset-x-0 bottom-0 h-[0.5cqw] bg-white/10">
          <div className="h-full" style={{ width: `${(t / starts.total) * 100}%`, background: color }} />
        </div>
      )}

      {!bare && !started && (
        <button type="button" onClick={toggle} className="absolute inset-0 flex flex-col items-center justify-center bg-[#0b1222]/70 group" aria-label="Assistir">
          {poster}
          <span className="relative w-[12cqw] h-[12cqw] max-w-24 max-h-24 min-w-14 min-h-14 rounded-full flex items-center justify-center shadow-2xl group-hover:scale-105 transition" style={{ background: color }}>
            <Play className="w-1/2 h-1/2 text-[#0b1222] ml-[0.6cqw]" fill="currentColor" />
          </span>
          <span className="relative mt-[2cqw] text-white font-extrabold text-[clamp(13px,2.4cqw,22px)]">{title || 'Assistir'}</span>
          <span className="relative mt-[0.6cqw] text-white/60 text-[clamp(11px,1.6cqw,15px)] font-semibold">
            Videoaula animada • {fmt(starts.total)} • com trilha suave
          </span>
        </button>
      )}

      {/* controles */}
      {!bare && started && (
        <>
          <button type="button" onClick={toggle} className="absolute inset-0 w-full h-full cursor-default" aria-label={playing ? 'Pausar' : 'Continuar'} />
          {!playing && t < starts.total && (
            <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-16 h-16 rounded-full bg-black/55 flex items-center justify-center pointer-events-none">
              <Play className="w-7 h-7 text-white ml-1" fill="currentColor" />
            </span>
          )}
          {t >= starts.total && (
            <button type="button" onClick={toggle} className="absolute right-4 top-4 h-10 px-4 rounded-full bg-white/15 hover:bg-white/25 text-white text-[13px] font-bold flex items-center gap-1.5">
              <RotateCcw className="w-4 h-4" /> Assistir de novo
            </button>
          )}
          <div className={`absolute inset-x-0 bottom-0 pt-10 pb-2 px-3 bg-gradient-to-t from-black/80 to-transparent transition-opacity ${hover || !playing ? 'opacity-100' : 'opacity-0'}`}>
            <div
              className="relative h-2.5 flex gap-[2px] cursor-pointer group"
              onClick={(e) => {
                const r = e.currentTarget.getBoundingClientRect();
                ended.current = false;
                setT(Math.max(0, Math.min(starts.total - 0.01, ((e.clientX - r.left) / r.width) * starts.total)));
              }}
              role="slider"
              aria-label="Progresso do vídeo"
              aria-valuemin={0}
              aria-valuemax={Math.round(starts.total)}
              aria-valuenow={Math.round(t)}
            >
              {scenes.map((sc, i) => {
                const st = starts.a[i];
                const p = Math.max(0, Math.min(1, (t - st) / sc.dur));
                return (
                  <div key={i} className="h-1 group-hover:h-1.5 mt-auto rounded-full bg-white/25 overflow-hidden transition-all" style={{ flex: sc.dur }}>
                    <div className="h-full" style={{ width: `${p * 100}%`, background: color }} />
                  </div>
                );
              })}
            </div>
            <div className="flex items-center gap-1 mt-1 text-white">
              <button type="button" onClick={toggle} className="w-9 h-9 rounded-full hover:bg-white/15 flex items-center justify-center" aria-label={playing ? 'Pausar' : 'Reproduzir'}>
                {playing ? <Pause className="w-5 h-5" fill="currentColor" /> : <Play className="w-5 h-5" fill="currentColor" />}
              </button>
              <button type="button" onClick={() => seekScene(local > 1.5 ? idx : idx - 1)} className="w-9 h-9 rounded-full hover:bg-white/15 flex items-center justify-center" aria-label="Voltar cena">
                <SkipBack className="w-4 h-4" fill="currentColor" />
              </button>
              <button type="button" onClick={() => seekScene(idx + 1)} className="w-9 h-9 rounded-full hover:bg-white/15 flex items-center justify-center" aria-label="Próxima cena">
                <SkipForward className="w-4 h-4" fill="currentColor" />
              </button>
              <span className="text-[12px] font-semibold tabular-nums ml-1">
                {fmt(t)} / {fmt(starts.total)}
              </span>
              <span className="flex-1" />
              <button type="button" onClick={toggleMute} className="w-9 h-9 rounded-full hover:bg-white/15 flex items-center justify-center" aria-label={muted ? 'Ativar música' : 'Silenciar música'}>
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <button type="button" onClick={() => setRate((r) => (r === 1 ? 1.25 : r === 1.25 ? 1.5 : r === 1.5 ? 0.75 : 1))} className="h-8 px-2.5 rounded-full hover:bg-white/15 text-[12px] font-bold" aria-label="Velocidade">
                {String(rate).replace('.', ',')}x
              </button>
              <button
                type="button"
                onClick={() => (document.fullscreenElement ? document.exitFullscreen() : wrap.current?.requestFullscreen?.())}
                className="w-9 h-9 rounded-full hover:bg-white/15 flex items-center justify-center"
                aria-label="Tela cheia"
              >
                {full ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export const MUSIC_SRC = '/audio/trilha-metodo.mp3';
const MUSIC_VOLUME = 0.18;

export const totalDuration = (scenes: Scene[]) => scenes.reduce((a, s) => a + s.dur, 0);
