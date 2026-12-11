import React, { useMemo, useRef, useState } from 'react';
import { Download, Trash2, Plus, Copy, ShoppingBag, Check, MessageCircle, Printer, FileDown, Upload, Database, RotateCcw, Calculator as CalcIcon, Info, Droplets, Sun, Wind, Thermometer } from 'lucide-react';
import { MATERIALS, brl, grams, kg, materialOf, pricePerGram, today, type FilamentState, type Spool, type ShopItem, type LogKind } from './data';
import SpoolSvg from './Spool';
import { DryBoxScene } from './Illustrations';
import { Badge, Btn, Card, Chip, Field, IconBtn, SectionTitle, Stat, cx, inputCls } from './ui';
import { monthKey, monthLabel, periodTotals, statusOf, spoolLabel, toCsv } from './stats';
import { buildLabelsPdf, saveBlob, LABEL } from './labels';
import type { Actions } from './ViewsMain';
import type { useFilamentStore } from './store';
import { normalize } from './store';

type Store = ReturnType<typeof useFilamentStore>;

const PageHead: React.FC<{ title: string; text: string; right?: React.ReactNode }> = ({ title, text, right }) => (
  <div className="flex flex-wrap items-end justify-between gap-3">
    <div>
      <h1 className="pf-serif text-[32px] text-[#23201c] leading-tight">{title}</h1>
      <p className="text-[13px] text-[#8a8278] max-w-xl">{text}</p>
    </div>
    {right}
  </div>
);

const dt = (iso: string) => new Date(iso).toLocaleDateString('pt-BR');

/* ------------------------------------------------------------------ */
/* Histórico                                                           */
/* ------------------------------------------------------------------ */

export const History: React.FC<{ store: Store; a: Actions }> = ({ store, a }) => {
  const { state, commit } = store;
  const [kind, setKind] = useState<'' | LogKind>('');
  const byId = useMemo(() => new Map(state.spools.map((s) => [s.id, s])), [state.spools]);
  const month = periodTotals(state.logs, 30);
  const all = periodTotals(state.logs, 100000);
  const groups = useMemo(() => {
    const ls = [...state.logs].filter((l) => !kind || l.kind === kind).sort((x, y) => y.date.localeCompare(x.date));
    const m = new Map<string, typeof ls>();
    ls.forEach((l) => {
      const k = monthKey(l.date);
      m.set(k, [...(m.get(k) || []), l]);
    });
    return [...m.entries()];
  }, [state.logs, kind]);

  const removeLog = (id: string) =>
    commit((s) => {
      const l = s.logs.find((x) => x.id === id);
      if (!l) return s;
      return {
        ...s,
        logs: s.logs.filter((x) => x.id !== id),
        spools: s.spools.map((sp) => (sp.id === l.spoolId ? { ...sp, remaining: Math.max(0, sp.remaining + l.grams) } : sp)),
      };
    }, 'Baixa apagada e filamento devolvido ao carretel');

  const exportCsv = () => {
    const rows: Array<Array<string | number>> = [['Data', 'Tipo', 'Peça', 'Material', 'Cor', 'Marca', 'Gramas', 'Custo (R$)']];
    [...state.logs]
      .sort((x, y) => x.date.localeCompare(y.date))
      .forEach((l) => {
        const s = byId.get(l.spoolId);
        rows.push([dt(l.date), l.kind === 'falha' ? 'Falha' : l.kind === 'ajuste' ? 'Ajuste' : 'Impressão', l.job, s?.material || '', s?.colorName || '', s?.brand || '', Math.round(l.grams), l.cost.toFixed(2).replace('.', ',')]);
      });
    saveBlob(new Blob([toCsv(rows)], { type: 'text/csv;charset=utf-8' }), `historico-filamento-${today()}.csv`);
  };

  return (
    <div className="space-y-5">
      <PageHead
        title="Histórico"
        text="Tudo o que saiu dos seus carretéis. Apagou uma baixa errada? O filamento volta para o carretel."
        right={
          <Btn variant="soft" onClick={exportCsv} disabled={!state.logs.length}>
            <FileDown className="w-4 h-4" /> Exportar planilha
          </Btn>
        }
      />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <Stat icon={<Printer className="w-5 h-5 text-[#5b4bb5]" />} tint="#efebfb" label="Impressões (30 dias)" value={String(month.prints)} note={`${grams(month.grams)} usados`} />
        <Stat icon={<CalcIcon className="w-5 h-5 text-[#3f7a52]" />} tint="#e6f2ea" label="Gasto em material (30 dias)" value={brl(month.cost)} />
        <Stat icon={<RotateCcw className="w-5 h-5 text-[#c2412f]" />} tint="#fdebe7" label="Perdido em falhas" value={`${Math.round(month.failPct * 100)}%`} note={`${grams(month.fail)} nos últimos 30 dias`} />
        <Stat icon={<Database className="w-5 h-5 text-[#a76a06]" />} tint="#fdf3dc" label="Total desde o início" value={kg(all.grams)} note={brl(all.cost)} />
      </div>
      <div className="flex gap-2 overflow-x-auto pf-noscroll">
        {(
          [
            ['', 'Tudo'],
            ['impressao', 'Impressões'],
            ['falha', 'Falhas'],
            ['ajuste', 'Pesagens'],
          ] as const
        ).map(([k, l]) => (
          <Chip key={k} active={kind === k} onClick={() => setKind(k)}>
            {l}
          </Chip>
        ))}
      </div>
      {!groups.length && (
        <Card className="p-10 text-center">
          <p className="text-[13.5px] text-[#8a8278]">Nenhuma baixa registrada ainda.</p>
          <Btn className="mt-4" onClick={() => a.use()} disabled={!state.spools.length}>
            Dar a primeira baixa
          </Btn>
        </Card>
      )}
      {groups.map(([k, ls]) => {
        const g = ls.reduce((x, l) => x + Math.max(0, l.grams), 0);
        const c = ls.reduce((x, l) => x + Math.max(0, l.cost), 0);
        return (
          <Card key={k} className="overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 bg-[#faf7f2] border-b border-[#f1ece3]">
              <h3 className="pf-serif text-[19px] text-[#23201c]">{monthLabel(k)}</h3>
              <span className="text-[12.5px] text-[#6f685f] font-semibold">
                {grams(g)} • {brl(c)}
              </span>
            </div>
            <div className="divide-y divide-[#f1ece3]">
              {ls.map((l) => {
                const s = byId.get(l.spoolId);
                return (
                  <div key={l.id} className="flex items-center gap-3 px-4 sm:px-5 py-3">
                    {s ? <SpoolSvg color={s.colorHex} level={s.remaining / s.weightTotal} finish={s.finish} size={40} /> : <span className="w-10 h-10 rounded-full bg-[#eee]" />}
                    <div className="flex-1 min-w-0">
                      <div className="text-[13.5px] font-semibold text-[#23201c] truncate flex items-center gap-2">
                        {l.job || (l.kind === 'ajuste' ? 'Ajuste por pesagem' : 'Impressão')}
                        {l.kind === 'falha' && <Badge tone="coral">Falha</Badge>}
                        {l.kind === 'ajuste' && <Badge>Pesagem</Badge>}
                      </div>
                      <div className="text-[11.5px] text-[#9a9288] truncate">
                        {dt(l.date)} • {s ? spoolLabel(s) : 'Carretel removido'}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className={cx('text-[13.5px] font-bold', l.kind === 'falha' ? 'text-[#c2412f]' : 'text-[#23201c]')}>{l.grams >= 0 ? `-${grams(l.grams)}` : `+${grams(-l.grams)}`}</div>
                      <div className="text-[11px] text-[#9a9288]">{brl(Math.max(0, l.cost))}</div>
                    </div>
                    <IconBtn label="Apagar baixa" onClick={() => removeLog(l.id)}>
                      <Trash2 className="w-4 h-4" />
                    </IconBtn>
                  </div>
                );
              })}
            </div>
          </Card>
        );
      })}
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Compras                                                             */
/* ------------------------------------------------------------------ */

export const Shopping: React.FC<{ store: Store; a: Actions }> = ({ store, a }) => {
  const { state, commit, notify } = store;
  const [text, setText] = useState('');
  const t = state.settings.lowThreshold;
  const low = state.spools.filter((s) => statusOf(s, t) !== 'ok').sort((x, y) => x.remaining - y.remaining);
  const estimate = low.reduce((x, s) => x + s.price, 0);

  const addItem = (v: string) => {
    const tx = v.trim();
    if (!tx) return;
    commit((s) => ({ ...s, shopping: [...s.shopping, { id: Math.random().toString(36).slice(2), text: tx, done: false }] }), undefined, false);
    setText('');
  };
  const setItems = (fn: (l: ShopItem[]) => ShopItem[], msg?: string) => commit((s) => ({ ...s, shopping: fn(s.shopping) }), msg, !!msg);

  const message = () => {
    const lines = [
      `🧵 *Lista de compras de filamento*${state.settings.workshop ? ` — ${state.settings.workshop}` : ''}`,
      '',
      ...low.map((s) => `• ${s.material} ${s.colorName}${s.brand ? ` (${s.brand})` : ''} — ${kg(s.weightTotal)}`),
      ...state.shopping.filter((i) => !i.done).map((i) => `• ${i.text}`),
    ];
    if (estimate > 0) lines.push('', `Estimativa: ${brl(estimate)}`);
    return lines.join('\n');
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(message());
      notify('Lista copiada');
    } catch {
      notify('Não deu para copiar neste navegador');
    }
  };

  return (
    <div className="space-y-5">
      <PageHead title="Lista de compras" text={`Carretéis com menos de ${grams(t)} entram aqui sozinhos. Comprou? Toque em “Comprei” e ele já vai para o estoque.`} />
      <div className="grid lg:grid-cols-[1.4fr_1fr] gap-6 items-start">
        <Card className="p-5 sm:p-6">
          <SectionTitle title="Acabando" hint={low.length ? `${low.length} ${low.length === 1 ? 'item' : 'itens'}${estimate > 0 ? ` • estimativa ${brl(estimate)}` : ''}` : undefined} />
          <div className="space-y-2.5">
            {low.map((s) => (
              <div key={s.id} className="flex items-center gap-3 rounded-[20px] border border-[#f1ece3] p-2.5 pr-3">
                <SpoolSvg color={s.colorHex} level={s.remaining / s.weightTotal} finish={s.finish} size={52} />
                <div className="flex-1 min-w-0">
                  <div className="text-[13.5px] font-bold text-[#23201c] truncate">
                    {s.material} {s.colorName}
                  </div>
                  <div className="text-[11.5px] text-[#9a9288] truncate">
                    {s.brand || 'Sem marca'} • {s.remaining <= 0 ? 'acabou' : `restam ${grams(s.remaining)}`}
                    {s.price > 0 && ` • última compra ${brl(s.price)}`}
                  </div>
                </div>
                <Btn
                  size="sm"
                  variant="coral"
                  onClick={() =>
                    a.add({
                      brand: s.brand,
                      material: s.material,
                      colorName: s.colorName,
                      colorHex: s.colorHex,
                      finish: s.finish,
                      weightTotal: s.weightTotal,
                      remaining: s.weightTotal,
                      price: s.price,
                      tare: s.tare,
                      store: s.store,
                      location: s.location,
                      diameter: s.diameter,
                    })
                  }
                >
                  <Check className="w-4 h-4" /> Comprei
                </Btn>
              </div>
            ))}
            {!low.length && (
              <div className="text-center py-8">
                <ShoppingBag className="w-8 h-8 text-[#cfc6b8] mx-auto" />
                <p className="text-[13px] text-[#8a8278] mt-2">Nenhuma cor acabando. Estoque em dia! 🌿</p>
              </div>
            )}
          </div>
        </Card>

        <Card className="p-5 sm:p-6">
          <SectionTitle title="Outros itens" hint="Sílica, bicos, cola, mesa..." />
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              addItem(text);
            }}
          >
            <input className={inputCls} value={text} onChange={(e) => setText(e.target.value)} placeholder="Ex.: bico 0,4 mm" maxLength={80} aria-label="Novo item" />
            <Btn type="submit" className="w-11 px-0 shrink-0" aria-label="Adicionar item">
              <Plus className="w-4 h-4" />
            </Btn>
          </form>
          <div className="mt-3 space-y-1">
            {state.shopping.map((i) => (
              <div key={i.id} className="flex items-center gap-3 rounded-xl hover:bg-[#faf8f4] px-2 py-1.5">
                <button
                  type="button"
                  aria-label={i.done ? 'Desmarcar' : 'Marcar como comprado'}
                  onClick={() => setItems((l) => l.map((x) => (x.id === i.id ? { ...x, done: !x.done } : x)))}
                  className={cx('w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0', i.done ? 'bg-[#6a9d78] border-[#6a9d78] text-white' : 'border-[#d6cdbf]')}
                >
                  {i.done && <Check className="w-3.5 h-3.5" />}
                </button>
                <span className={cx('flex-1 text-[13.5px]', i.done ? 'line-through text-[#b3aba0]' : 'text-[#23201c]')}>{i.text}</span>
                <IconBtn label="Remover" onClick={() => setItems((l) => l.filter((x) => x.id !== i.id), 'Item removido')}>
                  <Trash2 className="w-4 h-4" />
                </IconBtn>
              </div>
            ))}
            {!state.shopping.length && <p className="text-[12.5px] text-[#9a9288] py-2">Nada por aqui.</p>}
          </div>
          {state.shopping.some((i) => i.done) && (
            <Btn variant="ghost" size="sm" className="mt-2" onClick={() => setItems((l) => l.filter((x) => !x.done), 'Itens comprados removidos')}>
              Limpar comprados
            </Btn>
          )}
          <div className="grid grid-cols-2 gap-2 mt-5 pt-4 border-t border-[#f1ece3]">
            <Btn variant="soft" onClick={copy} disabled={!low.length && !state.shopping.some((i) => !i.done)}>
              <Copy className="w-4 h-4" /> Copiar
            </Btn>
            <a
              href={`https://wa.me/?text=${encodeURIComponent(message())}`}
              target="_blank"
              rel="noopener noreferrer"
              className={cx(
                'inline-flex items-center justify-center gap-1.5 h-11 rounded-full text-[13.5px] font-semibold bg-[#25d366] text-white hover:bg-[#1ebe5a]',
                !low.length && !state.shopping.some((i) => !i.done) && 'opacity-40 pointer-events-none',
              )}
            >
              <MessageCircle className="w-4 h-4" /> WhatsApp
            </a>
          </div>
        </Card>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Etiquetas                                                           */
/* ------------------------------------------------------------------ */

const LabelPreview: React.FC<{ s: Spool; workshop: string }> = ({ s, workshop }) => {
  const m = materialOf(s.material);
  return (
    <div className="aspect-[63.5/38.1] w-full max-w-[340px] rounded-xl bg-white border border-[#e3dbcf] shadow-sm p-[4.7%] flex gap-[5%] text-[#23201c]">
      <div className="w-[23.6%] rounded-lg relative flex items-end justify-center pb-[6%] border border-black/5" style={{ background: s.colorHex }}>
        <span className="bg-white rounded px-1.5 py-0.5 text-[10px] font-bold">{s.material}</span>
      </div>
      <div className="flex-1 min-w-0 flex flex-col">
        <div className="text-[15px] font-bold leading-tight truncate">{s.colorName}</div>
        <div className="text-[9.5px] text-[#6f685f] truncate">{[s.brand, `${s.diameter} mm`].filter(Boolean).join(' • ')}</div>
        <div className="h-px bg-[#eee] my-1.5" />
        <div className="text-[9px] leading-[1.45]">
          <b>Bico</b> {m.nozzle}
          <br />
          <b>Mesa</b> {m.bed}
          <br />
          <b>Secar</b> {m.dry}
        </div>
        <div className="mt-auto text-[8px] text-[#9a9288] truncate">{[workshop, s.location].filter(Boolean).join(' • ') || 'Prime Filament'}</div>
      </div>
    </div>
  );
};

export const Labels: React.FC<{ store: Store }> = ({ store }) => {
  const { state, notify } = store;
  const [sel, setSel] = useState<Set<string>>(() => new Set(state.spools.filter((s) => s.remaining > 0).map((s) => s.id)));
  const [copies, setCopies] = useState(1);
  const [skip, setSkip] = useState(0);
  const [cut, setCut] = useState(true);
  const chosen = state.spools.filter((s) => sel.has(s.id));
  const total = chosen.length * copies;
  const sheets = Math.ceil((total + skip) / 21);
  const toggle = (id: string) =>
    setSel((p) => {
      const n = new Set(p);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  const download = () => {
    const blob = buildLabelsPdf(chosen, { workshop: state.settings.workshop, copies, skip, cutLines: cut });
    saveBlob(blob, `etiquetas-filamento-${today()}.pdf`);
    notify('PDF das etiquetas baixado');
  };

  return (
    <div className="space-y-5">
      <PageHead title="Etiquetas" text="Etiquetas bonitas para colar no carretel e na caixa: cor, material, temperaturas e data de abertura. Imprima em casa ou na papelaria." />
      <div className="grid lg:grid-cols-[1fr_380px] gap-6 items-start">
        <Card className="p-5 sm:p-6">
          <SectionTitle
            title="Escolha os carretéis"
            hint={`${chosen.length} selecionados`}
            right={
              <div className="flex gap-1">
                <Btn variant="ghost" size="sm" onClick={() => setSel(new Set(state.spools.map((s) => s.id)))}>
                  Todos
                </Btn>
                <Btn variant="ghost" size="sm" onClick={() => setSel(new Set())}>
                  Nenhum
                </Btn>
              </div>
            }
          />
          <div className="grid sm:grid-cols-2 gap-2">
            {state.spools.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => toggle(s.id)}
                className={cx('flex items-center gap-3 rounded-[18px] border p-2 pr-3 text-left transition', sel.has(s.id) ? 'border-[#23201c] bg-[#faf8f4]' : 'border-[#ece5da] bg-white hover:border-[#cfc6b8]')}
              >
                <SpoolSvg color={s.colorHex} level={s.remaining / s.weightTotal} finish={s.finish} size={42} />
                <span className="flex-1 min-w-0">
                  <span className="block text-[13px] font-semibold text-[#23201c] truncate">{s.colorName}</span>
                  <span className="block text-[11.5px] text-[#9a9288] truncate">
                    {s.material} • {s.brand || 'Sem marca'}
                  </span>
                </span>
                <span className={cx('w-5 h-5 rounded-md border-2 flex items-center justify-center', sel.has(s.id) ? 'bg-[#23201c] border-[#23201c] text-white' : 'border-[#d6cdbf]')}>
                  {sel.has(s.id) && <Check className="w-3.5 h-3.5" />}
                </span>
              </button>
            ))}
            {!state.spools.length && <p className="text-[13px] text-[#9a9288]">Cadastre carretéis para gerar etiquetas.</p>}
          </div>
        </Card>
        <div className="space-y-4 lg:sticky lg:top-6">
          <div className="rounded-[26px] p-5 bg-[#f1ebe1]">
            <div className="text-[12px] font-semibold text-[#8a8278] mb-3">Prévia</div>
            {chosen[0] ? <LabelPreview s={chosen[0]} workshop={state.settings.workshop} /> : <p className="text-[12.5px] text-[#9a9288]">Selecione um carretel.</p>}
          </div>
          <Card className="p-5 space-y-4">
            <Field label="Cópias de cada">
              <div className="flex gap-2">
                {[1, 2, 3].map((c) => (
                  <Chip key={c} active={copies === c} onClick={() => setCopies(c)}>
                    {c}x
                  </Chip>
                ))}
              </div>
            </Field>
            <Field label="Começar na etiqueta nº" hint="Folha adesiva já usada? Pule as que faltam.">
              <select className={inputCls} value={skip} onChange={(e) => setSkip(Number(e.target.value))}>
                {Array.from({ length: 21 }, (_, i) => (
                  <option key={i} value={i}>
                    {i + 1}
                  </option>
                ))}
              </select>
            </Field>
            <label className="flex items-center gap-2 text-[13px] text-[#4a443d]">
              <input type="checkbox" checked={cut} onChange={(e) => setCut(e.target.checked)} className="w-4 h-4 accent-[#23201c]" />
              Linhas de corte (para papel comum)
            </label>
            <Btn className="w-full" onClick={download} disabled={!chosen.length}>
              <Download className="w-4 h-4" /> Baixar PDF ({total} {total === 1 ? 'etiqueta' : 'etiquetas'})
            </Btn>
            <p className="text-[11.5px] text-[#9a9288] leading-relaxed flex gap-2">
              <Info className="w-4 h-4 shrink-0" />
              <span>
                Folha A4 com 21 etiquetas de {String(LABEL.w).replace('.', ',')} x {String(LABEL.h).replace('.', ',')} mm ({sheets} {sheets === 1 ? 'folha' : 'folhas'}). Use papel adesivo A4 ou papel comum e
                fita. Sem impressora? Mande o PDF para qualquer papelaria. Imprima em “Tamanho real / 100%”.
              </span>
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Calculadora                                                         */
/* ------------------------------------------------------------------ */

export const Calculator: React.FC<{ store: Store; a: Actions }> = ({ store, a }) => {
  const { state } = store;
  const avail = state.spools.filter((s) => s.remaining > 0);
  const [id, setId] = useState(avail[0]?.id || '');
  const [pk, setPk] = useState('110');
  const [g, setG] = useState('50');
  const [h, setH] = useState('3');
  const [w, setW] = useState('150');
  const [kwh, setKwh] = useState('0,95');
  const [fail, setFail] = useState('10');
  const [extra, setExtra] = useState('0');
  const [margin, setMargin] = useState('150');
  const p = (v: string) => {
    const x = parseFloat(v.replace(',', '.'));
    return Number.isFinite(x) ? x : 0;
  };
  const s = state.spools.find((x) => x.id === id);
  const perG = s && s.price > 0 ? pricePerGram(s) : p(pk) / 1000;
  const mat = perG * p(g);
  const energy = (p(w) / 1000) * p(h) * p(kwh);
  const base = (mat + energy) * (1 + p(fail) / 100) + p(extra);
  const price = base * (1 + p(margin) / 100);
  const rows: Array<[string, number]> = [
    ['Filamento', mat],
    ['Energia', energy],
    ['Margem para falhas', (mat + energy) * (p(fail) / 100)],
    ['Embalagem e extras', p(extra)],
  ];

  return (
    <div className="space-y-5">
      <PageHead title="Calculadora de preço" text="Descubra quanto custa cada peça e quanto cobrar, usando o preço real do seu filamento." />
      <div className="grid lg:grid-cols-[1fr_380px] gap-6 items-start">
        <Card className="p-5 sm:p-6 space-y-5">
          <Field label="Filamento">
            <select className={inputCls} value={id} onChange={(e) => setId(e.target.value)}>
              {avail.map((x) => (
                <option key={x.id} value={x.id}>
                  {spoolLabel(x)} {x.price > 0 ? `— ${brl(pricePerGram(x) * 1000)}/kg` : ''}
                </option>
              ))}
              <option value="">Outro (digitar preço por kg)</option>
            </select>
          </Field>
          {(!s || s.price <= 0) && (
            <Field label="Preço do filamento por kg (R$)">
              <input className={inputCls} inputMode="decimal" value={pk} onChange={(e) => setPk(e.target.value)} />
            </Field>
          )}
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Peso da peça (g)" hint="Aparece no fatiador">
              <input className={inputCls} inputMode="decimal" value={g} onChange={(e) => setG(e.target.value)} />
            </Field>
            <Field label="Tempo de impressão (horas)">
              <input className={inputCls} inputMode="decimal" value={h} onChange={(e) => setH(e.target.value)} />
            </Field>
            <Field label="Consumo da impressora (W)" hint="Média: 120 a 200 W">
              <input className={inputCls} inputMode="decimal" value={w} onChange={(e) => setW(e.target.value)} />
            </Field>
            <Field label="Preço da energia (R$ por kWh)" hint="Veja na sua conta de luz">
              <input className={inputCls} inputMode="decimal" value={kwh} onChange={(e) => setKwh(e.target.value)} />
            </Field>
            <Field label="Margem para falhas (%)">
              <input className={inputCls} inputMode="decimal" value={fail} onChange={(e) => setFail(e.target.value)} />
            </Field>
            <Field label="Embalagem e extras (R$)">
              <input className={inputCls} inputMode="decimal" value={extra} onChange={(e) => setExtra(e.target.value)} />
            </Field>
          </div>
          <Field label={`Lucro sobre o custo: ${p(margin)}%`}>
            <input type="range" min={0} max={400} step={10} value={p(margin)} onChange={(e) => setMargin(e.target.value)} className="w-full pf-range" />
          </Field>
        </Card>
        <div className="pf-card rounded-[26px] p-6 lg:sticky lg:top-6 bg-[#23201c] text-white">
          <div className="text-[12px] font-semibold text-white/60">Preço sugerido</div>
          <div className="pf-serif text-[46px] leading-none mt-1">{brl(price)}</div>
          <div className="text-[12.5px] text-white/60 mt-2">
            Custo {brl(base)} • lucro <b className="text-[#9ad3bc]">{brl(price - base)}</b>
          </div>
          <div className="mt-5 space-y-2.5">
            {rows.map(([k, v]) => (
              <div key={k} className="flex justify-between text-[13px]">
                <span className="text-white/70">{k}</span>
                <span className="font-semibold">{brl(v)}</span>
              </div>
            ))}
          </div>
          {s && (
            <Btn variant="soft" className="w-full mt-6" onClick={() => a.use(s.id)}>
              Dar baixa de {grams(p(g))} neste carretel
            </Btn>
          )}
        </div>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Guia                                                                */
/* ------------------------------------------------------------------ */

export const Guide: React.FC = () => (
  <div className="space-y-6">
    <PageHead title="Guia de materiais" text="Temperaturas de referência e cuidados para cada tipo de filamento. Sempre confira o rótulo da sua marca." />
    <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
      {MATERIALS.filter((m) => m.id !== 'Outro').map((m) => (
        <Card key={m.id} className="p-5">
          <div className="flex items-center gap-3">
            <span className="w-11 h-11 rounded-2xl flex items-center justify-center text-white text-[13px] font-bold" style={{ background: m.color }}>
              {m.label.slice(0, 4)}
            </span>
            <h3 className="pf-serif text-[22px] text-[#23201c]">{m.label}</h3>
          </div>
          <div className="grid grid-cols-3 gap-2 mt-4">
            {[
              ['Bico', m.nozzle],
              ['Mesa', m.bed],
              ['Secar', m.dry.replace(' por ', '\n')],
            ].map(([k, v]) => (
              <div key={k} className="rounded-xl bg-[#faf8f4] p-2 text-center">
                <div className="text-[10.5px] text-[#9a9288] font-semibold">{k}</div>
                <div className="text-[12px] font-semibold text-[#23201c] leading-tight whitespace-pre-line">{v}</div>
              </div>
            ))}
          </div>
          <p className="text-[12.5px] text-[#6f685f] mt-3 leading-relaxed">{m.tip}</p>
        </Card>
      ))}
    </div>
    <Card className="overflow-hidden">
      <div className="grid md:grid-cols-[1fr_300px] items-center">
        <div className="p-6 sm:p-8 space-y-4">
          <h2 className="pf-serif text-[26px] text-[#23201c]">Como guardar o filamento</h2>
          {[
            [Droplets, 'Umidade é o maior inimigo', 'Filamento úmido estala no bico, faz fiapos e deixa a peça fraca. Guarde em caixa fechada com sílica gel.'],
            [Wind, 'Feche depois de usar', 'Prenda a ponta no furo do carretel e coloque de volta no saco com o fecho. Isso evita nós e umidade.'],
            [Sun, 'Longe do sol e do calor', 'O sol desbota as cores e o calor amolece o PLA. Prefira armário fechado.'],
            [Thermometer, 'Secou? Imprima logo', 'Use secador de filamento ou forno bem baixo (com termômetro). Abaixo de 20% de umidade é o ideal.'],
          ].map(([Icon, t, d]) => {
            const I = Icon as typeof Droplets;
            return (
              <div key={t as string} className="flex gap-3">
                <span className="w-9 h-9 rounded-xl bg-[#e4f1ea] flex items-center justify-center shrink-0">
                  <I className="w-4 h-4 text-[#3f7a52]" />
                </span>
                <div>
                  <div className="text-[14px] font-bold text-[#23201c]">{t as string}</div>
                  <div className="text-[13px] text-[#6f685f]">{d as string}</div>
                </div>
              </div>
            );
          })}
        </div>
        <div className="bg-[#f3f8f5] h-full flex items-center justify-center p-6">
          <DryBoxScene className="w-full max-w-[280px]" />
        </div>
      </div>
    </Card>
    <Card className="p-6 sm:p-8">
      <h2 className="pf-serif text-[26px] text-[#23201c]">Dar baixa pesando o carretel</h2>
      <p className="text-[13.5px] text-[#6f685f] mt-2 max-w-3xl">
        O jeito mais preciso de saber quanto sobrou: pese o carretel numa balança de cozinha e use “Pesar na balança”. O app desconta o peso do carretel vazio (a “tara”). Para descobrir a
        tara da sua marca, pese um carretel vazio uma vez e anote no cadastro.
      </p>
      <div className="grid sm:grid-cols-3 gap-3 mt-4">
        {[
          ['Carretel de plástico', '190 – 250 g'],
          ['Carretel de papelão', '130 – 180 g'],
          ['Refil sem carretel', '0 g'],
        ].map(([k, v]) => (
          <div key={k} className="rounded-2xl bg-[#faf8f4] p-4">
            <div className="text-[12px] text-[#8a8278] font-semibold">{k}</div>
            <div className="text-[18px] font-bold text-[#23201c]">{v}</div>
          </div>
        ))}
      </div>
    </Card>
  </div>
);

/* ------------------------------------------------------------------ */
/* Ajustes                                                             */
/* ------------------------------------------------------------------ */

export const SettingsView: React.FC<{ store: Store; a: Actions }> = ({ store, a }) => {
  const { state, commit, notify } = store;
  const file = useRef<HTMLInputElement>(null);
  const set = (p: Partial<FilamentState['settings']>) => commit((s) => ({ ...s, settings: { ...s.settings, ...p } }), undefined, false);

  const backup = () => {
    const now = new Date().toISOString();
    const data = { ...state, settings: { ...state.settings, lastBackup: now } };
    saveBlob(new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' }), `prime-filament-backup-${today()}.json`);
    set({ lastBackup: now });
    notify('Backup baixado. Guarde no Google Drive ou WhatsApp.');
  };
  const restore = async (f: File) => {
    try {
      const data = normalize(JSON.parse(await f.text()));
      if (!data) throw new Error('arquivo');
      commit(() => data, `Backup restaurado: ${data.spools.length} carretéis`);
    } catch {
      notify('Esse arquivo não é um backup do Prime Filament');
    }
  };
  const stockCsv = () => {
    const rows: Array<Array<string | number>> = [['Material', 'Cor', 'Acabamento', 'Marca', 'Restante (g)', 'Total (g)', 'Preço (R$)', 'R$/kg', 'Local', 'Compra', 'Aberto em', 'Loja', 'Anotações']];
    state.spools.forEach((s) =>
      rows.push([s.material, s.colorName, s.finish, s.brand, Math.round(s.remaining), s.weightTotal, s.price.toFixed(2).replace('.', ','), (pricePerGram(s) * 1000).toFixed(2).replace('.', ','), s.location, s.purchaseDate, s.openedDate, s.store, s.notes]),
    );
    saveBlob(new Blob([toCsv(rows)], { type: 'text/csv;charset=utf-8' }), `estoque-filamento-${today()}.csv`);
  };

  return (
    <div className="space-y-5 max-w-3xl">
      <PageHead title="Ajustes" text="Personalize o app e cuide dos seus dados." />
      <Card className="p-5 sm:p-6 space-y-5">
        <Field label="Nome do seu ateliê" hint="Aparece no painel e nas etiquetas">
          <input className={inputCls} value={state.settings.workshop} onChange={(e) => set({ workshop: e.target.value.slice(0, 40) })} placeholder="Ex.: Ateliê 3D da Ana" />
        </Field>
        <Field label="Avisar quando um carretel tiver menos de">
          <div className="flex flex-wrap gap-2">
            {[100, 150, 200, 300, 500].map((v) => (
              <Chip key={v} active={state.settings.lowThreshold === v} onClick={() => set({ lowThreshold: v })}>
                {v} g
              </Chip>
            ))}
          </div>
        </Field>
      </Card>

      <Card className="p-5 sm:p-6">
        <SectionTitle title="Backup" hint={state.settings.lastBackup ? `Último backup: ${dt(state.settings.lastBackup)}` : 'Você ainda não fez nenhum backup'} />
        <p className="text-[13px] text-[#6f685f] mb-4">
          Seus dados ficam salvos neste navegador. Se limpar o navegador ou trocar de celular, use o backup para trazer tudo de volta. Para usar no celular e no computador, baixe o backup em um
          e restaure no outro.
        </p>
        <div className="flex flex-wrap gap-2">
          <Btn onClick={backup}>
            <Download className="w-4 h-4" /> Baixar backup
          </Btn>
          <Btn variant="soft" onClick={() => file.current?.click()}>
            <Upload className="w-4 h-4" /> Restaurar backup
          </Btn>
          <Btn variant="soft" onClick={stockCsv} disabled={!state.spools.length}>
            <FileDown className="w-4 h-4" /> Estoque em planilha
          </Btn>
          <input
            ref={file}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) restore(f);
              e.target.value = '';
            }}
          />
        </div>
      </Card>

      <Card className="p-5 sm:p-6">
        <SectionTitle title="Dados" />
        <div className="flex flex-wrap gap-2">
          <Btn variant="soft" onClick={a.loadSample}>
            <Database className="w-4 h-4" /> Carregar dados de exemplo
          </Btn>
          <Btn
            variant="danger"
            onClick={() => {
              if (window.confirm('Apagar todos os carretéis, baixas e a lista de compras deste aparelho?')) {
                commit((s) => ({ ...s, spools: [], logs: [], shopping: [] }), 'Tudo apagado');
              }
            }}
            disabled={!state.spools.length && !state.logs.length}
          >
            <Trash2 className="w-4 h-4" /> Apagar tudo
          </Btn>
        </div>
        <p className="text-[11.5px] text-[#9a9288] mt-3">Ao apagar ou carregar o exemplo, aparece um botão “Desfazer” por alguns segundos.</p>
      </Card>
    </div>
  );
};
