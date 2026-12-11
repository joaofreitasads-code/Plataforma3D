import React, { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { Lock, LockOpen, Gift, Loader2, Copy, Check, Calculator, Type, Package, PartyPopper, MessageCircle, RefreshCw, ExternalLink } from 'lucide-react';
import type { ModelItem } from '../../data/catalogMeta';
import { KIT_LEMBRANCINHAS, OCCASIONS, SALES_TEXTS, PACKAGING_TIPS } from '../../data/kitLembrancinhas';
import type { PlaquePreset } from './PlaqueGenerator';

const PlaqueGenerator = lazy(() => import('./PlaqueGenerator'));

interface ProductInfo {
  price: string;
  checkoutUrl: string;
  unlocked: boolean;
}

interface Props {
  email: string;
  models: ModelItem[];
  onOpenModel: (m: ModelItem) => void;
}

type Section = 'gerador' | 'modelos' | 'calculadora' | 'ocasioes' | 'textos' | 'embalagem';

const SECTIONS: Array<{ id: Section; label: string; icon: React.ElementType }> = [
  { id: 'gerador', label: 'Gerador de Plaquinha', icon: Type },
  { id: 'modelos', label: 'Modelos', icon: Gift },
  { id: 'calculadora', label: 'Preço do Lote', icon: Calculator },
  { id: 'ocasioes', label: 'Ocasiões', icon: PartyPopper },
  { id: 'textos', label: 'Textos para Vender', icon: MessageCircle },
  { id: 'embalagem', label: 'Embalagem', icon: Package },
];

const brl = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

const LotCalculator: React.FC = () => {
  const [qty, setQty] = useState(50);
  const [grams, setGrams] = useState(15);
  const [kgPrice, setKgPrice] = useState(100);
  const [hours, setHours] = useState(0.8);
  const [energy, setEnergy] = useState(0.15);
  const [pack, setPack] = useState(1.2);
  const [loss, setLoss] = useState(10);
  const [margin, setMargin] = useState(150);

  const r = useMemo(() => {
    const material = (grams / 1000) * kgPrice;
    const unitCost = (material + hours * energy) * (1 + loss / 100) + pack;
    const unitPrice = Math.ceil(unitCost * (1 + margin / 100) * 2) / 2;
    return { unitCost, unitPrice, total: unitPrice * qty, profit: (unitPrice - unitCost) * qty, printHours: hours * qty, filament: (grams * qty * (1 + loss / 100)) / 1000 };
  }, [qty, grams, kgPrice, hours, energy, pack, loss, margin]);

  const field = (label: string, value: number, set: (n: number) => void, step = 1, suffix = '') => (
    <label className="block space-y-1">
      <span className="text-[11px] font-bold uppercase text-neutral-400">{label}</span>
      <div className="flex items-center gap-2">
        <input
          type="number"
          inputMode="decimal"
          step={step}
          min={0}
          value={value}
          onChange={(e) => set(Math.max(0, Number(e.target.value) || 0))}
          className="w-full px-3 py-2 rounded-xl bg-[#0d0f14] border border-[#262b3b] text-sm text-white outline-none focus:border-[#ff5500]/60"
        />
        {suffix && <span className="text-[11px] text-neutral-500 shrink-0">{suffix}</span>}
      </div>
    </label>
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      <div className="grid grid-cols-2 gap-3">
        {field('Quantidade de peças', qty, setQty, 1, 'un')}
        {field('Filamento por peça', grams, setGrams, 1, 'g')}
        {field('Preço do filamento', kgPrice, setKgPrice, 5, 'R$/kg')}
        {field('Tempo por peça', hours, setHours, 0.1, 'h')}
        {field('Energia', energy, setEnergy, 0.05, 'R$/h')}
        {field('Embalagem + tag', pack, setPack, 0.1, 'R$/un')}
        {field('Perdas e falhas', loss, setLoss, 1, '%')}
        {field('Margem de lucro', margin, setMargin, 10, '%')}
        <p className="col-span-2 text-[11px] text-neutral-500">
          Mini Católico de 5 a 6 cm + plaquinha gasta perto de 12 a 18 g. Pese a primeira peça do lote para acertar.
        </p>
      </div>
      <div className="rounded-2xl bg-gradient-to-br from-[#1b1408] to-[#0d0f14] border border-[#c9a227]/40 p-5 space-y-3">
        <div className="text-[11px] font-black uppercase text-[#e8c766]">Resultado do lote</div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <div className="text-[11px] text-neutral-400">Custo por peça</div>
            <div className="text-lg font-black text-white">{brl(r.unitCost)}</div>
          </div>
          <div>
            <div className="text-[11px] text-neutral-400">Preço sugerido por peça</div>
            <div className="text-2xl font-black text-[#facc15]">{brl(r.unitPrice)}</div>
          </div>
          <div>
            <div className="text-[11px] text-neutral-400">Total do pedido</div>
            <div className="text-lg font-black text-white">{brl(r.total)}</div>
          </div>
          <div>
            <div className="text-[11px] text-neutral-400">Lucro do pedido</div>
            <div className="text-lg font-black text-emerald-400">{brl(r.profit)}</div>
          </div>
        </div>
        <div className="text-[11px] text-neutral-400 leading-relaxed border-t border-white/10 pt-3">
          {r.printHours.toFixed(0)} h de impressora e cerca de {r.filament.toFixed(2).replace('.', ',')} kg de filamento. Imprimindo 8 peças por placa, são uns {Math.ceil(qty / 8)} lotes.
        </div>
      </div>
    </div>
  );
};

const CopyBox: React.FC<{ title: string; text: string }> = ({ title, text }) => {
  const [copied, setCopied] = useState(false);
  return (
    <div className="rounded-2xl bg-[#0d0f14] border border-[#262b3b] p-4 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <h5 className="text-xs font-black text-white">{title}</h5>
        <button
          type="button"
          onClick={() => {
            void navigator.clipboard?.writeText(text);
            setCopied(true);
            setTimeout(() => setCopied(false), 1800);
          }}
          className="px-2.5 py-1 rounded-lg bg-[#181b25] border border-[#262b3b] text-[11px] font-bold text-neutral-200 flex items-center gap-1 cursor-pointer"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />} {copied ? 'Copiado' : 'Copiar'}
        </button>
      </div>
      <pre className="whitespace-pre-wrap font-sans text-xs text-neutral-300 leading-relaxed">{text}</pre>
    </div>
  );
};

export const KitLembrancinhas: React.FC<Props> = ({ email, models, onOpenModel }) => {
  const [info, setInfo] = useState<ProductInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [section, setSection] = useState<Section>('gerador');
  const [preset, setPreset] = useState<PlaquePreset | null>(null);

  const check = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/products/lembrancinhas?email=${encodeURIComponent(email.trim().toLowerCase())}`);
      const data = (await res.json()) as ProductInfo;
      setInfo({ price: data.price || KIT_LEMBRANCINHAS.defaultPrice, checkoutUrl: data.checkoutUrl || '', unlocked: Boolean(data.unlocked) });
    } catch {
      setInfo((prev) => prev || { price: KIT_LEMBRANCINHAS.defaultPrice, checkoutUrl: '', unlocked: false });
    } finally {
      setLoading(false);
    }
  }, [email]);

  useEffect(() => {
    void check();
  }, [check]);

  const covers = models.slice(0, 6);

  if (loading && !info) {
    return (
      <div className="p-10 flex items-center justify-center text-neutral-400 text-sm gap-2">
        <Loader2 className="w-4 h-4 animate-spin" /> Carregando o kit...
      </div>
    );
  }

  const unlocked = Boolean(info?.unlocked);

  // ---------------------------------------------------------------- BLOQUEADO
  if (!unlocked) {
    return (
      <div className="space-y-6">
        <div className="relative rounded-3xl border border-[#c9a227]/40 bg-gradient-to-br from-[#1b1408] via-[#12151e] to-[#0d0f14] p-5 sm:p-8 overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-center">
            <div className="relative">
              <div className="grid grid-cols-3 gap-2 opacity-90">
                {covers.map((m) => (
                  <img key={m.id} src={m.thumbnailUrl || m.imageUrl} alt={m.title} loading="lazy" className="w-full aspect-square object-cover rounded-xl border border-white/10" />
                ))}
              </div>
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-20 h-20 rounded-full bg-black/70 border-2 border-[#facc15] flex items-center justify-center shadow-[0_0_30px_rgba(250,204,21,0.5)]">
                  <Lock className="w-9 h-9 text-[#facc15]" />
                </div>
              </div>
            </div>
            <div className="space-y-4">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#facc15]/10 border border-[#facc15]/40 text-[#facc15] text-xs font-black uppercase tracking-wider">
                <Lock className="w-3.5 h-3.5" /> Produto bloqueado
              </div>
              <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">{KIT_LEMBRANCINHAS.title}</h2>
              <p className="text-sm text-neutral-300 leading-relaxed">{KIT_LEMBRANCINHAS.pitch}</p>
              <ul className="space-y-1.5">
                {KIT_LEMBRANCINHAS.includes.map((t) => (
                  <li key={t} className="text-xs text-neutral-200 flex items-start gap-2">
                    <Check className="w-4 h-4 text-emerald-400 shrink-0" /> {t}
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                {info?.checkoutUrl ? (
                  <a
                    href={info.checkoutUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-6 py-3 rounded-xl bg-[#facc15] hover:bg-[#fde047] text-black text-sm font-black uppercase flex items-center gap-2"
                  >
                    <LockOpen className="w-4 h-4" /> Desbloquear por {info.price} <ExternalLink className="w-4 h-4" />
                  </a>
                ) : (
                  <span className="px-6 py-3 rounded-xl bg-[#2a2f40] text-neutral-300 text-sm font-black uppercase">Lançamento em breve • {info?.price}</span>
                )}
                <button type="button" onClick={() => void check()} className="px-4 py-3 rounded-xl bg-[#181b25] border border-[#262b3b] text-xs font-bold text-neutral-200 flex items-center gap-1.5 cursor-pointer">
                  <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Já comprei
                </button>
              </div>
              <p className="text-[11px] text-neutral-500">
                Depois do pagamento o acesso é liberado no mesmo e-mail que você usa para entrar aqui ({email}).
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ---------------------------------------------------------------- LIBERADO
  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-emerald-500/30 bg-gradient-to-br from-[#0b1a14] via-[#12151e] to-[#0d0f14] p-5 sm:p-7 space-y-2">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/50 text-emerald-300 text-xs font-black uppercase tracking-wider">
          <LockOpen className="w-3.5 h-3.5" /> Liberado
        </div>
        <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">{KIT_LEMBRANCINHAS.title}</h2>
        <p className="text-sm text-neutral-300 max-w-3xl">
          O caminho: escolha a ocasião, monte a plaquinha com o nome, calcule o preço do lote e mande o texto pronto para a cliente.
        </p>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {SECTIONS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setSection(id)}
            className={`shrink-0 px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer border ${
              section === id ? 'bg-[#ff5500] border-[#ff5500] text-white' : 'bg-[#11141c] border-[#222736] text-neutral-300'
            }`}
          >
            <Icon className="w-3.5 h-3.5" /> {label}
          </button>
        ))}
      </div>

      <section className="rounded-2xl bg-[#11141c] border border-[#222736] p-4 sm:p-6">
        {section === 'gerador' && (
          <div className="space-y-4">
            <div>
              <h3 className="text-base font-black text-white">Gerador de Plaquinha com Nome</h3>
              <p className="text-xs text-neutral-400">Digite o nome, veja a prévia em 3D e baixe o STL. Cole a plaquinha na base do santinho ou use como tag com fita.</p>
            </div>
            <Suspense
              fallback={
                <div className="p-8 text-xs text-neutral-400 flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" /> Carregando o gerador...
                </div>
              }
            >
              <PlaqueGenerator preset={preset} />
            </Suspense>
          </div>
        )}

        {section === 'modelos' && (
          <div className="space-y-4">
            <div>
              <h3 className="text-base font-black text-white">Modelos para Lembrancinhas</h3>
              <p className="text-xs text-neutral-400">Para lembrancinha, imprima com 5 a 7 cm de altura (reduza a escala no fatiador para 60–75%).</p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {models.map((m) => (
                <button key={m.id} type="button" onClick={() => onOpenModel(m)} className="text-left rounded-xl overflow-hidden bg-[#0d0f14] border border-[#262b3b] hover:border-[#ff5500]/60 cursor-pointer">
                  <img src={m.thumbnailUrl || m.imageUrl} alt={m.title} loading="lazy" className="w-full aspect-square object-cover" />
                  <div className="p-2 text-[11px] font-bold text-white leading-tight line-clamp-2">{m.title.replace(/\s*\(3MF\)$/, '')}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {section === 'calculadora' && (
          <div className="space-y-4">
            <div>
              <h3 className="text-base font-black text-white">Calculadora de Preço do Lote</h3>
              <p className="text-xs text-neutral-400">Quanto cobrar por peça e quanto sobra no bolso em cada festa.</p>
            </div>
            <LotCalculator />
          </div>
        )}

        {section === 'ocasioes' && (
          <div className="space-y-4">
            <div>
              <h3 className="text-base font-black text-white">Ocasiões que mais vendem</h3>
              <p className="text-xs text-neutral-400">Clique em "Usar no gerador" para já montar a plaquinha com o exemplo.</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {OCCASIONS.map((o) => (
                <div key={o.id} className="rounded-2xl bg-[#0d0f14] border border-[#262b3b] p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-sm font-black text-white">
                      {o.emoji} {o.title}
                    </h4>
                    <span className="text-[11px] font-black text-[#facc15]">{o.priceRange}</span>
                  </div>
                  <p className="text-xs text-neutral-300">
                    <strong className="text-neutral-100">Modelo:</strong> {o.model}
                  </p>
                  <p className="text-xs text-neutral-300">
                    <strong className="text-neutral-100">Plaquinha:</strong> “{o.line1}” / “{o.line2}”
                  </p>
                  <p className="text-[11px] text-neutral-400">💡 {o.tip}</p>
                  <button
                    type="button"
                    onClick={() => {
                      setPreset({ line1: o.line1, line2: o.line2 });
                      setSection('gerador');
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[#ff5500]/15 border border-[#ff5500]/50 text-[11px] font-bold text-[#ff9a5c] cursor-pointer"
                  >
                    Usar no gerador
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {section === 'textos' && (
          <div className="space-y-4">
            <div>
              <h3 className="text-base font-black text-white">Textos prontos para vender</h3>
              <p className="text-xs text-neutral-400">Copie, troque o que está entre chaves e envie.</p>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              {SALES_TEXTS.map((t) => (
                <CopyBox key={t.id} title={t.title} text={t.text} />
              ))}
            </div>
          </div>
        )}

        {section === 'embalagem' && (
          <div className="space-y-4">
            <div>
              <h3 className="text-base font-black text-white">Embalagem e entrega</h3>
              <p className="text-xs text-neutral-400">O que faz a lembrancinha parecer cara e a cliente voltar na próxima festa.</p>
            </div>
            <ul className="space-y-2">
              {PACKAGING_TIPS.map((t) => (
                <li key={t} className="text-sm text-neutral-200 flex items-start gap-2">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" /> {t}
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </div>
  );
};

export default KitLembrancinhas;
