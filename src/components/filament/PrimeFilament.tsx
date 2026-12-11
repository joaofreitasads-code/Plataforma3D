import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { LayoutDashboard, Boxes, History as HistoryIcon, ShoppingBag, Tag, Calculator as CalcIcon, BookOpen, Settings, Plus, CircleMinus, MoreHorizontal, ShieldCheck, X } from 'lucide-react';
import { newSpool, sampleState, today, uid, pricePerGram, grams, type LogKind, type Spool } from './data';
import { useFilamentStore } from './store';
import { SpoolForm, UseForm } from './forms';
import { Dashboard, Inventory, SpoolDetail, type Actions, type TabId } from './ViewsMain';
import { History, Shopping, Labels, Calculator, Guide, SettingsView } from './ViewsMore';
import { statusOf } from './stats';
import SpoolSvg from './Spool';
import { cx } from './ui';

const CSS = `
@font-face{font-family:PFSans;src:url(/fonts/Poppins-Regular.woff2) format('woff2');font-weight:400;font-display:swap}
@font-face{font-family:PFSans;src:url(/fonts/Poppins-SemiBold.woff2) format('woff2');font-weight:500 600;font-display:swap}
@font-face{font-family:PFSans;src:url(/fonts/Poppins-Bold.ttf) format('truetype');font-weight:700 900;font-display:swap}
@font-face{font-family:PFSerif;src:url(/fonts/PlayfairDisplay-Bold.woff2) format('woff2');font-weight:700;font-display:swap}
@font-face{font-family:PFSerif;src:url(/fonts/PlayfairDisplay-SemiBoldItalic.woff2) format('woff2');font-weight:700;font-style:italic;font-display:swap}
.pf-root{font-family:PFSans,system-ui,sans-serif;color:#23201c;background:#f7f4ee;-webkit-font-smoothing:antialiased}
.pf-root .pf-serif{font-family:PFSerif,Georgia,serif;font-weight:700;letter-spacing:-0.01em}
.pf-root .pf-card{box-shadow:0 1px 2px rgba(35,32,28,.04),0 12px 32px -18px rgba(80,55,30,.22)}
.pf-noscroll{scrollbar-width:none}.pf-noscroll::-webkit-scrollbar{display:none}
.pf-range{accent-color:#23201c;height:6px}
@keyframes pfFade{from{opacity:0}to{opacity:1}}@keyframes pfRise{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}
.pf-fade{animation:pfFade .18s ease-out}.pf-rise{animation:pfRise .24s cubic-bezier(.2,.8,.2,1)}
.pf-page{animation:pfFade .25s ease-out}
`;

const NAV: Array<{ id: TabId; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'painel', label: 'Painel', icon: LayoutDashboard },
  { id: 'estoque', label: 'Estoque', icon: Boxes },
  { id: 'historico', label: 'Histórico', icon: HistoryIcon },
  { id: 'compras', label: 'Compras', icon: ShoppingBag },
  { id: 'etiquetas', label: 'Etiquetas', icon: Tag },
  { id: 'calculadora', label: 'Calculadora', icon: CalcIcon },
  { id: 'guia', label: 'Guia de materiais', icon: BookOpen },
  { id: 'ajustes', label: 'Ajustes e backup', icon: Settings },
];

const tabFromHash = (): TabId => {
  const h = window.location.hash.replace('#', '') as TabId;
  return NAV.some((n) => n.id === h) ? h : 'painel';
};

const Logo: React.FC<{ small?: boolean }> = ({ small }) => (
  <div className="flex items-center gap-2.5">
    <span className={cx('rounded-2xl bg-[#23201c] flex items-center justify-center shrink-0', small ? 'w-9 h-9' : 'w-11 h-11')}>
      <SpoolSvg color="#f4a6b8" level={0.85} finish="silk" size={small ? 30 : 36} />
    </span>
    <div className="leading-none">
      <div className={cx('pf-serif text-[#23201c]', small ? 'text-[18px]' : 'text-[21px]')}>
        Prime <em className="text-[#e05a47]">Filament</em>
      </div>
      {!small && <div className="text-[10.5px] text-[#9a9288] mt-1 tracking-wide">controle de estoque 3D</div>}
    </div>
  </div>
);

const PrimeFilament: React.FC = () => {
  const store = useFilamentStore();
  const { state, commit, toast, undo, closeToast } = store;
  const [tab, setTab] = useState<TabId>(tabFromHash);
  const [form, setForm] = useState<{ open: boolean; initial: Spool | null; isNew: boolean }>({ open: false, initial: null, isNew: true });
  const [useState_, setUse] = useState<{ open: boolean; id: string | null; mode: 'gramas' | 'balanca' }>({ open: false, id: null, mode: 'gramas' });
  const [detail, setDetail] = useState<Spool | null>(null);
  const [more, setMore] = useState(false);

  useEffect(() => {
    document.title = 'Prime Filament - Controle de estoque de filamentos';
    document.body.style.background = '#f7f4ee';
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', '#f7f4ee');
    const onHash = () => setTab(tabFromHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const go = useCallback((t: TabId) => {
    setMore(false);
    setDetail(null);
    if (window.location.hash !== `#${t}`) window.history.pushState(null, '', `#${t}`);
    setTab(t);
    window.scrollTo({ top: 0 });
  }, []);

  const lowCount = useMemo(() => state.spools.filter((s) => statusOf(s, state.settings.lowThreshold) !== 'ok').length, [state.spools, state.settings.lowThreshold]);
  const brands = useMemo(() => [...new Set(state.spools.map((s) => s.brand).filter(Boolean))], [state.spools]);
  const locations = useMemo(() => [...new Set(state.spools.map((s) => s.location).filter(Boolean))], [state.spools]);

  const a: Actions = {
    add: (preset) => {
      setDetail(null);
      setForm({ open: true, initial: newSpool({ ...preset, id: uid(), createdAt: new Date().toISOString(), purchaseDate: today(), opened: false, openedDate: '' }), isNew: true });
    },
    edit: (s) => {
      setDetail(null);
      setForm({ open: true, initial: s, isNew: false });
    },
    use: (id, mode = 'gramas') => {
      setDetail(null);
      setUse({ open: true, id: id || null, mode });
    },
    duplicate: (s) => {
      setDetail(null);
      commit(
        (st) => ({ ...st, spools: [...st.spools, { ...s, id: uid(), createdAt: new Date().toISOString(), remaining: s.weightTotal, opened: false, openedDate: '', purchaseDate: today() }] }),
        'Carretel duplicado (novo e cheio)',
      );
    },
    remove: (s) => {
      setDetail(null);
      commit((st) => ({ ...st, spools: st.spools.filter((x) => x.id !== s.id), logs: st.logs.filter((l) => l.spoolId !== s.id) }), `${s.colorName} excluído`);
    },
    detail: (s) => setDetail(s),
    go,
    loadSample: () => {
      commit(() => sampleState(), 'Dados de exemplo carregados');
      go('painel');
    },
  };

  const saveSpool = (s: Spool, qty: number) => {
    if (form.isNew) {
      const now = Date.now();
      const items = Array.from({ length: qty }, (_, i) => ({ ...s, id: i === 0 ? s.id : uid(), createdAt: new Date(now + i).toISOString() }));
      commit((st) => ({ ...st, spools: [...st.spools, ...items] }), qty > 1 ? `${qty} carretéis adicionados` : `${s.colorName} adicionado ao estoque`);
    } else {
      commit((st) => ({ ...st, spools: st.spools.map((x) => (x.id === s.id ? s : x)) }), 'Alterações salvas');
    }
    setForm((f) => ({ ...f, open: false }));
  };

  const doUse = (id: string, g: number, kind: LogKind, job: string) => {
    commit((st) => {
      const s = st.spools.find((x) => x.id === id);
      if (!s) return st;
      return {
        ...st,
        spools: st.spools.map((x) => (x.id === id ? { ...x, remaining: Math.max(0, x.remaining - g), opened: true, openedDate: x.openedDate || today() } : x)),
        logs: [...st.logs, { id: uid(), spoolId: id, grams: g, cost: g * pricePerGram(s), job, kind, date: new Date().toISOString() }],
      };
    }, `Baixa de ${grams(g)} registrada`);
    setUse((u) => ({ ...u, open: false }));
  };

  const doWeigh = (id: string, rem: number) => {
    commit((st) => {
      const s = st.spools.find((x) => x.id === id);
      if (!s) return st;
      const diff = s.remaining - rem;
      return {
        ...st,
        spools: st.spools.map((x) => (x.id === id ? { ...x, remaining: rem, opened: true, openedDate: x.openedDate || today() } : x)),
        logs: diff !== 0 ? [...st.logs, { id: uid(), spoolId: id, grams: diff, cost: Math.max(0, diff) * pricePerGram(s), job: 'Ajuste por pesagem', kind: 'ajuste' as const, date: new Date().toISOString() }] : st.logs,
      };
    }, `Atualizado: ${grams(rem)} restantes`);
    setUse((u) => ({ ...u, open: false }));
  };

  const page = (() => {
    switch (tab) {
      case 'estoque':
        return <Inventory state={state} a={a} />;
      case 'historico':
        return <History store={store} a={a} />;
      case 'compras':
        return <Shopping store={store} a={a} />;
      case 'etiquetas':
        return <Labels store={store} />;
      case 'calculadora':
        return <Calculator store={store} a={a} />;
      case 'guia':
        return <Guide />;
      case 'ajustes':
        return <SettingsView store={store} a={a} />;
      default:
        return <Dashboard state={state} a={a} />;
    }
  })();

  return (
    <div className="pf-root min-h-screen">
      <style>{CSS}</style>
      <div className="flex">
        {/* menu lateral (computador) */}
        <aside className="hidden lg:flex w-[260px] shrink-0 h-screen sticky top-0 flex-col border-r border-[#ece5da] bg-[#fbf9f5] px-4 py-6">
          <div className="px-2">
            <Logo />
          </div>
          <button
            type="button"
            onClick={() => a.add()}
            className="mt-7 h-11 rounded-full bg-[#23201c] text-white text-[13.5px] font-semibold flex items-center justify-center gap-1.5 hover:bg-black transition shadow-[0_6px_16px_-8px_rgba(0,0,0,0.5)]"
          >
            <Plus className="w-4 h-4" /> Novo carretel
          </button>
          <nav className="mt-6 space-y-1">
            {NAV.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => go(n.id)}
                className={cx(
                  'w-full h-11 px-3.5 rounded-2xl flex items-center gap-3 text-[13.5px] font-semibold transition',
                  tab === n.id ? 'bg-white text-[#23201c] shadow-[0_4px_14px_-8px_rgba(80,55,30,0.35)] border border-[#ece5da]' : 'text-[#7a736a] hover:bg-[#f3eee6] hover:text-[#23201c]',
                )}
              >
                <n.icon className={cx('w-[18px] h-[18px]', tab === n.id && 'text-[#e05a47]')} />
                <span className="flex-1 text-left">{n.label}</span>
                {n.id === 'compras' && lowCount > 0 && <span className="min-w-5 h-5 px-1.5 rounded-full bg-[#e05a47] text-white text-[11px] font-bold flex items-center justify-center">{lowCount}</span>}
              </button>
            ))}
          </nav>
          <div className="mt-auto rounded-[22px] bg-gradient-to-br from-[#f6dfe3] to-[#e4e7f7] p-4">
            <div className="flex items-center gap-2 text-[12.5px] font-bold text-[#23201c]">
              <ShieldCheck className="w-4 h-4" /> Seus dados, seu aparelho
            </div>
            <p className="text-[11.5px] text-[#5d564d] mt-1 leading-snug">Tudo fica salvo aqui. Faça backup de vez em quando.</p>
            <button type="button" onClick={() => go('ajustes')} className="mt-2 text-[12px] font-bold text-[#e05a47] hover:underline">
              Fazer backup →
            </button>
          </div>
          <p className="text-[10.5px] text-[#b3aba0] text-center mt-4">Central 3D • Prime Filament</p>
        </aside>

        <div className="flex-1 min-w-0">
          {/* topo (celular) */}
          <header className="lg:hidden sticky top-0 z-40 bg-[#f7f4ee]/90 backdrop-blur border-b border-[#ece5da]">
            <div className="px-4 h-16 flex items-center justify-between">
              <Logo small />
              <button type="button" onClick={() => a.add()} className="w-10 h-10 rounded-full bg-[#23201c] text-white flex items-center justify-center" aria-label="Novo carretel">
                <Plus className="w-5 h-5" />
              </button>
            </div>
          </header>

          <main key={tab} className="pf-page px-4 sm:px-6 lg:px-10 py-6 lg:py-9 pb-32 lg:pb-12 max-w-[1240px] mx-auto">
            {page}
          </main>
        </div>
      </div>

      {/* navegação inferior (celular) */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur border-t border-[#ece5da] pb-[env(safe-area-inset-bottom)]">
        <div className="grid grid-cols-5 h-[68px] items-center">
          {(
            [
              ['painel', 'Painel', LayoutDashboard],
              ['estoque', 'Estoque', Boxes],
            ] as const
          ).map(([id, label, Icon]) => (
            <button key={id} type="button" onClick={() => go(id)} className={cx('flex flex-col items-center gap-1 text-[10.5px] font-semibold', tab === id ? 'text-[#23201c]' : 'text-[#a39b90]')}>
              <Icon className={cx('w-5 h-5', tab === id && 'text-[#e05a47]')} />
              {label}
            </button>
          ))}
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => a.use()}
              disabled={!state.spools.some((s) => s.remaining > 0)}
              className="-mt-7 w-[60px] h-[60px] rounded-full bg-[#e05a47] text-white flex flex-col items-center justify-center shadow-[0_10px_24px_-8px_rgba(224,90,71,0.8)] ring-4 ring-[#f7f4ee] disabled:opacity-50"
              aria-label="Dar baixa"
            >
              <CircleMinus className="w-6 h-6" />
            </button>
          </div>
          <button type="button" onClick={() => go('compras')} className={cx('relative flex flex-col items-center gap-1 text-[10.5px] font-semibold', tab === 'compras' ? 'text-[#23201c]' : 'text-[#a39b90]')}>
            <ShoppingBag className={cx('w-5 h-5', tab === 'compras' && 'text-[#e05a47]')} />
            Compras
            {lowCount > 0 && <span className="absolute -top-1 left-1/2 ml-1.5 min-w-4 h-4 px-1 rounded-full bg-[#e05a47] text-white text-[9.5px] font-bold flex items-center justify-center">{lowCount}</span>}
          </button>
          <button
            type="button"
            onClick={() => setMore(true)}
            className={cx('flex flex-col items-center gap-1 text-[10.5px] font-semibold', ['historico', 'etiquetas', 'calculadora', 'guia', 'ajustes'].includes(tab) ? 'text-[#23201c]' : 'text-[#a39b90]')}
          >
            <MoreHorizontal className="w-5 h-5" />
            Mais
          </button>
        </div>
      </nav>

      {/* menu "Mais" (celular) */}
      {more && (
        <div className="lg:hidden fixed inset-0 z-50 flex items-end" role="dialog" aria-modal="true" aria-label="Mais opções">
          <div className="absolute inset-0 bg-[#23201c]/40 pf-fade" onClick={() => setMore(false)} />
          <div className="relative w-full bg-[#fbf9f5] rounded-t-[28px] p-5 pb-[calc(20px+env(safe-area-inset-bottom))] pf-rise">
            <div className="flex items-center justify-between mb-3">
              <span className="pf-serif text-[20px]">Mais</span>
              <button type="button" onClick={() => setMore(false)} className="w-9 h-9 rounded-full bg-white border border-[#ece5da] flex items-center justify-center" aria-label="Fechar">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              {NAV.filter((n) => !['painel', 'estoque', 'compras'].includes(n.id)).map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => go(n.id)}
                  className={cx('rounded-[20px] p-3 h-24 flex flex-col items-center justify-center gap-2 text-[12px] font-semibold border', tab === n.id ? 'bg-white border-[#23201c]' : 'bg-white border-[#ece5da]')}
                >
                  <n.icon className="w-5 h-5 text-[#e05a47]" />
                  <span className="text-center leading-tight">{n.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      <SpoolForm open={form.open} initial={form.initial} isNew={form.isNew} brands={brands} locations={locations} onClose={() => setForm((f) => ({ ...f, open: false }))} onSave={saveSpool} />
      <UseForm open={useState_.open} spools={state.spools} spoolId={useState_.id} mode={useState_.mode} onClose={() => setUse((u) => ({ ...u, open: false }))} onUse={doUse} onWeigh={doWeigh} />
      <SpoolDetail spool={detail} state={state} a={a} onClose={() => setDetail(null)} />

      {toast && (
        <div key={toast.key} className="fixed z-[70] left-1/2 -translate-x-1/2 bottom-[92px] lg:bottom-8 pf-rise" role="status">
          <div className="flex items-center gap-3 rounded-full bg-[#23201c] text-white pl-5 pr-2 h-12 shadow-2xl max-w-[92vw]">
            <span className="text-[13px] font-medium truncate">{toast.msg}</span>
            {toast.undo ? (
              <button
                type="button"
                onClick={() => {
                  undo();
                }}
                className="h-9 px-4 rounded-full bg-white/15 hover:bg-white/25 text-[12.5px] font-bold text-[#ffd2c9]"
              >
                Desfazer
              </button>
            ) : (
              <button type="button" onClick={closeToast} className="w-9 h-9 rounded-full hover:bg-white/15 flex items-center justify-center" aria-label="Fechar aviso">
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default PrimeFilament;
