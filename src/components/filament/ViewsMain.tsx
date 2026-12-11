import React, { useMemo, useState } from 'react';
import { AlertTriangle, Droplets, Package, Plus, Search, Wallet, Weight, Scale, Pencil, Copy, Trash2, MapPin, CircleMinus, ShieldCheck, ArrowRight, Sparkles, History as HistoryIcon, LayoutGrid, Rows3 } from 'lucide-react';
import { MATERIALS, brl, grams, kg, materialOf, pricePerGram, type FilamentState, type Spool } from './data';
import SpoolSvg from './Spool';
import { EmptyScene, ShelfScene } from './Illustrations';
import { Badge, Btn, Card, Chip, IconBtn, Modal, Progress, SectionTitle, Stat, cx, inputCls } from './ui';
import { byMaterial, daily, daysSince, dryLimit, needsDrying, periodTotals, statusOf, summary, spoolLabel } from './stats';

export interface Actions {
  add: (preset?: Partial<Spool>) => void;
  edit: (s: Spool) => void;
  use: (id?: string, mode?: 'gramas' | 'balanca') => void;
  duplicate: (s: Spool) => void;
  remove: (s: Spool) => void;
  detail: (s: Spool) => void;
  go: (tab: TabId) => void;
  loadSample: () => void;
}

export type TabId = 'painel' | 'estoque' | 'historico' | 'compras' | 'etiquetas' | 'calculadora' | 'guia' | 'ajustes';

const FINISH_LABEL: Record<string, string> = { silk: 'Silk', matte: 'Fosco', transparente: 'Transparente', glitter: 'Glitter' };

const levelColor = (s: Spool, t: number) => {
  const st = statusOf(s, t);
  return st === 'acabou' ? '#d9d2c6' : st === 'acabando' ? '#e05a47' : s.colorHex.toLowerCase() === '#f5f5f4' || s.colorHex.toLowerCase() === '#efeadf' ? '#bfb6a8' : s.colorHex;
};

/* ------------------------------------------------------------------ */
/* Boas-vindas                                                         */
/* ------------------------------------------------------------------ */

const Welcome: React.FC<{ a: Actions }> = ({ a }) => (
  <Card className="overflow-hidden">
    <div className="grid md:grid-cols-[1.1fr_1fr] items-center">
      <div className="p-6 sm:p-10 space-y-5">
        <Badge tone="violet">
          <Sparkles className="w-3.5 h-3.5" /> Bem-vindo ao Prime Filament
        </Badge>
        <h1 className="pf-serif text-[34px] sm:text-[42px] leading-[1.05] text-[#23201c]">
          Seu estoque de filamento,
          <br />
          <em className="text-[#e05a47]">organizado de verdade.</em>
        </h1>
        <p className="text-[14.5px] text-[#6f685f] max-w-md">
          Saiba quanto tem de cada cor, quanto custa cada peça e o que precisa comprar, sem planilha e sem susto no meio da impressão.
        </p>
        <ol className="space-y-2.5 text-[13.5px] text-[#4a443d]">
          {['Cadastre seus carretéis (leva 20 segundos cada)', 'Dê baixa no que imprimir, digitando os gramas do fatiador', 'Acompanhe o painel e a lista de compras automática'].map((t, i) => (
            <li key={t} className="flex items-start gap-3">
              <span className="w-6 h-6 shrink-0 rounded-full bg-[#23201c] text-white text-[12px] font-bold flex items-center justify-center">{i + 1}</span>
              {t}
            </li>
          ))}
        </ol>
        <div className="flex flex-wrap gap-2 pt-1">
          <Btn onClick={() => a.add()}>
            <Plus className="w-4 h-4" /> Adicionar meu primeiro carretel
          </Btn>
          <Btn variant="soft" onClick={a.loadSample}>
            Ver com dados de exemplo
          </Btn>
        </div>
        <p className="text-[11.5px] text-[#9a9288] flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5" /> Seus dados ficam salvos só neste aparelho. Faça backup em Ajustes.
        </p>
      </div>
      <div className="bg-[#fbf3ec] h-full flex items-center justify-center p-6">
        <EmptyScene className="w-full max-w-[380px]" />
      </div>
    </div>
  </Card>
);

/* ------------------------------------------------------------------ */
/* Painel                                                              */
/* ------------------------------------------------------------------ */

export const Dashboard: React.FC<{ state: FilamentState; a: Actions }> = ({ state, a }) => {
  const sum = useMemo(() => summary(state), [state]);
  const days = useMemo(() => daily(state.logs, 30), [state.logs]);
  const month = useMemo(() => periodTotals(state.logs, 30), [state.logs]);
  const mats = useMemo(() => byMaterial(state.spools), [state.spools]);
  const t = state.settings.lowThreshold;

  if (!state.spools.length) return <Welcome a={a} />;

  const shelf = [...state.spools].filter((s) => s.remaining > 0).sort((x, y) => (x.location || '').localeCompare(y.location || '') || x.colorName.localeCompare(y.colorName));
  const lumOf = (h: string) => {
    const v = parseInt(h.slice(1), 16);
    return (0.2126 * ((v >> 16) & 255) + 0.7152 * ((v >> 8) & 255) + 0.0722 * (v & 255)) / 255;
  };
  const heroColors = [...state.spools]
    .filter((s) => s.remaining > 0)
    .sort((x, y) => Number(lumOf(y.colorHex) > 0.3) - Number(lumOf(x.colorHex) > 0.3) || y.remaining - x.remaining)
    .map((s) => s.colorHex);
  const maxDay = Math.max(1, ...days.map((d) => d.ok + d.fail));
  const avgDay = month.grams / 30;
  const autonomy = avgDay > 0 ? Math.floor(sum.totalG / avgDay) : null;
  const backupDays = state.settings.lastBackup ? daysSince(state.settings.lastBackup) : null;
  const hour = new Date().getHours();
  const hello = hour < 12 ? 'Bom dia' : hour < 18 ? 'Boa tarde' : 'Boa noite';
  const recent = [...state.logs].sort((x, y) => y.date.localeCompare(x.date)).slice(0, 5);
  const byId = new Map(state.spools.map((s) => [s.id, s]));

  return (
    <div className="space-y-6">
      {/* destaque */}
      <Card className="overflow-hidden">
        <div className="grid lg:grid-cols-[1fr_520px] items-center">
          <div className="p-6 sm:p-8 space-y-4">
            <p className="text-[13px] font-semibold text-[#8a8278]">
              {hello}
              {state.settings.workshop ? `, ${state.settings.workshop}` : ''} ✨
            </p>
            <h1 className="pf-serif text-[30px] sm:text-[38px] leading-[1.08] text-[#23201c]">
              Você tem <span className="text-[#e05a47]">{kg(sum.totalG)}</span> de filamento em {sum.count} {sum.count === 1 ? 'carretel' : 'carretéis'}.
            </h1>
            <p className="text-[14px] text-[#6f685f] max-w-lg">
              {sum.low.length
                ? `${sum.low.length} ${sum.low.length === 1 ? 'cor está' : 'cores estão'} acabando. Já separamos na sua lista de compras.`
                : 'Tudo abastecido. Nenhuma cor perto de acabar.'}
              {autonomy !== null && ` No ritmo atual, seu estoque dura uns ${autonomy} dias.`}
            </p>
            <div className="flex flex-wrap gap-2">
              <Btn onClick={() => a.use()}>
                <CircleMinus className="w-4 h-4" /> Dar baixa
              </Btn>
              <Btn variant="soft" onClick={() => a.add()}>
                <Plus className="w-4 h-4" /> Novo carretel
              </Btn>
            </div>
          </div>
          <div className="bg-[#fbf6f0] h-full flex items-end justify-center px-4 pt-4">
            <ShelfScene colors={heroColors} className="w-full max-w-[520px]" />
          </div>
        </div>
      </Card>

      {/* números */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <Stat icon={<Weight className="w-5 h-5 text-[#5b4bb5]" />} tint="#efebfb" label="Filamento em estoque" value={kg(sum.totalG)} note={`${sum.opened} abertos • ${sum.sealed} lacrados`} />
        <Stat icon={<Wallet className="w-5 h-5 text-[#3f7a52]" />} tint="#e6f2ea" label="Dinheiro na prateleira" value={brl(sum.value)} note="valor do que ainda não foi usado" />
        <Stat icon={<Package className="w-5 h-5 text-[#a76a06]" />} tint="#fdf3dc" label="Usado em 30 dias" value={kg(month.grams)} note={`${brl(month.cost)} em material`} />
        <Stat
          icon={<AlertTriangle className="w-5 h-5 text-[#c2412f]" />}
          tint="#fdebe7"
          label="Acabando"
          value={String(sum.low.length)}
          note={sum.low.length ? 'toque em Compras para ver' : `abaixo de ${grams(t)}`}
        />
      </div>

      {/* prateleira */}
      <Card className="p-5 sm:p-6">
        <SectionTitle
          title="Minha prateleira"
          hint="Cada carretel mostra quanto ainda tem. Toque para ver detalhes."
          right={
            <Btn variant="ghost" size="sm" onClick={() => a.go('estoque')}>
              Ver estoque <ArrowRight className="w-4 h-4" />
            </Btn>
          }
        />
        <div className="pf-shelf space-y-0">
          {Array.from({ length: Math.ceil(Math.min(shelf.length, 18) / 6) }, (_, row) => (
            <div key={row}>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-x-2 gap-y-3 px-1 pt-3">
                {shelf.slice(row * 6, row * 6 + 6).map((s) => (
                  <button key={s.id} type="button" onClick={() => a.detail(s)} className="group text-center">
                    <div className="relative mx-auto w-full max-w-[112px] transition group-hover:-translate-y-1">
                      <SpoolSvg color={s.colorHex} level={s.remaining / s.weightTotal} finish={s.finish} size="100%" />
                      {statusOf(s, t) === 'acabando' && <span className="absolute top-1 right-1 w-3 h-3 rounded-full bg-[#e05a47] ring-2 ring-white" />}
                    </div>
                    <div className="mt-1 text-[12px] font-semibold text-[#23201c] truncate">{s.colorName}</div>
                    <div className="text-[11px] text-[#9a9288]">
                      {s.material} • {grams(s.remaining)}
                    </div>
                  </button>
                ))}
              </div>
              <div className="h-3 mt-2 rounded-md bg-gradient-to-b from-[#d9a877] to-[#b9834f] shadow-[0_6px_10px_-6px_rgba(80,50,20,0.6)]" />
            </div>
          ))}
        </div>
        {shelf.length > 18 && <p className="text-[12px] text-[#9a9288] mt-3">+ {shelf.length - 18} carretéis no estoque</p>}
      </Card>

      <div className="grid lg:grid-cols-[1.5fr_1fr] gap-6">
        {/* consumo */}
        <Card className="p-5 sm:p-6">
          <SectionTitle title="Consumo dos últimos 30 dias" hint={`${grams(month.grams)} usados • ${month.prints} impressões • ${Math.round(month.failPct * 100)}% perdido em falhas`} />
          <div className="h-44 flex items-end gap-[3px]" role="img" aria-label="Gráfico de consumo diário">
            {days.map((d) => {
              const tot = d.ok + d.fail;
              return (
                <div key={d.key} className="flex-1 h-full flex flex-col justify-end group relative" title={`${d.label}: ${grams(tot)}${d.fail ? ` (${grams(d.fail)} em falhas)` : ''}`}>
                  {d.fail > 0 && <div className="w-full rounded-t-[4px] bg-[#e05a47]" style={{ height: `${(d.fail / maxDay) * 100}%` }} />}
                  <div className={cx('w-full bg-[#23201c] group-hover:bg-[#5b4bb5] transition', d.fail ? '' : 'rounded-t-[4px]')} style={{ height: `${(d.ok / maxDay) * 100}%`, minHeight: tot ? 3 : 0 }} />
                  {!tot && <div className="w-full h-[3px] rounded-full bg-[#efe9df]" />}
                </div>
              );
            })}
          </div>
          <div className="flex justify-between text-[10.5px] text-[#9a9288] mt-2">
            <span>{days[0].label}</span>
            <span>{days[15].label}</span>
            <span>hoje</span>
          </div>
          <div className="flex gap-4 mt-3 text-[11.5px] text-[#6f685f]">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#23201c]" /> Impressões
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#e05a47]" /> Falhas
            </span>
          </div>
        </Card>

        {/* por material */}
        <Card className="p-5 sm:p-6">
          <SectionTitle title="Estoque por material" />
          <div className="space-y-3.5">
            {mats.map((m) => (
              <div key={m.id}>
                <div className="flex justify-between text-[12.5px] mb-1">
                  <span className="font-semibold text-[#23201c]">{m.id}</span>
                  <span className="text-[#8a8278]">{kg(m.g)}</span>
                </div>
                <Progress value={m.g / Math.max(1, mats[0].g)} color={m.color} />
              </div>
            ))}
            {!mats.length && <p className="text-[13px] text-[#9a9288]">Sem filamento em estoque.</p>}
          </div>
        </Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* atenção */}
        <Card className="p-5 sm:p-6">
          <SectionTitle title="Precisa de atenção" />
          <div className="space-y-2.5">
            {sum.low.slice(0, 5).map((s) => (
              <button key={s.id} type="button" onClick={() => a.detail(s)} className="w-full flex items-center gap-3 rounded-2xl bg-[#fdf6f4] hover:bg-[#fbeeea] p-2.5 text-left transition">
                <SpoolSvg color={s.colorHex} level={s.remaining / s.weightTotal} finish={s.finish} size={44} />
                <div className="flex-1 min-w-0">
                  <div className="text-[13px] font-semibold text-[#23201c] truncate">{spoolLabel(s)}</div>
                  <div className="text-[11.5px] text-[#c2412f] font-semibold">{s.remaining <= 0 ? 'Acabou' : `Só ${grams(s.remaining)} restantes`}</div>
                </div>
                <AlertTriangle className="w-4 h-4 text-[#e05a47]" />
              </button>
            ))}
            {sum.dry.slice(0, 4).map((s) => (
              <button key={`d${s.id}`} type="button" onClick={() => a.detail(s)} className="w-full flex items-center gap-3 rounded-2xl bg-[#f2f6fd] hover:bg-[#e8eefb] p-2.5 text-left transition">
                <SpoolSvg color={s.colorHex} level={s.remaining / s.weightTotal} finish={s.finish} size={44} />
                <div className="flex-1 min-w-0">
                  <div className="text-[13px] font-semibold text-[#23201c] truncate">{spoolLabel(s)}</div>
                  <div className="text-[11.5px] text-[#3567b5] font-semibold">Aberto há {daysSince(s.openedDate)} dias: seque antes de usar</div>
                </div>
                <Droplets className="w-4 h-4 text-[#3567b5]" />
              </button>
            ))}
            {backupDays !== null && backupDays >= 14 && (
              <button type="button" onClick={() => a.go('ajustes')} className="w-full flex items-center gap-3 rounded-2xl bg-[#fdf8ec] p-3 text-left">
                <ShieldCheck className="w-5 h-5 text-[#a76a06]" />
                <span className="text-[12.5px] text-[#6f5a2a] font-semibold">Seu último backup foi há {backupDays} dias. Faça um novo em Ajustes.</span>
              </button>
            )}
            {backupDays === null && (
              <button type="button" onClick={() => a.go('ajustes')} className="w-full flex items-center gap-3 rounded-2xl bg-[#fdf8ec] p-3 text-left">
                <ShieldCheck className="w-5 h-5 text-[#a76a06]" />
                <span className="text-[12.5px] text-[#6f5a2a] font-semibold">Faça seu primeiro backup em Ajustes para nunca perder seus dados.</span>
              </button>
            )}
            {!sum.low.length && !sum.dry.length && backupDays !== null && backupDays < 14 && <p className="text-[13px] text-[#6f685f] py-3">Tudo em ordem por aqui. 🌿</p>}
          </div>
        </Card>

        {/* atividade */}
        <Card className="p-5 sm:p-6">
          <SectionTitle
            title="Últimas baixas"
            right={
              <Btn variant="ghost" size="sm" onClick={() => a.go('historico')}>
                Histórico <ArrowRight className="w-4 h-4" />
              </Btn>
            }
          />
          <div className="divide-y divide-[#f1ece3]">
            {recent.map((l) => {
              const s = byId.get(l.spoolId);
              return (
                <div key={l.id} className="flex items-center gap-3 py-2.5">
                  <span className="w-8 h-8 rounded-full border border-black/10 shrink-0" style={{ background: s?.colorHex || '#ddd' }} />
                  <div className="flex-1 min-w-0">
                    <div className="text-[13px] font-semibold text-[#23201c] truncate">{l.job || (l.kind === 'ajuste' ? 'Ajuste por pesagem' : 'Impressão')}</div>
                    <div className="text-[11.5px] text-[#9a9288] truncate">
                      {s ? `${s.material} ${s.colorName}` : 'Carretel removido'} • {new Date(l.date).toLocaleDateString('pt-BR')}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className={cx('text-[13px] font-bold', l.kind === 'falha' ? 'text-[#c2412f]' : 'text-[#23201c]')}>{l.grams >= 0 ? `-${grams(l.grams)}` : `+${grams(-l.grams)}`}</div>
                    <div className="text-[11px] text-[#9a9288]">{brl(Math.max(0, l.cost))}</div>
                  </div>
                </div>
              );
            })}
            {!recent.length && (
              <div className="py-6 text-center">
                <HistoryIcon className="w-6 h-6 text-[#cfc6b8] mx-auto" />
                <p className="text-[13px] text-[#9a9288] mt-2">Nenhuma baixa ainda. Depois de imprimir, toque em “Dar baixa”.</p>
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Estoque                                                             */
/* ------------------------------------------------------------------ */

type Sort = 'restante' | 'recente' | 'cor' | 'marca' | 'material';

export const Inventory: React.FC<{ state: FilamentState; a: Actions }> = ({ state, a }) => {
  const [q, setQ] = useState('');
  const [mat, setMat] = useState('');
  const [status, setStatus] = useState<'todos' | 'acabando' | 'abertos' | 'lacrados' | 'vazios'>('todos');
  const [sort, setSort] = useState<Sort>('material');
  const [view, setView] = useState<'grade' | 'lista'>('grade');
  const t = state.settings.lowThreshold;
  const mats = MATERIALS.filter((m) => state.spools.some((s) => s.material === m.id));

  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    return state.spools
      .filter((s) => !mat || s.material === mat)
      .filter((s) => {
        if (status === 'acabando') return statusOf(s, t) === 'acabando';
        if (status === 'abertos') return s.opened && s.remaining > 0;
        if (status === 'lacrados') return !s.opened && s.remaining > 0;
        if (status === 'vazios') return s.remaining <= 0;
        return true;
      })
      .filter((s) => !term || [s.brand, s.material, s.colorName, s.location, s.store, s.notes].join(' ').toLowerCase().includes(term))
      .sort((x, y) => {
        if (sort === 'restante') return x.remaining - y.remaining;
        if (sort === 'recente') return y.createdAt.localeCompare(x.createdAt);
        if (sort === 'cor') return x.colorName.localeCompare(y.colorName);
        if (sort === 'marca') return x.brand.localeCompare(y.brand) || x.colorName.localeCompare(y.colorName);
        return x.material.localeCompare(y.material) || x.colorName.localeCompare(y.colorName);
      });
  }, [state.spools, q, mat, status, sort, t]);

  if (!state.spools.length) return <Welcome a={a} />;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="pf-serif text-[32px] text-[#23201c] leading-tight">Estoque</h1>
          <p className="text-[13px] text-[#8a8278]">
            {state.spools.length} carretéis • {kg(state.spools.reduce((x, s) => x + s.remaining, 0))} no total
          </p>
        </div>
        <Btn onClick={() => a.add()}>
          <Plus className="w-4 h-4" /> Novo carretel
        </Btn>
      </div>

      <Card className="p-3 sm:p-4 space-y-3">
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#9a9288] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input className={cx(inputCls, 'pl-10')} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar cor, marca, local..." aria-label="Buscar" />
          </div>
          <div className="flex gap-2">
            <select className={cx(inputCls, 'sm:w-44')} value={status} onChange={(e) => setStatus(e.target.value as typeof status)} aria-label="Situação">
              <option value="todos">Todos</option>
              <option value="acabando">Acabando</option>
              <option value="abertos">Abertos</option>
              <option value="lacrados">Lacrados</option>
              <option value="vazios">Vazios</option>
            </select>
            <select className={cx(inputCls, 'sm:w-48')} value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Ordenar">
              <option value="material">Por material</option>
              <option value="restante">Menos restante</option>
              <option value="recente">Mais recentes</option>
              <option value="cor">Por cor</option>
              <option value="marca">Por marca</option>
            </select>
            <div className="hidden sm:flex rounded-2xl bg-[#f1ece3] p-1">
              <IconBtn label="Grade" onClick={() => setView('grade')} className={cx('w-9 h-9 rounded-xl', view === 'grade' && 'bg-white shadow')}>
                <LayoutGrid className="w-4 h-4" />
              </IconBtn>
              <IconBtn label="Lista" onClick={() => setView('lista')} className={cx('w-9 h-9 rounded-xl', view === 'lista' && 'bg-white shadow')}>
                <Rows3 className="w-4 h-4" />
              </IconBtn>
            </div>
          </div>
        </div>
        <div className="flex gap-2 overflow-x-auto pf-noscroll -mx-1 px-1">
          <Chip active={!mat} onClick={() => setMat('')}>
            Todos
          </Chip>
          {mats.map((m) => (
            <Chip key={m.id} active={mat === m.id} onClick={() => setMat(mat === m.id ? '' : m.id)} color={m.color}>
              {m.label}
            </Chip>
          ))}
        </div>
      </Card>

      {!list.length && (
        <Card className="p-10 text-center text-[13.5px] text-[#8a8278]">Nenhum carretel encontrado com esses filtros.</Card>
      )}

      {view === 'grade' ? (
        <div className="grid grid-cols-1 min-[480px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {list.map((s) => {
            const st = statusOf(s, t);
            const lv = s.remaining / s.weightTotal;
            return (
              <Card key={s.id} className="overflow-hidden flex flex-col group">
                <button type="button" onClick={() => a.detail(s)} className="relative pt-5 pb-3 flex justify-center" style={{ background: `radial-gradient(circle at 50% 40%, ${s.colorHex}38, ${s.colorHex}0d 62%, #fff 100%)` }}>
                  <SpoolSvg color={s.colorHex} level={lv} finish={s.finish} size={150} className="transition group-hover:rotate-[24deg] duration-700" />
                  <div className="absolute top-3 left-3 flex gap-1.5">
                    <Badge className="bg-white/90 backdrop-blur">{s.material}</Badge>
                    {s.finish !== 'normal' && <Badge tone="violet">{FINISH_LABEL[s.finish]}</Badge>}
                  </div>
                  <div className="absolute top-3 right-3">
                    {st === 'acabou' && <Badge>Vazio</Badge>}
                    {st === 'acabando' && <Badge tone="coral">Acabando</Badge>}
                    {st === 'ok' && !s.opened && <Badge tone="sage">Lacrado</Badge>}
                    {st === 'ok' && needsDrying(s) && <Badge tone="amber">Secar</Badge>}
                  </div>
                </button>
                <div className="px-4 pb-4 pt-1 flex-1 flex flex-col">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-[15.5px] font-bold text-[#23201c] truncate">{s.colorName}</h3>
                    <span className="text-[12px] font-semibold text-[#8a8278] shrink-0">{Math.round(lv * 100)}%</span>
                  </div>
                  <p className="text-[12px] text-[#9a9288] truncate">
                    {s.brand || 'Sem marca'} • {s.diameter.toString().replace('.', ',')} mm
                  </p>
                  <Progress value={lv} color={levelColor(s, t)} className="mt-3" />
                  <div className="flex justify-between text-[11.5px] text-[#6f685f] mt-1.5">
                    <span>
                      <b className="text-[#23201c]">{grams(s.remaining)}</b> de {kg(s.weightTotal)}
                    </span>
                    {s.price > 0 && <span>{brl(pricePerGram(s) * 1000)}/kg</span>}
                  </div>
                  {s.location && (
                    <p className="text-[11.5px] text-[#9a9288] mt-2 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" /> {s.location}
                    </p>
                  )}
                  <div className="mt-auto pt-3 flex items-center gap-1">
                    <Btn size="sm" className="flex-1" onClick={() => a.use(s.id)} disabled={s.remaining <= 0}>
                      <CircleMinus className="w-4 h-4" /> Dar baixa
                    </Btn>
                    <IconBtn label="Pesar na balança" onClick={() => a.use(s.id, 'balanca')}>
                      <Scale className="w-4 h-4" />
                    </IconBtn>
                    <IconBtn label="Editar" onClick={() => a.edit(s)}>
                      <Pencil className="w-4 h-4" />
                    </IconBtn>
                    <IconBtn label="Excluir" onClick={() => a.remove(s)}>
                      <Trash2 className="w-4 h-4" />
                    </IconBtn>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card className="divide-y divide-[#f1ece3]">
          {list.map((s) => {
            const lv = s.remaining / s.weightTotal;
            const st = statusOf(s, t);
            return (
              <div key={s.id} className="flex items-center gap-4 px-4 py-3">
                <button type="button" onClick={() => a.detail(s)} className="shrink-0">
                  <SpoolSvg color={s.colorHex} level={lv} finish={s.finish} size={56} />
                </button>
                <div className="min-w-0 w-56">
                  <div className="text-[14px] font-bold text-[#23201c] truncate">{s.colorName}</div>
                  <div className="text-[12px] text-[#9a9288] truncate">
                    {s.material} • {s.brand || 'Sem marca'}
                  </div>
                </div>
                <div className="flex-1 min-w-0">
                  <Progress value={lv} color={levelColor(s, t)} />
                  <div className="text-[11.5px] text-[#6f685f] mt-1">
                    {grams(s.remaining)} de {kg(s.weightTotal)} {st === 'acabando' && <span className="text-[#c2412f] font-semibold">• acabando</span>}
                  </div>
                </div>
                <div className="w-32 text-[12px] text-[#8a8278] truncate hidden lg:block">{s.location}</div>
                <div className="flex items-center gap-1">
                  <Btn size="sm" onClick={() => a.use(s.id)} disabled={s.remaining <= 0}>
                    Dar baixa
                  </Btn>
                  <IconBtn label="Editar" onClick={() => a.edit(s)}>
                    <Pencil className="w-4 h-4" />
                  </IconBtn>
                  <IconBtn label="Excluir" onClick={() => a.remove(s)}>
                    <Trash2 className="w-4 h-4" />
                  </IconBtn>
                </div>
              </div>
            );
          })}
        </Card>
      )}
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Detalhes do carretel                                                */
/* ------------------------------------------------------------------ */

export const SpoolDetail: React.FC<{ spool: Spool | null; state: FilamentState; a: Actions; onClose: () => void }> = ({ spool, state, a, onClose }) => {
  if (!spool) return null;
  const s = state.spools.find((x) => x.id === spool.id) || spool;
  const m = materialOf(s.material);
  const lv = s.remaining / s.weightTotal;
  const logs = state.logs.filter((l) => l.spoolId === s.id).sort((x, y) => y.date.localeCompare(x.date));
  const used = s.weightTotal - s.remaining;
  const info: Array<[string, string]> = [
    ['Marca', s.brand || '—'],
    ['Material', `${s.material}${s.finish !== 'normal' ? ` ${FINISH_LABEL[s.finish]}` : ''}`],
    ['Preço pago', s.price ? brl(s.price) : '—'],
    ['Preço por kg', s.price ? brl(pricePerGram(s) * 1000) : '—'],
    ['Valor restante', brl(s.remaining * pricePerGram(s))],
    ['Local', s.location || '—'],
    ['Compra', s.purchaseDate ? new Date(s.purchaseDate + 'T12:00').toLocaleDateString('pt-BR') : '—'],
    ['Aberto em', s.openedDate ? `${new Date(s.openedDate + 'T12:00').toLocaleDateString('pt-BR')} (${daysSince(s.openedDate)} dias)` : 'Lacrado'],
    ['Loja', s.store || '—'],
    ['Carretel vazio', `${s.tare} g`],
  ];
  return (
    <Modal
      open
      onClose={onClose}
      wide
      title={s.colorName}
      subtitle={spoolLabel(s)}
      footer={
        <>
          <Btn variant="danger" size="sm" onClick={() => a.remove(s)}>
            <Trash2 className="w-4 h-4" /> Excluir
          </Btn>
          <Btn variant="soft" size="sm" onClick={() => a.duplicate(s)}>
            <Copy className="w-4 h-4" /> Duplicar
          </Btn>
          <Btn variant="soft" size="sm" onClick={() => a.edit(s)}>
            <Pencil className="w-4 h-4" /> Editar
          </Btn>
          <Btn variant="soft" size="sm" onClick={() => a.use(s.id, 'balanca')}>
            <Scale className="w-4 h-4" /> Pesar
          </Btn>
          <Btn size="sm" onClick={() => a.use(s.id)} disabled={s.remaining <= 0}>
            <CircleMinus className="w-4 h-4" /> Dar baixa
          </Btn>
        </>
      }
    >
      <div className="grid md:grid-cols-[240px_1fr] gap-6">
        <div className="rounded-[24px] p-5 flex flex-col items-center self-start" style={{ background: `linear-gradient(160deg, ${s.colorHex}33, #fff 75%)` }}>
          <SpoolSvg color={s.colorHex} level={lv} finish={s.finish} size={190} />
          <div className="mt-3 text-[30px] font-bold text-[#23201c] leading-none">{grams(s.remaining)}</div>
          <div className="text-[12px] text-[#8a8278] mt-1">
            de {kg(s.weightTotal)} • {Math.round(lv * 100)}%
          </div>
          <Progress value={lv} color={levelColor(s, state.settings.lowThreshold)} className="w-full mt-3" />
          <div className="text-[11.5px] text-[#9a9288] mt-2">{grams(used)} já usados</div>
        </div>
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-x-4 gap-y-3">
            {info.map(([k, v]) => (
              <div key={k}>
                <div className="text-[11px] font-semibold text-[#9a9288] uppercase tracking-wide">{k}</div>
                <div className="text-[13.5px] text-[#23201c] font-medium">{v}</div>
              </div>
            ))}
          </div>
          <div className="rounded-[20px] bg-white border border-[#ece5da] p-4">
            <div className="flex items-center gap-2 mb-2">
              <span className="w-2.5 h-2.5 rounded-full" style={{ background: m.color }} />
              <span className="text-[13px] font-bold text-[#23201c]">Como imprimir {m.label}</span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center">
              {[
                ['Bico', m.nozzle],
                ['Mesa', m.bed],
                ['Secar', m.dry],
              ].map(([k, v]) => (
                <div key={k} className="rounded-xl bg-[#faf8f4] p-2">
                  <div className="text-[10.5px] text-[#9a9288] font-semibold">{k}</div>
                  <div className="text-[12px] font-semibold text-[#23201c] leading-tight">{v}</div>
                </div>
              ))}
            </div>
            <p className="text-[12px] text-[#6f685f] mt-2.5">{m.tip}</p>
            {needsDrying(s) && <p className="text-[12px] text-[#3567b5] font-semibold mt-2">Aberto há mais de {dryLimit(s.material)} dias: seque antes da próxima impressão.</p>}
          </div>
          {s.notes && <p className="text-[13px] text-[#4a443d] bg-[#fdf8ec] rounded-2xl p-3">📝 {s.notes}</p>}
          <div>
            <div className="text-[13px] font-bold text-[#23201c] mb-1">Histórico deste carretel</div>
            <div className="divide-y divide-[#f1ece3] max-h-56 overflow-y-auto">
              {logs.map((l) => (
                <div key={l.id} className="flex justify-between gap-3 py-2 text-[12.5px]">
                  <span className="text-[#4a443d] truncate">
                    {new Date(l.date).toLocaleDateString('pt-BR')} • {l.job || (l.kind === 'ajuste' ? 'Ajuste por pesagem' : 'Impressão')}
                  </span>
                  <span className={cx('font-semibold shrink-0', l.kind === 'falha' ? 'text-[#c2412f]' : 'text-[#23201c]')}>{l.grams >= 0 ? `-${grams(l.grams)}` : `+${grams(-l.grams)}`}</span>
                </div>
              ))}
              {!logs.length && <p className="text-[12.5px] text-[#9a9288] py-2">Nenhuma baixa neste carretel ainda.</p>}
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
};
