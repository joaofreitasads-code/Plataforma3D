import React, { useEffect, useMemo, useState } from 'react';
import {
  Rocket, ShieldCheck, Store, ShoppingBag, Search, Calculator, Camera, Package, TrendingUp, Check, ChevronDown, ChevronLeft, ChevronRight, Menu, X, PlayCircle, BookOpen, Clock,
  Lightbulb, AlertTriangle, Wrench, Type, FileText, MessageSquare, ListChecks, Home, Trophy, ArrowRight,
} from 'lucide-react';
import { ALL_LESSONS, MODULES, TOTAL_MINUTES, WELCOME_VIDEO, type Block, type Module, type ToolId } from './content';
import { Answers, Checklist, DescriptionGenerator, Ideas, PriceCalculator, TitleGenerator, cx } from './Tools';
import { StoreScene } from './Scenes';
import { VideoEmbed } from './Video';
import { MotionVideo, lessonScenes, welcomeScenes } from './MotionVideo';

const KEY = 'metodo-3d-v1';
type Saved = { done: string[]; checks: string[]; last: string };

function load(): Saved {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || '{}');
    return { done: Array.isArray(s.done) ? s.done : [], checks: Array.isArray(s.checks) ? s.checks : [], last: typeof s.last === 'string' ? s.last : '' };
  } catch {
    return { done: [], checks: [], last: '' };
  }
}

const ICONS: Record<Module['icon'], typeof Rocket> = { rocket: Rocket, shield: ShieldCheck, store: Store, bag: ShoppingBag, search: Search, calc: Calculator, camera: Camera, box: Package, trend: TrendingUp };

export const TOOLS: Array<{ id: ToolId; title: string; text: string; icon: typeof Rocket; color: string }> = [
  { id: 'calculadora', title: 'Calculadora de preço', text: 'Lucro real no Mercado Livre e na Shopee', icon: Calculator, color: '#06b6d4' },
  { id: 'titulos', title: 'Gerador de títulos', text: 'Títulos que aparecem na busca', icon: Type, color: '#ec4899' },
  { id: 'descricao', title: 'Gerador de descrição', text: 'Descrição completa em 1 minuto', icon: FileText, color: '#8b5cf6' },
  { id: 'respostas', title: 'Respostas prontas', text: 'Atenda rápido e bem', icon: MessageSquare, color: '#10b981' },
  { id: 'ideias', title: '60 ideias de produtos', text: 'Por onde começar a pesquisa', icon: Lightbulb, color: '#f59e0b' },
  { id: 'checklist', title: 'Checklist de lançamento', text: 'Tudo o que precisa estar pronto', icon: ListChecks, color: '#ef4444' },
];

type Route = { kind: 'inicio' } | { kind: 'aula'; id: string } | { kind: 'ferramenta'; id: ToolId } | { kind: 'render'; id: string };

const parse = (): Route => {
  const h = decodeURIComponent(window.location.hash.replace(/^#\/?/, ''));
  const [k, id] = h.split('/');
  if (k === 'aula' && ALL_LESSONS.some((l) => l.id === id)) return { kind: 'aula', id };
  if (k === 'render' && (id === 'boas-vindas-video' || ALL_LESSONS.some((l) => l.id === id))) return { kind: 'render', id };
  if (k === 'ferramenta' && TOOLS.some((t) => t.id === id)) return { kind: 'ferramenta', id: id as ToolId };
  return { kind: 'inicio' };
};

/* ------------------------------------------------------------------ */

const BlockView: React.FC<{ b: Block; go: (r: string) => void }> = ({ b, go }) => {
  switch (b.t) {
    case 'p':
      return <p className="text-[15.5px] leading-[1.75] text-slate-700">{b.x}</p>;
    case 'h':
      return <h3 className="text-[19px] font-extrabold text-slate-900 pt-3">{b.x}</h3>;
    case 'list':
      return (
        <ul className="space-y-2.5">
          {b.items.map((x) => (
            <li key={x} className="flex gap-3 text-[15px] leading-relaxed text-slate-700">
              <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0 mt-0.5">
                <Check className="w-3.5 h-3.5" />
              </span>
              <span>{x}</span>
            </li>
          ))}
        </ul>
      );
    case 'steps':
      return (
        <ol className="relative space-y-4 pl-1">
          {b.items.map(([t, x], i) => (
            <li key={t} className="flex gap-4">
              <span className="w-9 h-9 rounded-2xl bg-slate-900 text-amber-300 text-[14px] font-extrabold flex items-center justify-center shrink-0">{i + 1}</span>
              <div>
                <div className="text-[15px] font-extrabold text-slate-900">{t}</div>
                <div className="text-[14.5px] leading-relaxed text-slate-600">{x}</div>
              </div>
            </li>
          ))}
        </ol>
      );
    case 'tip':
      return (
        <div className="flex gap-3 rounded-2xl bg-amber-50 border border-amber-200/70 p-4">
          <Lightbulb className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
          <p className="text-[14.5px] leading-relaxed text-amber-900">
            <b>Dica de ouro: </b>
            {b.x}
          </p>
        </div>
      );
    case 'warn':
      return (
        <div className="flex gap-3 rounded-2xl bg-rose-50 border border-rose-200/70 p-4">
          <AlertTriangle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
          <p className="text-[14.5px] leading-relaxed text-rose-900">
            <b>Atenção: </b>
            {b.x}
          </p>
        </div>
      );
    case 'table':
      return (
        <div className="overflow-x-auto rounded-2xl border border-slate-200">
          <table className="w-full text-[14px] min-w-[460px]">
            <thead>
              <tr className="bg-slate-900 text-white">
                {b.head.map((h) => (
                  <th key={h} className="text-left font-bold px-4 py-3">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {b.rows.map((r, i) => (
                <tr key={i} className={i % 2 ? 'bg-slate-50' : 'bg-white'}>
                  {r.map((c, j) => (
                    <td key={j} className={cx('px-4 py-3 align-top text-slate-700', j === 0 && 'font-semibold text-slate-900')}>
                      {c}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case 'tool': {
      const t = TOOLS.find((x) => x.id === b.tool)!;
      return (
        <button
          type="button"
          onClick={() => go(`ferramenta/${t.id}`)}
          className="w-full flex items-center gap-4 rounded-2xl bg-slate-900 text-white p-4 text-left hover:bg-black transition group"
        >
          <span className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0" style={{ background: t.color }}>
            <t.icon className="w-5 h-5" />
          </span>
          <span className="flex-1">
            <span className="block text-[12px] font-bold text-amber-300 uppercase tracking-wide">Ferramenta</span>
            <span className="block text-[14.5px] font-semibold">{b.x}</span>
          </span>
          <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition" />
        </button>
      );
    }
  }
};

const Ring: React.FC<{ value: number; size?: number }> = ({ value, size = 44 }) => (
  <div className="relative shrink-0" style={{ width: size, height: size }}>
    <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90">
      <circle cx="18" cy="18" r="15.5" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="3.5" />
      <circle cx="18" cy="18" r="15.5" fill="none" stroke="#fbbf24" strokeWidth="3.5" strokeLinecap="round" strokeDasharray={`${value * 97.4} 97.4`} />
    </svg>
    <span className="absolute inset-0 flex items-center justify-center text-[11px] font-extrabold text-white">{Math.round(value * 100)}%</span>
  </div>
);

/* ------------------------------------------------------------------ */

const MetodoApp: React.FC = () => {
  const [saved, setSaved] = useState<Saved>(load);
  const [route, setRoute] = useState<Route>(parse);
  const [drawer, setDrawer] = useState(false);
  const [openMods, setOpenMods] = useState<Set<string>>(() => {
    const r = parse();
    const l = r.kind === 'aula' ? ALL_LESSONS.find((x) => x.id === r.id) : null;
    return new Set([l?.moduleId || 'm0']);
  });

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(saved));
    } catch {
      /* sem armazenamento */
    }
  }, [saved]);

  useEffect(() => {
    document.title = 'Método Mercado Livre e Shopee 3D';
    document.body.style.background = '#f4f6fa';
    const on = () => {
      setRoute(parse());
      setDrawer(false);
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);

  const go = (r: string) => {
    if (window.location.hash === `#${r}`) {
      setDrawer(false);
      return;
    }
    window.location.hash = r;
  };

  useEffect(() => {
    if (route.kind === 'aula') {
      setSaved((s) => (s.last === route.id ? s : { ...s, last: route.id }));
      const l = ALL_LESSONS.find((x) => x.id === route.id);
      if (l) setOpenMods((o) => (o.has(l.moduleId) ? o : new Set([...o, l.moduleId])));
    }
  }, [route]);

  const progress = saved.done.length / ALL_LESSONS.length;
  const next = useMemo(() => ALL_LESSONS.find((l) => !saved.done.includes(l.id)) || ALL_LESSONS[0], [saved.done]);
  const resume = saved.last && !saved.done.includes(saved.last) ? ALL_LESSONS.find((l) => l.id === saved.last) || next : next;

  const toggleDone = (id: string) => setSaved((s) => ({ ...s, done: s.done.includes(id) ? s.done.filter((x) => x !== id) : [...s.done, id] }));

  if (route.kind === 'render') {
    const v = route.id === 'boas-vindas-video' ? { scenes: welcomeScenes(), color: '#fbbf24' } : lessonScenes(route.id);
    return (
      <div className="fixed inset-0 bg-[#0b1222]">
        <MotionVideo {...v} bare autoPlay onEnd={() => ((window as unknown as { __mvDone: boolean }).__mvDone = true)} />
      </div>
    );
  }

  /* ---------- menu ---------- */
  const sidebar = (
    <div className="h-full flex flex-col bg-[#0b1222] text-white">
      <div className="px-5 pt-6 pb-5 border-b border-white/5">
        <button type="button" onClick={() => go('inicio')} className="flex items-center gap-3 text-left">
          <span className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-300 to-orange-500 flex items-center justify-center shadow-[0_10px_24px_-10px_rgba(251,146,60,0.9)]">
            <ShoppingBag className="w-5 h-5 text-slate-900" />
          </span>
          <span className="leading-tight">
            <span className="block text-[15px] font-extrabold">Método ML & Shopee 3D</span>
            <span className="block text-[11px] text-slate-400">Central 3D</span>
          </span>
        </button>
        <div className="mt-5 flex items-center gap-3 rounded-2xl bg-white/5 p-3">
          <Ring value={progress} />
          <div className="text-[12px] leading-snug">
            <div className="font-bold">
              {saved.done.length} de {ALL_LESSONS.length} aulas
            </div>
            <div className="text-slate-400">{progress >= 1 ? 'Método concluído! 🏆' : 'Continue no seu ritmo'}</div>
          </div>
        </div>
      </div>
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        <button
          type="button"
          onClick={() => go('inicio')}
          className={cx('w-full h-10 px-3 rounded-xl flex items-center gap-3 text-[13.5px] font-semibold', route.kind === 'inicio' ? 'bg-white/10 text-white' : 'text-slate-300 hover:bg-white/5')}
        >
          <Home className="w-4 h-4" /> Início
        </button>
        <div className="pt-3 pb-1 px-3 text-[10.5px] font-bold uppercase tracking-[0.14em] text-slate-500">Aulas</div>
        {MODULES.map((m) => {
          const open = openMods.has(m.id);
          const done = m.lessons.filter((l) => saved.done.includes(l.id)).length;
          const Icon = ICONS[m.icon];
          return (
            <div key={m.id}>
              <button
                type="button"
                onClick={() =>
                  setOpenMods((o) => {
                    const n = new Set(o);
                    if (n.has(m.id)) n.delete(m.id);
                    else n.add(m.id);
                    return n;
                  })
                }
                className="w-full px-3 py-2.5 rounded-xl flex items-center gap-3 text-left hover:bg-white/5"
              >
                <span className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0" style={{ background: `${m.color}26`, color: m.color }}>
                  <Icon className="w-4 h-4" />
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block text-[10.5px] text-slate-500 font-bold">MÓDULO {m.n}</span>
                  <span className="block text-[13px] font-semibold text-slate-100 truncate">{m.title}</span>
                </span>
                <span className="text-[10.5px] text-slate-500 font-bold">
                  {done}/{m.lessons.length}
                </span>
                <ChevronDown className={cx('w-4 h-4 text-slate-500 transition', open && 'rotate-180')} />
              </button>
              {open && (
                <div className="ml-6 border-l border-white/10 pl-3 py-1 space-y-0.5">
                  {m.lessons.map((l) => {
                    const active = route.kind === 'aula' && route.id === l.id;
                    const ok = saved.done.includes(l.id);
                    return (
                      <button
                        key={l.id}
                        type="button"
                        onClick={() => go(`aula/${l.id}`)}
                        className={cx('w-full flex items-start gap-2.5 rounded-lg px-2.5 py-2 text-left text-[12.5px] transition', active ? 'bg-amber-400/15 text-amber-200' : 'text-slate-400 hover:text-white hover:bg-white/5')}
                      >
                        <span className={cx('w-4 h-4 rounded-full border flex items-center justify-center shrink-0 mt-0.5', ok ? 'bg-emerald-500 border-emerald-500 text-white' : 'border-slate-600')}>
                          {ok && <Check className="w-3 h-3" />}
                        </span>
                        <span className="leading-snug">{l.title}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
        <div className="pt-4 pb-1 px-3 text-[10.5px] font-bold uppercase tracking-[0.14em] text-slate-500">Ferramentas</div>
        {TOOLS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => go(`ferramenta/${t.id}`)}
            className={cx(
              'w-full h-10 px-3 rounded-xl flex items-center gap-3 text-[13px] font-semibold',
              route.kind === 'ferramenta' && route.id === t.id ? 'bg-white/10 text-white' : 'text-slate-300 hover:bg-white/5',
            )}
          >
            <t.icon className="w-4 h-4" style={{ color: t.color }} /> {t.title}
          </button>
        ))}
      </nav>
    </div>
  );

  /* ---------- páginas ---------- */
  let page: React.ReactNode;
  if (route.kind === 'aula') {
    const idx = ALL_LESSONS.findIndex((l) => l.id === route.id);
    const l = ALL_LESSONS[idx];
    const prev = ALL_LESSONS[idx - 1];
    const nxt = ALL_LESSONS[idx + 1];
    const ok = saved.done.includes(l.id);
    page = (
      <article className="max-w-3xl mx-auto">
        <div className="flex items-center gap-2 text-[12px] font-bold mb-3" style={{ color: l.color }}>
          <span className="px-2.5 py-1 rounded-full" style={{ background: `${l.color}1a` }}>
            Módulo {l.moduleN} • {l.moduleTitle}
          </span>
        </div>
        <h1 className="text-[28px] sm:text-[36px] font-extrabold tracking-tight text-slate-900 leading-[1.12]">{l.title}</h1>
        <p className="text-[15.5px] text-slate-500 mt-2">{l.summary}</p>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 whitespace-nowrap mt-3 text-[12.5px] text-slate-400 font-semibold">
          <span className="flex items-center gap-1.5">
            <Clock className="w-4 h-4" /> {l.minutes} min
          </span>
          <span className="flex items-center gap-1.5">
            <PlayCircle className="w-4 h-4" /> {l.video ? 'Videoaula + material' : 'Videoaula animada + material'}
          </span>
          <span>
            Aula {idx + 1} de {ALL_LESSONS.length}
          </span>
        </div>
        <div className="mt-6">
          {l.video ? <VideoEmbed url={l.video} title={l.title} /> : <MotionVideo key={l.id} {...lessonScenes(l.id)} title={l.title} />}
        </div>
        <div className="mt-7 rounded-[28px] bg-white border border-slate-200/80 p-5 sm:p-8 space-y-5 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_24px_50px_-36px_rgba(15,23,42,0.4)]">
          {l.blocks.map((b, i) => (
            <BlockView key={i} b={b} go={go} />
          ))}
        </div>
        <div className="mt-6 rounded-[24px] bg-slate-900 p-5 sm:p-6 flex flex-col sm:flex-row items-center gap-4 justify-between">
          <div className="text-center sm:text-left">
            <div className="text-white font-extrabold text-[16px]">{ok ? 'Aula concluída! ✅' : 'Terminou esta aula?'}</div>
            <div className="text-slate-400 text-[13px]">{ok ? 'Siga para a próxima.' : 'Marque como concluída para acompanhar seu progresso.'}</div>
          </div>
          <button
            type="button"
            onClick={() => {
              const was = ok;
              toggleDone(l.id);
              if (!was && nxt) go(`aula/${nxt.id}`);
            }}
            className={cx('h-12 px-6 rounded-full font-extrabold text-[14px] flex items-center gap-2 transition', ok ? 'bg-white/10 text-white hover:bg-white/15' : 'bg-gradient-to-r from-amber-300 to-orange-400 text-slate-900 hover:brightness-105')}
          >
            {ok ? 'Desmarcar' : nxt ? 'Concluir e ir para a próxima' : 'Concluir método'} {!ok && <Check className="w-4 h-4" />}
          </button>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3">
          {prev ? (
            <button type="button" onClick={() => go(`aula/${prev.id}`)} className="rounded-2xl bg-white border border-slate-200 p-4 text-left hover:border-slate-400 transition">
              <span className="text-[11px] font-bold text-slate-400 flex items-center gap-1">
                <ChevronLeft className="w-3.5 h-3.5" /> Anterior
              </span>
              <span className="block text-[13.5px] font-semibold text-slate-800 mt-1 line-clamp-2">{prev.title}</span>
            </button>
          ) : (
            <span />
          )}
          {nxt && (
            <button type="button" onClick={() => go(`aula/${nxt.id}`)} className="rounded-2xl bg-white border border-slate-200 p-4 text-right hover:border-slate-400 transition">
              <span className="text-[11px] font-bold text-slate-400 flex items-center gap-1 justify-end">
                Próxima <ChevronRight className="w-3.5 h-3.5" />
              </span>
              <span className="block text-[13.5px] font-semibold text-slate-800 mt-1 line-clamp-2">{nxt.title}</span>
            </button>
          )}
        </div>
      </article>
    );
  } else if (route.kind === 'ferramenta') {
    const t = TOOLS.find((x) => x.id === route.id)!;
    page = (
      <div>
        <div className="flex items-center gap-4 mb-6">
          <span className="w-12 h-12 rounded-2xl flex items-center justify-center text-white shadow-lg" style={{ background: t.color }}>
            <t.icon className="w-6 h-6" />
          </span>
          <div>
            <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
              <Wrench className="w-3.5 h-3.5" /> Ferramenta
            </div>
            <h1 className="text-[26px] sm:text-[30px] font-extrabold tracking-tight text-slate-900 leading-tight">{t.title}</h1>
          </div>
        </div>
        {t.id === 'calculadora' && <PriceCalculator />}
        {t.id === 'titulos' && <TitleGenerator />}
        {t.id === 'descricao' && <DescriptionGenerator />}
        {t.id === 'respostas' && <Answers />}
        {t.id === 'ideias' && <Ideas />}
        {t.id === 'checklist' && (
          <Checklist
            checks={saved.checks}
            toggle={(id) => setSaved((s) => ({ ...s, checks: s.checks.includes(id) ? s.checks.filter((x) => x !== id) : [...s.checks, id] }))}
            reset={() => setSaved((s) => ({ ...s, checks: [] }))}
          />
        )}
      </div>
    );
  } else {
    page = (
      <div className="space-y-8">
        <section className="relative overflow-hidden rounded-[32px] bg-[#0b1222] text-white">
          <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-orange-500/20 blur-3xl" />
          <div className="absolute -bottom-32 left-10 w-96 h-96 rounded-full bg-amber-400/10 blur-3xl" />
          <div className="relative grid lg:grid-cols-[1.1fr_1fr] items-center">
            <div className="p-6 sm:p-10 space-y-5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/15 border border-amber-300/30 text-amber-200 text-[11.5px] font-bold">
                <Trophy className="w-3.5 h-3.5" /> Sua área de aluno
              </span>
              <h1 className="text-[30px] sm:text-[42px] font-extrabold tracking-tight leading-[1.05]">
                Do zero às vendas todos os dias no{' '}
                <span className="bg-gradient-to-r from-amber-300 to-orange-400 bg-clip-text text-transparent">Mercado Livre e na Shopee</span>
              </h1>
              <p className="text-slate-300 text-[15px] max-w-lg">
                {MODULES.length} módulos, {ALL_LESSONS.length} aulas (cerca de {Math.floor(TOTAL_MINUTES / 60)}h{String(TOTAL_MINUTES % 60).padStart(2, '0')}) e {TOOLS.length} ferramentas prontas para
                montar a sua loja de impressão 3D.
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => go(`aula/${resume.id}`)}
                  className="h-12 px-6 rounded-full bg-gradient-to-r from-amber-300 to-orange-400 text-slate-900 font-extrabold text-[14px] flex items-center gap-2 shadow-[0_14px_30px_-12px_rgba(251,146,60,0.9)] hover:brightness-105"
                >
                  <PlayCircle className="w-5 h-5" /> {saved.done.length ? 'Continuar de onde parei' : 'Começar agora'}
                </button>
                <span className="text-[12.5px] text-slate-400">Próxima: {resume.title}</span>
              </div>
            </div>
            <div className="px-6 pb-6 lg:p-6">
              {WELCOME_VIDEO ? <VideoEmbed url={WELCOME_VIDEO} title="Boas-vindas" /> : <MotionVideo scenes={welcomeScenes()} title="Assista primeiro: boas-vindas" poster={<StoreScene className="absolute inset-0 w-full h-full opacity-25" />} />}
            </div>
          </div>
        </section>

        <section>
          <div className="flex items-end justify-between mb-4">
            <h2 className="text-[22px] font-extrabold text-slate-900">Módulos</h2>
            <span className="text-[12.5px] text-slate-500 font-semibold">{Math.round(progress * 100)}% concluído</span>
          </div>
          <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {MODULES.map((m) => {
              const Icon = ICONS[m.icon];
              const done = m.lessons.filter((l) => saved.done.includes(l.id)).length;
              const first = m.lessons.find((l) => !saved.done.includes(l.id)) || m.lessons[0];
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => go(`aula/${first.id}`)}
                  className="group text-left rounded-[26px] bg-white border border-slate-200/80 overflow-hidden hover:-translate-y-1 hover:shadow-[0_24px_50px_-28px_rgba(15,23,42,0.45)] transition"
                >
                  <div className="relative h-28 overflow-hidden" style={{ background: `linear-gradient(135deg, ${m.color}, ${m.color}bb)` }}>
                    <div className="absolute -right-6 -bottom-8 w-36 h-36 rounded-full bg-white/15" />
                    <div className="absolute right-16 -top-10 w-24 h-24 rounded-full bg-white/10" />
                    <Icon className="absolute right-6 top-6 w-14 h-14 text-white/90 group-hover:scale-110 transition" strokeWidth={1.6} />
                    <span className="absolute left-5 bottom-4 text-white/95 text-[44px] font-extrabold leading-none">{String(m.n).padStart(2, '0')}</span>
                  </div>
                  <div className="p-5">
                    <div className="text-[16px] font-extrabold text-slate-900">{m.title}</div>
                    <p className="text-[13px] text-slate-500 mt-1 leading-relaxed min-h-[40px]">{m.promise}</p>
                    <div className="mt-4 flex items-center gap-3">
                      <div className="flex-1 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                        <div className="h-full rounded-full transition-all" style={{ width: `${(done / m.lessons.length) * 100}%`, background: m.color }} />
                      </div>
                      <span className="text-[11.5px] font-bold text-slate-400">
                        {done}/{m.lessons.length}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        <section>
          <h2 className="text-[22px] font-extrabold text-slate-900 mb-4">Ferramentas</h2>
          <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {TOOLS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => go(`ferramenta/${t.id}`)}
                className="flex items-center gap-4 rounded-[22px] bg-white border border-slate-200/80 p-4 text-left hover:border-slate-400 transition"
              >
                <span className="w-12 h-12 rounded-2xl flex items-center justify-center text-white shrink-0" style={{ background: t.color }}>
                  <t.icon className="w-5 h-5" />
                </span>
                <span>
                  <span className="block text-[14.5px] font-extrabold text-slate-900">{t.title}</span>
                  <span className="block text-[12.5px] text-slate-500">{t.text}</span>
                </span>
              </button>
            ))}
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="mt-root min-h-screen bg-[#f4f6fa] text-slate-900" style={{ fontFamily: 'MTSans, system-ui, sans-serif' }}>
      <style>{`
@font-face{font-family:MTSans;src:url(/fonts/Poppins-Regular.woff2) format('woff2');font-weight:400;font-display:swap}
@font-face{font-family:MTSans;src:url(/fonts/Poppins-SemiBold.woff2) format('woff2');font-weight:500 600;font-display:swap}
@font-face{font-family:MTSans;src:url(/fonts/Poppins-Bold.ttf) format('truetype');font-weight:700 900;font-display:swap}
.mt-root{-webkit-font-smoothing:antialiased}
@keyframes mtIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}.mt-in{animation:mtIn .28s ease-out}
`}</style>
      <div className="flex">
        <aside className="hidden lg:block w-[300px] shrink-0 h-screen sticky top-0">{sidebar}</aside>
        <div className="flex-1 min-w-0">
          <header className="lg:hidden sticky top-0 z-40 bg-[#0b1222] text-white h-14 px-4 flex items-center justify-between">
            <button type="button" onClick={() => setDrawer(true)} className="w-10 h-10 -ml-2 rounded-xl flex items-center justify-center" aria-label="Abrir menu">
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-[14px] font-extrabold">Método ML & Shopee 3D</span>
            <Ring value={progress} size={34} />
          </header>
          <main key={route.kind === 'inicio' ? 'inicio' : `${route.kind}-${route.id}`} className="mt-in px-4 sm:px-6 lg:px-10 py-6 lg:py-10 max-w-[1200px] mx-auto">
            {page}
          </main>
          <footer className="px-6 pb-8 text-center text-[11.5px] text-slate-400">
            Central 3D • Método ML & Shopee 3D • Mercado Livre e Shopee são marcas de seus respectivos donos; este curso não tem vínculo com elas.
          </footer>
        </div>
      </div>
      {drawer && (
        <div className="lg:hidden fixed inset-0 z-50 flex" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="w-[86%] max-w-[320px] h-full relative">
            {sidebar}
            <button type="button" onClick={() => setDrawer(false)} className="absolute top-4 right-3 w-9 h-9 rounded-full bg-white/10 text-white flex items-center justify-center" aria-label="Fechar menu">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex-1 bg-black/50" onClick={() => setDrawer(false)} />
        </div>
      )}
    </div>
  );
};

export default MetodoApp;
