import React, { useEffect, useMemo, useState } from 'react';
import { Minus, Plus, Scale, Ruler, Check } from 'lucide-react';
import { BRAND_SUGGESTIONS, COLOR_PRESETS, FINISHES, MATERIALS, brl, grams, kg, newSpool, pricePerGram, today, type LogKind, type Spool } from './data';
import Spool3 from './Spool';
import { Btn, Chip, Field, Modal, inputCls, cx } from './ui';
import { spoolLabel } from './stats';

const n = (v: string) => {
  const x = parseFloat(v.replace(',', '.'));
  return Number.isFinite(x) ? x : 0;
};
const numStr = (v: number) => (v ? String(v).replace('.', ',') : '');

/* ------------------------------------------------------------------ */
/* Adicionar / editar carretel                                         */
/* ------------------------------------------------------------------ */

export const SpoolForm: React.FC<{
  open: boolean;
  initial: Spool | null;
  isNew: boolean;
  brands: string[];
  locations: string[];
  onClose: () => void;
  onSave: (s: Spool, qty: number) => void;
}> = ({ open, initial, isNew, brands, locations, onClose, onSave }) => {
  const [s, setS] = useState<Spool>(() => initial || newSpool());
  const [qty, setQty] = useState(1);
  const [price, setPrice] = useState('');
  const [remainingStr, setRemainingStr] = useState('');
  const [customW, setCustomW] = useState('');

  useEffect(() => {
    if (!open) return;
    const base = initial || newSpool();
    setS(base);
    setQty(1);
    setPrice(numStr(base.price));
    setRemainingStr(String(Math.round(base.remaining)));
    setCustomW([250, 500, 750, 1000, 2000, 3000].includes(base.weightTotal) ? '' : String(base.weightTotal));
  }, [open, initial]);

  const up = (p: Partial<Spool>) => setS((x) => ({ ...x, ...p }));
  const setWeight = (w: number) => {
    const cur = n(remainingStr || '0');
    const rem = cur >= s.weightTotal ? w : Math.min(cur, w);
    up({ weightTotal: w, remaining: rem });
    setRemainingStr(String(Math.round(rem)));
  };
  const allBrands = useMemo(() => [...new Set([...brands, ...BRAND_SUGGESTIONS])], [brands]);
  const lv = s.weightTotal > 0 ? s.remaining / s.weightTotal : 0;

  const save = () => {
    const rem = Math.max(0, Math.min(n(remainingStr || '0'), 100000));
    onSave(
      {
        ...s,
        price: n(price),
        remaining: rem,
        colorName: s.colorName.trim() || 'Sem nome',
        brand: s.brand.trim(),
        opened: s.opened || rem < s.weightTotal,
        openedDate: s.opened || rem < s.weightTotal ? s.openedDate || today() : '',
      },
      isNew ? qty : 1,
    );
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      wide
      title={isNew ? 'Novo carretel' : 'Editar carretel'}
      subtitle={isNew ? 'Preencha o básico. O resto é opcional.' : spoolLabel(s)}
      footer={
        <>
          <Btn variant="ghost" onClick={onClose}>
            Cancelar
          </Btn>
          <Btn onClick={save}>
            <Check className="w-4 h-4" /> {isNew ? (qty > 1 ? `Salvar ${qty} carretéis` : 'Salvar carretel') : 'Salvar alterações'}
          </Btn>
        </>
      }
    >
      <div className="grid md:grid-cols-[220px_1fr] gap-6">
        {/* pré-visualização */}
        <div className="md:sticky md:top-0 self-start">
          <div className="rounded-[24px] p-4 flex flex-col items-center" style={{ background: `linear-gradient(160deg, ${s.colorHex}26, #fff 70%)` }}>
            <Spool3 color={s.colorHex} level={lv} finish={s.finish} size={170} />
            <div className="mt-2 text-center">
              <div className="pf-serif text-[20px] text-[#23201c] leading-tight">{s.colorName || 'Sem nome'}</div>
              <div className="text-[12px] text-[#8a8278]">
                {s.material} • {s.brand || 'Marca'} • {kg(s.weightTotal)}
              </div>
            </div>
          </div>
          {isNew && (
            <div className="mt-4 rounded-[20px] bg-white border border-[#ece5da] p-3">
              <div className="text-[12px] font-semibold text-[#5d564d] mb-2">Comprou mais de um igual?</div>
              <div className="flex items-center justify-between">
                <button type="button" aria-label="Menos" className="w-10 h-10 rounded-full bg-[#f3eee6] flex items-center justify-center" onClick={() => setQty((q) => Math.max(1, q - 1))}>
                  <Minus className="w-4 h-4" />
                </button>
                <span className="text-[22px] font-bold">{qty}</span>
                <button type="button" aria-label="Mais" className="w-10 h-10 rounded-full bg-[#f3eee6] flex items-center justify-center" onClick={() => setQty((q) => Math.min(50, q + 1))}>
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="space-y-5">
          <Field label="Material">
            <div className="flex flex-wrap gap-2">
              {MATERIALS.map((m) => (
                <Chip key={m.id} active={s.material === m.id} onClick={() => up({ material: m.id })} color={m.color}>
                  {m.label}
                </Chip>
              ))}
            </div>
          </Field>

          <div>
            <span className="block text-[12px] font-semibold text-[#5d564d] mb-1.5">Cor</span>
            <div className="grid grid-cols-8 sm:grid-cols-12 gap-2">
              {COLOR_PRESETS.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  title={c.name}
                  aria-label={c.name}
                  onClick={() => up({ colorHex: c.hex, colorName: c.name })}
                  className={cx(
                    'aspect-square rounded-full border transition',
                    s.colorHex.toLowerCase() === c.hex ? 'ring-2 ring-offset-2 ring-[#23201c] border-transparent' : 'border-black/10 hover:scale-110',
                  )}
                  style={{ background: c.hex }}
                />
              ))}
            </div>
            <div className="mt-3 grid grid-cols-[52px_1fr] gap-2">
              <label className="relative h-11 rounded-2xl border border-[#e8e1d5] overflow-hidden cursor-pointer" title="Escolher outra cor" style={{ background: s.colorHex }}>
                <input type="color" value={s.colorHex} onChange={(e) => up({ colorHex: e.target.value })} className="absolute inset-0 opacity-0 cursor-pointer" aria-label="Escolher outra cor" />
              </label>
              <input className={inputCls} value={s.colorName} onChange={(e) => up({ colorName: e.target.value })} placeholder="Nome da cor (ex.: Azul Royal)" maxLength={40} />
            </div>
          </div>

          <Field label="Acabamento">
            <div className="flex flex-wrap gap-2">
              {FINISHES.map((f) => (
                <Chip key={f.id} active={s.finish === f.id} onClick={() => up({ finish: f.id })}>
                  {f.label}
                </Chip>
              ))}
            </div>
          </Field>

          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Marca">
              <input className={inputCls} list="pf-brands" value={s.brand} onChange={(e) => up({ brand: e.target.value })} placeholder="Ex.: 3D Lab" maxLength={40} />
              <datalist id="pf-brands">
                {allBrands.map((b) => (
                  <option key={b} value={b} />
                ))}
              </datalist>
            </Field>
            <Field label="Preço pago (R$)" hint={n(price) > 0 ? `${brl(n(price) / (s.weightTotal / 1000))} por kg` : 'Usado para calcular o custo das peças'}>
              <input className={inputCls} inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="109,90" />
            </Field>
          </div>

          <Field label="Peso do filamento (sem o carretel)">
            <div className="flex flex-wrap gap-2">
              {[250, 500, 750, 1000, 2000, 3000].map((w) => (
                <Chip
                  key={w}
                  active={!customW && s.weightTotal === w}
                  onClick={() => {
                    setCustomW('');
                    setWeight(w);
                  }}
                >
                  {w >= 1000 ? `${w / 1000} kg` : `${w} g`}
                </Chip>
              ))}
              <input
                className={cx(inputCls, 'h-9 w-28 rounded-full text-[12.5px]')}
                inputMode="numeric"
                placeholder="Outro (g)"
                value={customW}
                onChange={(e) => {
                  setCustomW(e.target.value);
                  const w = Math.round(n(e.target.value));
                  if (w > 0) setWeight(w);
                }}
              />
            </div>
          </Field>

          <Field label="Quanto ainda tem (g)" hint="Novo e lacrado? Deixe cheio. Já usado? Coloque quanto sobrou ou pese depois.">
            <div className="flex items-center gap-3">
              <input
                type="range"
                min={0}
                max={s.weightTotal}
                step={5}
                value={Math.min(n(remainingStr || '0'), s.weightTotal)}
                onChange={(e) => {
                  setRemainingStr(e.target.value);
                  up({ remaining: Number(e.target.value) });
                }}
                className="flex-1 pf-range"
                aria-label="Quanto ainda tem"
              />
              <input
                className={cx(inputCls, 'w-24 text-center')}
                inputMode="numeric"
                value={remainingStr}
                onChange={(e) => {
                  setRemainingStr(e.target.value);
                  up({ remaining: n(e.target.value) });
                }}
                aria-label="Gramas restantes"
              />
            </div>
          </Field>

          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Onde fica guardado">
              <input className={inputCls} list="pf-locs" value={s.location} onChange={(e) => up({ location: e.target.value })} placeholder="Ex.: Caixa seca 1" maxLength={40} />
              <datalist id="pf-locs">
                {locations.map((b) => (
                  <option key={b} value={b} />
                ))}
              </datalist>
            </Field>
            <Field label="Loja">
              <input className={inputCls} value={s.store} onChange={(e) => up({ store: e.target.value })} placeholder="Ex.: Mercado Livre" maxLength={40} />
            </Field>
            <Field label="Data da compra">
              <input type="date" className={inputCls} value={s.purchaseDate} onChange={(e) => up({ purchaseDate: e.target.value })} />
            </Field>
            <Field label="Situação">
              <div className="flex gap-2">
                <Chip active={!s.opened} onClick={() => up({ opened: false, openedDate: '' })}>
                  Lacrado
                </Chip>
                <Chip active={s.opened} onClick={() => up({ opened: true, openedDate: s.openedDate || today() })}>
                  Aberto
                </Chip>
              </div>
            </Field>
            {s.opened && (
              <Field label="Aberto em">
                <input type="date" className={inputCls} value={s.openedDate} onChange={(e) => up({ openedDate: e.target.value })} />
              </Field>
            )}
            <Field label="Peso do carretel vazio (g)" hint="Para dar baixa pesando na balança. Plástico: ~200 g. Papelão: ~150 g.">
              <input className={inputCls} inputMode="numeric" value={s.tare ? String(s.tare) : ''} onChange={(e) => up({ tare: Math.round(n(e.target.value)) })} placeholder="200" />
            </Field>
            <Field label="Diâmetro">
              <div className="flex gap-2">
                {[1.75, 2.85].map((d) => (
                  <Chip key={d} active={s.diameter === d} onClick={() => up({ diameter: d })}>
                    {String(d).replace('.', ',')} mm
                  </Chip>
                ))}
              </div>
            </Field>
          </div>

          <Field label="Anotações">
            <textarea className={cx(inputCls, 'h-20 py-2.5 resize-none')} value={s.notes} onChange={(e) => up({ notes: e.target.value })} placeholder="Ex.: imprime melhor a 215 °C, ótimo para chaveiros" maxLength={300} />
          </Field>
        </div>
      </div>
    </Modal>
  );
};

/* ------------------------------------------------------------------ */
/* Dar baixa                                                           */
/* ------------------------------------------------------------------ */

export const UseForm: React.FC<{
  open: boolean;
  spools: Spool[];
  spoolId: string | null;
  mode?: 'gramas' | 'balanca';
  onClose: () => void;
  onUse: (spoolId: string, grams: number, kind: LogKind, job: string) => void;
  onWeigh: (spoolId: string, newRemaining: number) => void;
}> = ({ open, spools, spoolId, mode: initialMode = 'gramas', onClose, onUse, onWeigh }) => {
  const available = spools.filter((s) => s.remaining > 0 || s.id === spoolId);
  const [id, setId] = useState('');
  const [mode, setMode] = useState<'gramas' | 'balanca'>('gramas');
  const [g, setG] = useState('');
  const [scale, setScale] = useState('');
  const [kind, setKind] = useState<LogKind>('impressao');
  const [job, setJob] = useState('');

  useEffect(() => {
    if (!open) return;
    setId(spoolId || available[0]?.id || '');
    setMode(initialMode);
    setG('');
    setScale('');
    setKind('impressao');
    setJob('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, spoolId, initialMode]);

  const s = spools.find((x) => x.id === id);
  const gramsUsed = n(g);
  const after = s ? Math.max(0, s.remaining - gramsUsed) : 0;
  const weighed = s ? Math.max(0, Math.round(n(scale) - s.tare)) : 0;
  const tooMuch = !!s && gramsUsed > s.remaining;

  const submit = () => {
    if (!s) return;
    if (mode === 'gramas') onUse(s.id, Math.min(gramsUsed, s.remaining), kind, job.trim());
    else onWeigh(s.id, weighed);
  };
  const valid = !!s && (mode === 'gramas' ? gramsUsed > 0 : n(scale) > 0);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Dar baixa"
      subtitle="Registre o filamento que saiu do carretel"
      footer={
        <>
          <Btn variant="ghost" onClick={onClose}>
            Cancelar
          </Btn>
          <Btn onClick={submit} disabled={!valid}>
            <Check className="w-4 h-4" /> Confirmar
          </Btn>
        </>
      }
    >
      {!s ? (
        <p className="text-[13px] text-[#8a8278] py-6 text-center">Cadastre um carretel primeiro.</p>
      ) : (
        <div className="space-y-5">
          <Field label="Carretel">
            <div className="flex items-center gap-3 rounded-[20px] bg-white border border-[#ece5da] p-2 pr-3">
              <Spool3 color={s.colorHex} level={s.remaining / s.weightTotal} finish={s.finish} size={56} />
              <select className="flex-1 min-w-0 bg-transparent text-[14px] font-semibold text-[#23201c] outline-none" value={id} onChange={(e) => setId(e.target.value)}>
                {available.map((x) => (
                  <option key={x.id} value={x.id}>
                    {spoolLabel(x)} — {grams(x.remaining)}
                  </option>
                ))}
              </select>
            </div>
          </Field>

          <div className="grid grid-cols-2 gap-1 p-1 rounded-full bg-[#f1ece3]">
            {(
              [
                ['gramas', 'Pelo fatiador', Ruler],
                ['balanca', 'Pesar na balança', Scale],
              ] as const
            ).map(([k, label, Icon]) => (
              <button
                key={k}
                type="button"
                onClick={() => setMode(k)}
                className={cx('h-10 rounded-full text-[12.5px] font-semibold flex items-center justify-center gap-1.5 transition', mode === k ? 'bg-white shadow text-[#23201c]' : 'text-[#7a736a]')}
              >
                <Icon className="w-4 h-4" /> {label}
              </button>
            ))}
          </div>

          {mode === 'gramas' ? (
            <>
              <Field label="Quantos gramas a impressão usou?" hint="O fatiador (Cura, Orca, Bambu Studio...) mostra esse número antes de imprimir.">
                <div className="relative">
                  <input className={cx(inputCls, 'h-14 text-[22px] font-bold pr-10')} inputMode="decimal" autoFocus value={g} onChange={(e) => setG(e.target.value)} placeholder="0" />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[#9a9288] font-semibold">g</span>
                </div>
              </Field>
              <div className="flex flex-wrap gap-2">
                {[5, 10, 25, 50, 100, 250].map((v) => (
                  <Chip key={v} onClick={() => setG(String(n(g) + v))}>
                    +{v} g
                  </Chip>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Chip active={kind === 'impressao'} onClick={() => setKind('impressao')} className="justify-center h-11">
                  ✓ Impressão
                </Chip>
                <Chip active={kind === 'falha'} onClick={() => setKind('falha')} className="justify-center h-11">
                  ✕ Falhou
                </Chip>
              </div>
              <Field label={kind === 'falha' ? 'O que aconteceu? (opcional)' : 'O que você imprimiu? (opcional)'}>
                <input className={inputCls} value={job} onChange={(e) => setJob(e.target.value)} placeholder={kind === 'falha' ? 'Ex.: descolou da mesa' : 'Ex.: 20 chaveiros da Maria'} maxLength={60} />
              </Field>
              <div className={cx('rounded-[20px] p-4 grid grid-cols-2 gap-3', tooMuch ? 'bg-[#fdebe7]' : 'bg-[#f3eee6]')}>
                <div>
                  <div className="text-[11.5px] text-[#8a8278] font-semibold">Custo de material</div>
                  <div className="text-[20px] font-bold text-[#23201c]">{brl(Math.min(gramsUsed, s.remaining) * pricePerGram(s))}</div>
                </div>
                <div>
                  <div className="text-[11.5px] text-[#8a8278] font-semibold">Vai sobrar</div>
                  <div className="text-[20px] font-bold text-[#23201c]">{grams(after)}</div>
                </div>
                {tooMuch && <div className="col-span-2 text-[12px] text-[#c2412f] font-semibold">Esse carretel só tem {grams(s.remaining)}. Vamos zerar ele.</div>}
              </div>
            </>
          ) : (
            <>
              <Field label="Quanto o carretel pesa agora na balança?" hint={`Vamos descontar o carretel vazio (${s.tare} g). Dá para mudar esse valor em Editar.`}>
                <div className="relative">
                  <input className={cx(inputCls, 'h-14 text-[22px] font-bold pr-10')} inputMode="decimal" autoFocus value={scale} onChange={(e) => setScale(e.target.value)} placeholder="0" />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[#9a9288] font-semibold">g</span>
                </div>
              </Field>
              {n(scale) > 0 && (
                <div className="rounded-[20px] p-4 bg-[#f3eee6] grid grid-cols-2 gap-3">
                  <div>
                    <div className="text-[11.5px] text-[#8a8278] font-semibold">Filamento restante</div>
                    <div className="text-[20px] font-bold text-[#23201c]">{grams(weighed)}</div>
                  </div>
                  <div>
                    <div className="text-[11.5px] text-[#8a8278] font-semibold">{weighed <= s.remaining ? 'Foi usado' : 'Correção'}</div>
                    <div className="text-[20px] font-bold text-[#23201c]">{weighed <= s.remaining ? grams(s.remaining - weighed) : `+${grams(weighed - s.remaining)}`}</div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </Modal>
  );
};
