import React, { useMemo, useRef, useState } from 'react';
import {
  Send,
  Sparkles,
  Upload,
  Users,
  Bell,
  Mail,
  Plus,
  Trash2,
  CheckCircle2,
  Loader2,
  ShoppingBag,
  Layers,
  Rocket,
  Eye,
  Search,
  MousePointerClick,
} from 'lucide-react';
import type { CampaignOfferItem, DailyCampaignConfig, DailySlotId } from '../data/dailyNotifications';

export interface BroadcastNoticeAdmin {
  id: string;
  createdAt: string;
  categoryTag: string;
  subject: string;
  headline: string;
  introText: string;
  items: CampaignOfferItem[];
}

export interface SendQueueStatus {
  pending: number;
  jobs: Array<{ id: string; subject: string; total: number; sent: number; failed: number; createdAt: string }>;
  dailyCount: number;
  dailyLimit: number;
  limitReached: boolean;
}

interface BroadcastResult {
  ok?: boolean;
  error?: string;
  log?: { status: string; sentCount: number; failedCount: number; totalRecipients: number; note?: string } | null;
  notice?: BroadcastNoticeAdmin | null;
  queue?: SendQueueStatus | null;
}

export interface PickableClient {
  email: string;
  name: string;
  source: string;
}

interface BroadcastComposerProps {
  /** Clientes ativos para escolher um a um */
  clients?: PickableClient[];
  adminToken: string;
  campaigns: DailyCampaignConfig[];
  notices: BroadcastNoticeAdmin[];
  activeSubscribersCount: number;
  defaultTestEmail: string;
  providerReady: boolean;
  showToast: (type: 'ok' | 'err', text: string) => void;
  /** Chamado após um disparo; recebe o andamento da fila de envio quando houver. */
  onChanged: (queue?: SendQueueStatus | null) => void;
}

const GROUPS: Array<{ slot: DailySlotId; label: string; icon: React.ElementType }> = [
  { slot: 'morning', label: 'Produtos', icon: ShoppingBag },
  { slot: 'afternoon', label: 'Plataformas Exclusivas', icon: Layers },
  { slot: 'night', label: 'Aceleradores de Resultado', icon: Rocket },
];

const EMPTY_CUSTOM = { title: '', subtitle: '', price: '', url: '', ctaLabel: 'Conhecer Agora', badge: 'NOVO' };

export const BroadcastComposer: React.FC<BroadcastComposerProps> = ({
  adminToken,
  clients = [],
  campaigns,
  notices,
  activeSubscribersCount,
  defaultTestEmail,
  providerReady,
  showToast,
  onChanged,
}) => {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [customItems, setCustomItems] = useState<CampaignOfferItem[]>([]);
  const [customDraft, setCustomDraft] = useState(EMPTY_CUSTOM);
  const [showCustomForm, setShowCustomForm] = useState(false);

  const [categoryTag, setCategoryTag] = useState('NOVIDADES CENTRAL 3D');
  const [subject, setSubject] = useState('');
  const [headline, setHeadline] = useState('');
  const [introText, setIntroText] = useState('');
  const [aiInstructions, setAiInstructions] = useState('');
  const [aiLoading, setAiLoading] = useState(false);

  const [audience, setAudience] = useState<'all' | 'pick' | 'list'>('all');
  const [picked, setPicked] = useState<Set<string>>(() => new Set());
  const [pickSearch, setPickSearch] = useState('');
  const [pickSource, setPickSource] = useState<'all' | 'picked' | 'login' | 'import' | 'manual'>('all');
  const filteredClients = useMemo(() => {
    const q = pickSearch.trim().toLowerCase();
    return clients.filter(
      (c) =>
        (pickSource === 'all' || (pickSource === 'picked' ? picked.has(c.email) : c.source === pickSource)) &&
        (!q || c.email.toLowerCase().includes(q) || c.name.toLowerCase().includes(q))
    );
  }, [clients, pickSearch, pickSource, picked]);
  const togglePick = (email: string) =>
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(email)) next.delete(email);
      else next.add(email);
      return next;
    });
  const setManyPicked = (emails: string[], on: boolean) =>
    setPicked((prev) => {
      const next = new Set(prev);
      for (const e of emails) {
        if (on) next.add(e);
        else next.delete(e);
      }
      return next;
    });
  const pickedRecipientsText = () =>
    clients
      .filter((c) => picked.has(c.email))
      .map((c) => `${c.name.replace(/[<>\n,;]/g, ' ')} <${c.email}>`)
      .join('\n');
  const [recipientsText, setRecipientsText] = useState('');
  const [listCheck, setListCheck] = useState<{ validCount: number; blockedCount: number } | null>(null);
  const [saveToList, setSaveToList] = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [sendEmail, setSendEmail] = useState(true);
  const [showInApp, setShowInApp] = useState(true);
  const [testEmail, setTestEmail] = useState(defaultTestEmail);
  const [sending, setSending] = useState<'test' | 'real' | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  const authHeaders = useMemo(
    () => ({ 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` }),
    [adminToken]
  );

  const offerGroups = useMemo(
    () =>
      GROUPS.map((g) => ({
        ...g,
        items: campaigns.find((c) => c.id === g.slot)?.items || [],
      })),
    [campaigns]
  );

  const selectedItems: CampaignOfferItem[] = useMemo(() => {
    const all = [...offerGroups.flatMap((g) => g.items), ...customItems];
    const byId = new Map(all.map((i) => [i.id, i]));
    return selectedIds.map((id) => byId.get(id)).filter((i): i is CampaignOfferItem => Boolean(i));
  }, [offerGroups, customItems, selectedIds]);

  const toggleItem = (id: string) =>
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const addCustomItem = () => {
    const url = customDraft.url.trim();
    if (!customDraft.title.trim() || !/^https?:\/\//i.test(url)) {
      showToast('err', 'Item personalizado precisa de nome e link começando com https://');
      return;
    }
    const item: CampaignOfferItem = {
      id: `custom-${Date.now()}`,
      title: customDraft.title.trim(),
      subtitle: customDraft.subtitle.trim(),
      price: customDraft.price.trim() || undefined,
      badge: customDraft.badge.trim() || undefined,
      url,
      ctaLabel: customDraft.ctaLabel.trim() || 'Conhecer Agora',
    };
    setCustomItems((prev) => [...prev, item]);
    setSelectedIds((prev) => [...prev, item.id]);
    setCustomDraft(EMPTY_CUSTOM);
    setShowCustomForm(false);
  };

  const handleAiCompose = async () => {
    if (selectedItems.length === 0) {
      showToast('err', 'Escolha primeiro os itens que a mensagem vai apresentar.');
      return;
    }
    setAiLoading(true);
    try {
      const res = await fetch('/api/admin/ai/compose', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ items: selectedItems, instructions: aiInstructions }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'A IA não conseguiu escrever agora.');
      if (data.subject) setSubject(data.subject);
      if (data.headline) setHeadline(data.headline);
      if (data.introText) setIntroText(data.introText);
      if (data.categoryTag) setCategoryTag(data.categoryTag);
      showToast('ok', 'Texto criado pela IA. Revise antes de disparar.');
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Erro ao usar a IA.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleFileUpload = async (file: File) => {
    if (file.size > 2 * 1024 * 1024) {
      showToast('err', 'Arquivo grande demais (máx. 2 MB).');
      return;
    }
    const text = await file.text();
    setRecipientsText((prev) => (prev.trim() ? `${prev.trim()}\n${text}` : text));
    setListCheck(null);
    setAudience('list');
  };

  const handleCheckList = async () => {
    const res = await fetch('/api/admin/broadcast/parse', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ recipientsText }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      showToast('err', data.error || 'Não foi possível ler a lista.');
      return;
    }
    setListCheck({ validCount: data.validCount, blockedCount: data.blockedCount });
  };

  const validateBeforeSend = (): string | null => {
    if (selectedItems.length === 0) return 'Escolha pelo menos 1 produto, plataforma ou acelerador.';
    if (selectedItems.length > 12) return 'Escolha no máximo 12 itens por disparo.';
    if (!subject.trim() || !headline.trim() || !introText.trim())
      return 'Preencha assunto, título e texto (ou use "Escrever com IA").';
    if (!sendEmail && !showInApp) return 'Escolha pelo menos um canal de envio.';
    if (sendEmail && audience === 'list' && !recipientsText.trim()) return 'Cole ou envie a lista de clientes.';
    if (sendEmail && audience === 'pick' && picked.size === 0) return 'Selecione pelo menos 1 cliente.';
    return null;
  };

  const postBroadcast = async (mode: 'test' | 'real') => {
    const problem = validateBeforeSend();
    if (problem) {
      showToast('err', problem);
      return;
    }
    if (mode === 'test' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(testEmail.trim())) {
      showToast('err', 'Informe um e-mail válido para o teste.');
      return;
    }
    setSending(mode);
    try {
      const body =
        mode === 'test'
          ? {
              subject: `[TESTE] ${subject}`,
              headline,
              introText,
              categoryTag,
              items: selectedItems,
              audience: 'list',
              recipientsText: testEmail.trim(),
              isTest: true,
              sendEmail: true,
              showInApp: false,
              saveToList: false,
            }
          : {
              subject,
              headline,
              introText,
              categoryTag,
              items: selectedItems,
              audience: audience === 'pick' ? 'list' : audience,
              recipientsText: audience === 'pick' ? pickedRecipientsText() : recipientsText,
              sendEmail,
              showInApp,
              saveToList: audience === 'list' && saveToList,
            };
      const res = await fetch('/api/admin/broadcast', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify(body),
      });
      const data = (await res.json().catch(() => ({}))) as BroadcastResult;
      if (!res.ok) throw new Error(data.error || 'Falha no disparo.');

      const parts: string[] = [];
      if (data.log) {
        if (data.log.status === 'not_configured') parts.push('E-mail não enviado: provedor de e-mail não configurado.');
        else if (data.log.status === 'no_recipients') parts.push('Nenhum destinatário válido.');
        else if (data.log.status === 'queued' || data.log.status === 'sending')
          parts.push(
            `E-mails: ${data.log.sentCount} de ${data.log.totalRecipients} enviados até agora; o restante continua na fila de envio.`
          );
        else
          parts.push(
            `E-mails: ${data.log.sentCount} enviado(s)${data.log.failedCount ? `, ${data.log.failedCount} falha(s)` : ''}.`
          );
      }
      if (data.notice) parts.push('Aviso publicado no sino da plataforma.');
      showToast(data.ok === false ? 'err' : 'ok', parts.join(' ') || 'Disparo concluído.');
      if (mode === 'real') {
        setConfirmOpen(false);
        onChanged(data.queue);
      }
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Falha no disparo.');
    } finally {
      setSending(null);
    }
  };

  const handleDeleteNotice = async (id: string) => {
    const res = await fetch(`/api/admin/notices/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: authHeaders,
    });
    if (res.ok) {
      showToast('ok', 'Aviso removido da plataforma.');
      onChanged();
    } else {
      showToast('err', 'Não foi possível remover o aviso.');
    }
  };

  const recipientsLabel =
    audience === 'all'
      ? `${activeSubscribersCount} cliente(s) ativo(s) da sua lista`
      : audience === 'pick'
      ? `${picked.size} cliente(s) selecionado(s)`
      : listCheck
      ? `${listCheck.validCount - listCheck.blockedCount} e-mail(s) da lista colada`
      : 'a lista colada';

  const inputCls =
    'w-full px-3 py-2 rounded-xl bg-[#0d0f14] border border-[#262b3b] text-xs text-white placeholder:text-neutral-500 outline-none focus:border-[#ff5500]/60';

  return (
    <div className="space-y-5">
      {/* 1. Itens */}
      <section className="p-4 rounded-2xl bg-[#11141c] border border-[#222736] space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h4 className="text-xs font-black uppercase text-white">1. O que apresentar ({selectedItems.length} selecionado(s))</h4>
          <button
            type="button"
            onClick={() => setShowCustomForm((v) => !v)}
            className="px-3 py-1.5 rounded-xl bg-[#181b25] border border-[#262b3b] text-[11px] font-bold text-neutral-200 hover:text-white flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Produto novo / item personalizado
          </button>
        </div>

        {showCustomForm && (
          <div className="p-3 rounded-xl bg-[#0d0f14] border border-[#ff5500]/30 grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input className={inputCls} placeholder="Nome do produto *" value={customDraft.title} onChange={(e) => setCustomDraft({ ...customDraft, title: e.target.value })} />
            <input className={inputCls} placeholder="Link (https://...) *" value={customDraft.url} onChange={(e) => setCustomDraft({ ...customDraft, url: e.target.value })} />
            <input className={`${inputCls} sm:col-span-2`} placeholder="Descrição curta" value={customDraft.subtitle} onChange={(e) => setCustomDraft({ ...customDraft, subtitle: e.target.value })} />
            <input className={inputCls} placeholder="Preço (ex: R$ 19,90)" value={customDraft.price} onChange={(e) => setCustomDraft({ ...customDraft, price: e.target.value })} />
            <input className={inputCls} placeholder="Selo (ex: NOVO)" value={customDraft.badge} onChange={(e) => setCustomDraft({ ...customDraft, badge: e.target.value })} />
            <input className={inputCls} placeholder="Texto do botão" value={customDraft.ctaLabel} onChange={(e) => setCustomDraft({ ...customDraft, ctaLabel: e.target.value })} />
            <button type="button" onClick={addCustomItem} className="px-3 py-2 rounded-xl bg-[#ff5500] text-white text-xs font-black uppercase cursor-pointer">
              Adicionar item
            </button>
          </div>
        )}

        {customItems.length > 0 && (
          <div className="space-y-1.5">
            <div className="text-[10px] font-black uppercase text-neutral-400">Itens personalizados</div>
            {customItems.map((item) => (
              <label key={item.id} className="flex items-center gap-2.5 p-2.5 rounded-xl bg-[#0d0f14] border border-[#262b3b] cursor-pointer">
                <input type="checkbox" checked={selectedIds.includes(item.id)} onChange={() => toggleItem(item.id)} className="accent-[#ff5500]" />
                <span className="text-xs font-bold text-white flex-1 truncate">{item.title}</span>
                {item.price && <span className="text-[11px] font-black text-[#ff7733]">{item.price}</span>}
              </label>
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
          {offerGroups.map((group) => {
            const Icon = group.icon;
            return (
              <div key={group.slot} className="space-y-1.5">
                <div className="flex items-center gap-1.5 text-[10px] font-black uppercase text-[#ff7733]">
                  <Icon className="w-3.5 h-3.5" />
                  {group.label}
                </div>
                {group.items.map((item) => (
                  <label
                    key={item.id}
                    className={`flex items-start gap-2.5 p-2.5 rounded-xl border cursor-pointer transition ${
                      selectedIds.includes(item.id) ? 'bg-[#ff5500]/10 border-[#ff5500]/60' : 'bg-[#0d0f14] border-[#262b3b] hover:border-[#3a4155]'
                    }`}
                  >
                    <input type="checkbox" checked={selectedIds.includes(item.id)} onChange={() => toggleItem(item.id)} className="mt-0.5 accent-[#ff5500]" />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white leading-snug">{item.title}</div>
                      {item.price && <div className="text-[11px] font-black text-[#ff7733]">{item.price}</div>}
                    </div>
                  </label>
                ))}
              </div>
            );
          })}
        </div>
      </section>

      {/* 2. Mensagem */}
      <section className="p-4 rounded-2xl bg-[#11141c] border border-[#222736] space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h4 className="text-xs font-black uppercase text-white">2. Mensagem</h4>
          <div className="flex items-center gap-2 flex-1 sm:flex-none min-w-[240px]">
            <input
              className={inputCls}
              placeholder="Orientação para a IA (opcional): ex. foco no Natal"
              value={aiInstructions}
              onChange={(e) => setAiInstructions(e.target.value.slice(0, 500))}
            />
            <button
              type="button"
              onClick={() => void handleAiCompose()}
              disabled={aiLoading}
              className="shrink-0 px-3 py-2 rounded-xl bg-gradient-to-r from-[#ff5500] to-[#ff7a1a] text-white text-[11px] font-black uppercase flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
            >
              {aiLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              Escrever com IA
            </button>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <input className={inputCls} placeholder="Etiqueta (ex: NOVIDADES VIP)" value={categoryTag} onChange={(e) => setCategoryTag(e.target.value.slice(0, 60))} />
          <input className={`${inputCls} sm:col-span-2`} placeholder="Assunto do e-mail *" value={subject} onChange={(e) => setSubject(e.target.value.slice(0, 180))} />
        </div>
        <input className={inputCls} placeholder="Título da mensagem *" value={headline} onChange={(e) => setHeadline(e.target.value.slice(0, 180))} />
        <textarea className={`${inputCls} min-h-[90px]`} placeholder="Texto de apresentação *" value={introText} onChange={(e) => setIntroText(e.target.value.slice(0, 800))} />
        <button
          type="button"
          onClick={() => setShowPreview((v) => !v)}
          className="text-[11px] font-bold text-[#ff7733] flex items-center gap-1.5 cursor-pointer"
        >
          <Eye className="w-3.5 h-3.5" />
          {showPreview ? 'Esconder prévia' : 'Ver prévia'}
        </button>
        {showPreview && (
          <div className="p-4 rounded-2xl bg-[#0a0b0e] border border-[#252a38] space-y-2">
            <div className="text-[10px] font-black uppercase text-[#ff7733]">CENTRAL 3D • {categoryTag}</div>
            <div className="text-sm font-black text-white">{headline || 'Título da mensagem'}</div>
            <p className="text-xs text-neutral-300 whitespace-pre-line">{introText || 'Texto de apresentação'}</p>
            {selectedItems.map((item) => (
              <div key={item.id} className="p-3 rounded-xl bg-[#141824] border border-[#242a3b]">
                {item.badge && <span className="inline-block px-2 py-0.5 rounded bg-[#ff5500] text-white text-[9px] font-black uppercase mb-1">{item.badge}</span>}
                <div className="text-xs font-black text-white">{item.title}</div>
                <div className="text-[11px] text-neutral-400">{item.subtitle}</div>
                <div className="mt-1.5 flex items-center gap-2">
                  {item.price && <span className="text-xs font-black text-[#ff7733]">{item.price}</span>}
                  <span className="px-2.5 py-1 rounded-lg bg-[#ff5500] text-white text-[10px] font-black uppercase">{item.ctaLabel} →</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 3. Destinatários e canais */}
      <section className="p-4 rounded-2xl bg-[#11141c] border border-[#222736] space-y-3">
        <h4 className="text-xs font-black uppercase text-white">3. Para quem e por onde</h4>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <label className={`p-3 rounded-xl border cursor-pointer flex items-start gap-2.5 ${audience === 'all' ? 'bg-[#ff5500]/10 border-[#ff5500]/60' : 'bg-[#0d0f14] border-[#262b3b]'}`}>
            <input type="radio" checked={audience === 'all'} onChange={() => setAudience('all')} className="mt-0.5 accent-[#ff5500]" />
            <div>
              <div className="text-xs font-black text-white flex items-center gap-1.5"><Users className="w-3.5 h-3.5" /> Todos os clientes ativos</div>
              <div className="text-[11px] text-neutral-400">{activeSubscribersCount} cliente(s) na sua lista (aba Clientes)</div>
            </div>
          </label>
          <label className={`p-3 rounded-xl border cursor-pointer flex items-start gap-2.5 ${audience === 'pick' ? 'bg-[#ff5500]/10 border-[#ff5500]/60' : 'bg-[#0d0f14] border-[#262b3b]'}`}>
            <input type="radio" checked={audience === 'pick'} onChange={() => setAudience('pick')} className="mt-0.5 accent-[#ff5500]" />
            <div>
              <div className="text-xs font-black text-white flex items-center gap-1.5"><MousePointerClick className="w-3.5 h-3.5" /> Escolher clientes</div>
              <div className="text-[11px] text-neutral-400">Marque um a um quem vai receber</div>
            </div>
          </label>
          <label className={`p-3 rounded-xl border cursor-pointer flex items-start gap-2.5 ${audience === 'list' ? 'bg-[#ff5500]/10 border-[#ff5500]/60' : 'bg-[#0d0f14] border-[#262b3b]'}`}>
            <input type="radio" checked={audience === 'list'} onChange={() => setAudience('list')} className="mt-0.5 accent-[#ff5500]" />
            <div>
              <div className="text-xs font-black text-white flex items-center gap-1.5"><Upload className="w-3.5 h-3.5" /> Lista de clientes específica</div>
              <div className="text-[11px] text-neutral-400">Cole os e-mails ou envie um CSV exportado da plataforma de vendas</div>
            </div>
          </label>
        </div>

        {audience === 'pick' && (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[180px]">
                <Search className="w-3.5 h-3.5 text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input className={`${inputCls} pl-8`} placeholder="Buscar por nome ou e-mail" value={pickSearch} onChange={(e) => setPickSearch(e.target.value)} />
              </div>
              <select className={`${inputCls.replace('w-full ', '')} w-auto`} value={pickSource} onChange={(e) => setPickSource(e.target.value as typeof pickSource)}>
                <option value="all">Todas as origens</option>
                <option value="picked">Só os selecionados</option>
                <option value="import">Importados</option>
                <option value="login">Fizeram login</option>
                <option value="manual">Adicionados à mão</option>
              </select>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={() => setManyPicked(filteredClients.map((c) => c.email), true)} className="px-3 py-1.5 rounded-xl bg-[#181b25] border border-[#262b3b] text-[11px] font-bold text-neutral-200 cursor-pointer">
                Marcar {filteredClients.length === clients.length ? 'todos' : 'os filtrados'} ({filteredClients.length})
              </button>
              <button type="button" onClick={() => setManyPicked(filteredClients.map((c) => c.email), false)} className="px-3 py-1.5 rounded-xl bg-[#181b25] border border-[#262b3b] text-[11px] font-bold text-neutral-200 cursor-pointer">
                Desmarcar {filteredClients.length === clients.length ? 'todos' : 'os filtrados'}
              </button>
              <span className="text-[11px] font-black text-[#ff7733]">{picked.size} selecionado(s)</span>
            </div>
            <div className="max-h-[320px] overflow-y-auto rounded-xl border border-[#262b3b] divide-y divide-[#1c2030]">
              {filteredClients.length === 0 && <div className="p-3 text-[11px] text-neutral-500">Nenhum cliente encontrado.</div>}
              {filteredClients.slice(0, 500).map((c) => (
                <label key={c.email} className={`flex items-center gap-2.5 px-3 py-2 cursor-pointer ${picked.has(c.email) ? 'bg-[#ff5500]/10' : 'bg-[#0d0f14] hover:bg-[#141824]'}`}>
                  <input type="checkbox" checked={picked.has(c.email)} onChange={() => togglePick(c.email)} className="accent-[#ff5500]" />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white truncate">{c.name}</div>
                    <div className="text-[11px] text-neutral-400 truncate">{c.email}</div>
                  </div>
                </label>
              ))}
              {filteredClients.length > 500 && (
                <div className="p-2 text-[11px] text-neutral-500">Mostrando 500 de {filteredClients.length}. Use a busca para achar os outros (ou "Marcar os filtrados").</div>
              )}
            </div>
          </div>
        )}

        {audience === 'list' && (
          <div className="space-y-2">
            <textarea
              className={`${inputCls} min-h-[110px] font-mono`}
              placeholder={'Um por linha. Aceita:\nmaria@email.com\nJoão Silva, joao@email.com\nCSV com colunas nome,email,telefone'}
              value={recipientsText}
              onChange={(e) => {
                setRecipientsText(e.target.value);
                setListCheck(null);
              }}
            />
            <div className="flex items-center gap-2 flex-wrap">
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.txt,text/csv,text/plain"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void handleFileUpload(f);
                  e.target.value = '';
                }}
              />
              <button type="button" onClick={() => fileInputRef.current?.click()} className="px-3 py-1.5 rounded-xl bg-[#181b25] border border-[#262b3b] text-[11px] font-bold text-neutral-200 flex items-center gap-1.5 cursor-pointer">
                <Upload className="w-3.5 h-3.5" /> Enviar arquivo CSV
              </button>
              <button type="button" onClick={() => void handleCheckList()} disabled={!recipientsText.trim()} className="px-3 py-1.5 rounded-xl bg-[#181b25] border border-[#262b3b] text-[11px] font-bold text-neutral-200 disabled:opacity-40 cursor-pointer">
                Verificar lista
              </button>
              {listCheck && (
                <span className="text-[11px] font-bold text-emerald-300">
                  {listCheck.validCount} e-mail(s) válido(s)
                  {listCheck.blockedCount > 0 ? ` • ${listCheck.blockedCount} cancelaram inscrição e serão ignorados` : ''}
                </span>
              )}
            </div>
            <label className="flex items-center gap-2 text-[11px] text-neutral-300 cursor-pointer">
              <input type="checkbox" checked={saveToList} onChange={(e) => setSaveToList(e.target.checked)} className="accent-[#ff5500]" />
              Salvar estes contatos na minha lista de clientes (para os próximos disparos)
            </label>
          </div>
        )}

        <div className="flex flex-wrap gap-4 pt-1">
          <label className="flex items-center gap-2 text-xs font-bold text-white cursor-pointer">
            <input type="checkbox" checked={sendEmail} onChange={(e) => setSendEmail(e.target.checked)} className="accent-[#ff5500]" />
            <Mail className="w-3.5 h-3.5 text-[#ff7733]" /> Enviar por e-mail
          </label>
          <label className="flex items-center gap-2 text-xs font-bold text-white cursor-pointer">
            <input type="checkbox" checked={showInApp} onChange={(e) => setShowInApp(e.target.checked)} className="accent-[#ff5500]" />
            <Bell className="w-3.5 h-3.5 text-[#ff7733]" /> Mostrar no sino de notificações da plataforma
          </label>
        </div>
        {sendEmail && !providerReady && (
          <p className="text-[11px] text-amber-300">
            O provedor de e-mail ainda não está configurado: o aviso na plataforma funciona, mas os e-mails não serão enviados.
          </p>
        )}
      </section>

      {/* 4. Enviar */}
      <section className="p-4 rounded-2xl bg-[#11141c] border border-[#ff5500]/30 flex flex-col lg:flex-row lg:items-center gap-3 justify-between">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <input className={`${inputCls} max-w-xs`} placeholder="seu@email.com" value={testEmail} onChange={(e) => setTestEmail(e.target.value)} />
          <button
            type="button"
            onClick={() => void postBroadcast('test')}
            disabled={sending !== null}
            className="shrink-0 px-3 py-2 rounded-xl bg-[#181b25] border border-[#262b3b] text-xs font-bold text-white flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
          >
            {sending === 'test' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Mail className="w-3.5 h-3.5" />}
            Enviar teste
          </button>
        </div>
        <button
          type="button"
          onClick={() => {
            const problem = validateBeforeSend();
            if (problem) showToast('err', problem);
            else setConfirmOpen(true);
          }}
          disabled={sending !== null}
          className="px-5 py-2.5 rounded-xl bg-[#ff5500] hover:bg-[#ff661a] text-white text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-[#ff5500]/25 disabled:opacity-50 cursor-pointer"
        >
          <Send className="w-4 h-4" />
          Disparar agora
        </button>
      </section>

      {/* Avisos publicados */}
      <section className="space-y-2">
        <h4 className="text-xs font-black uppercase text-white flex items-center gap-2">
          <Bell className="w-3.5 h-3.5 text-[#ff7733]" />
          Avisos ativos no sino da plataforma ({notices.length})
        </h4>
        {notices.length === 0 && <p className="text-[11px] text-neutral-500">Nenhum aviso publicado ainda.</p>}
        {notices.map((n) => (
          <div key={n.id} className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#0d0f14] border border-[#262b3b]">
            <div className="min-w-0">
              <div className="text-xs font-bold text-white truncate">{n.headline}</div>
              <div className="text-[10px] text-neutral-500">
                {new Date(n.createdAt).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })} • {n.items.length} item(ns)
              </div>
            </div>
            <button
              type="button"
              onClick={() => void handleDeleteNotice(n.id)}
              className="p-2 rounded-lg text-neutral-400 hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
              title="Remover aviso da plataforma"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </section>

      {confirmOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm" onClick={() => setConfirmOpen(false)}>
          <div className="w-full max-w-md p-5 rounded-2xl bg-[#13151a] border border-[#ff5500]/50 space-y-4 text-left" onClick={(e) => e.stopPropagation()}>
            <h4 className="text-sm font-black uppercase text-white">Confirmar disparo</h4>
            <ul className="text-xs text-neutral-300 space-y-1.5">
              <li className="flex gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" /> {selectedItems.length} item(ns): {selectedItems.map((i) => i.title).join(', ')}</li>
              {sendEmail && <li className="flex gap-2"><Mail className="w-4 h-4 text-[#ff7733] shrink-0" /> E-mail para {recipientsLabel}</li>}
              {showInApp && <li className="flex gap-2"><Bell className="w-4 h-4 text-[#ff7733] shrink-0" /> Aviso no sino para todos os membros</li>}
            </ul>
            <div className="flex gap-2 justify-end">
              <button type="button" onClick={() => setConfirmOpen(false)} className="px-4 py-2 rounded-xl bg-[#181b25] text-xs font-bold text-neutral-300 cursor-pointer">
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => void postBroadcast('real')}
                disabled={sending !== null}
                className="px-4 py-2 rounded-xl bg-[#ff5500] text-white text-xs font-black uppercase flex items-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                {sending === 'real' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                Confirmar e disparar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
