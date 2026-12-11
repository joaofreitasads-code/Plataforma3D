import React, { useCallback, useEffect, useState } from 'react';
import { Gift, Loader2, Trash2, Save, UserPlus } from 'lucide-react';

interface AdminProduct {
  id: string;
  price: string;
  checkoutUrl: string;
  buyers: string[];
}

/** Painel do administrador para o Kit Lembrancinhas: preço, link de compra e quem tem acesso. */
export const ProductAdminPanel: React.FC<{ adminToken: string; showToast: (type: 'ok' | 'err', text: string) => void }> = ({
  adminToken,
  showToast,
}) => {
  const [data, setData] = useState<AdminProduct | null>(null);
  const [price, setPrice] = useState('');
  const [checkoutUrl, setCheckoutUrl] = useState('');
  const [buyersText, setBuyersText] = useState('');
  const [filter, setFilter] = useState('');
  const [busy, setBusy] = useState(false);
  const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` };

  const apply = (d: AdminProduct) => {
    setData(d);
    setPrice(d.price);
    setCheckoutUrl(d.checkoutUrl);
  };

  const load = useCallback(async () => {
    const res = await fetch('/api/admin/products/lembrancinhas', { headers: { Authorization: `Bearer ${adminToken}` } });
    if (res.ok) apply((await res.json()) as AdminProduct);
  }, [adminToken]);

  useEffect(() => {
    void load();
  }, [load]);

  const save = async () => {
    setBusy(true);
    try {
      const res = await fetch('/api/admin/products/lembrancinhas', { method: 'PUT', headers, body: JSON.stringify({ price, checkoutUrl }) });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Falha ao salvar.');
      apply(d);
      showToast('ok', 'Preço e link de compra salvos.');
    } catch (e) {
      showToast('err', e instanceof Error ? e.message : 'Falha ao salvar.');
    } finally {
      setBusy(false);
    }
  };

  const addBuyers = async () => {
    setBusy(true);
    try {
      const res = await fetch('/api/admin/products/lembrancinhas/buyers', { method: 'POST', headers, body: JSON.stringify({ text: buyersText }) });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Falha ao liberar.');
      apply(d);
      setBuyersText('');
      showToast('ok', `${d.addedCount} acesso(s) liberado(s)${d.foundCount > d.addedCount ? ` • ${d.foundCount - d.addedCount} já tinham` : ''}.`);
    } catch (e) {
      showToast('err', e instanceof Error ? e.message : 'Falha ao liberar.');
    } finally {
      setBusy(false);
    }
  };

  const removeBuyer = async (email: string) => {
    const res = await fetch(`/api/admin/products/lembrancinhas/buyers/${encodeURIComponent(email)}`, { method: 'DELETE', headers });
    if (res.ok) {
      apply(await res.json());
      showToast('ok', 'Acesso removido.');
    }
  };

  if (!data) {
    return (
      <div className="p-6 text-xs text-neutral-400 flex items-center gap-2">
        <Loader2 className="w-4 h-4 animate-spin" /> Carregando...
      </div>
    );
  }

  const inputCls =
    'w-full px-3 py-2 rounded-xl bg-[#0d0f14] border border-[#262b3b] text-xs text-white placeholder:text-neutral-500 outline-none focus:border-[#ff5500]/60';
  const shown = data.buyers.filter((b) => !filter || b.includes(filter.toLowerCase()));

  return (
    <div className="space-y-4">
      <section className="p-4 rounded-2xl bg-[#11141c] border border-[#222736] space-y-3">
        <h4 className="text-xs font-black uppercase text-white flex items-center gap-2">
          <Gift className="w-4 h-4 text-[#facc15]" /> Kit Lembrancinhas • venda
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <label className="space-y-1">
            <span className="text-[11px] text-neutral-400">Preço exibido</span>
            <input className={inputCls} value={price} onChange={(e) => setPrice(e.target.value)} placeholder="R$ 27" />
          </label>
          <label className="space-y-1 sm:col-span-2">
            <span className="text-[11px] text-neutral-400">Link de pagamento (checkout)</span>
            <input className={inputCls} value={checkoutUrl} onChange={(e) => setCheckoutUrl(e.target.value)} placeholder="https://pay.kiwify.com.br/..." />
          </label>
        </div>
        <p className="text-[11px] text-neutral-500">Sem link, os membros veem "Lançamento em breve". Com link, o botão "Desbloquear" leva direto para o pagamento.</p>
        <button type="button" disabled={busy} onClick={() => void save()} className="px-4 py-2 rounded-xl bg-[#ff5500] text-white text-xs font-black flex items-center gap-1.5 disabled:opacity-50 cursor-pointer">
          <Save className="w-3.5 h-3.5" /> Salvar
        </button>
      </section>

      <section className="p-4 rounded-2xl bg-[#11141c] border border-[#222736] space-y-3">
        <h4 className="text-xs font-black uppercase text-white flex items-center gap-2">
          <UserPlus className="w-4 h-4 text-emerald-400" /> Liberar compradores ({data.buyers.length})
        </h4>
        <textarea
          className={`${inputCls} min-h-[90px] font-mono`}
          value={buyersText}
          onChange={(e) => setBuyersText(e.target.value)}
          placeholder={'Cole os e-mails de quem comprou (um por linha, ou o CSV exportado da plataforma de vendas)'}
        />
        <button type="button" disabled={busy || !buyersText.trim()} onClick={() => void addBuyers()} className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-black disabled:opacity-40 cursor-pointer">
          Liberar acesso
        </button>
        {data.buyers.length > 0 && (
          <div className="space-y-2">
            <input className={inputCls} value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Buscar e-mail" />
            <div className="max-h-64 overflow-y-auto rounded-xl border border-[#262b3b] divide-y divide-[#1c2030]">
              {shown.slice(0, 300).map((b) => (
                <div key={b} className="flex items-center justify-between px-3 py-2 text-xs text-neutral-200">
                  <span className="truncate">{b}</span>
                  <button type="button" onClick={() => void removeBuyer(b)} title="Remover acesso" className="p-1 text-neutral-500 hover:text-red-400 cursor-pointer">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
