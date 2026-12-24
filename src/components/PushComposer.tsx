import React, { useCallback, useEffect, useState } from 'react';
import { BellRing, Send, Smartphone, Loader2, Users, History } from 'lucide-react';
import { getThisDeviceEndpoint } from './PushOptIn';

interface PushHistoryItem {
  id: string;
  createdAt: string;
  title: string;
  body: string;
  url: string;
  total: number;
  sent: number;
  failed: number;
  removed: number;
  test: boolean;
}

interface PushComposerProps {
  adminToken: string;
  showToast: (type: 'ok' | 'err', text: string) => void;
}

const LINKS = [
  { id: 'loja', label: 'Nossa Loja Exclusiva para Membros', url: '/?aba=loja' },
  { id: 'lancamentos', label: 'Lançamentos (catálogo)', url: '/?aba=lancamentos' },
  { id: 'aceleradores', label: 'Aceleradores', url: '/?aba=aceleradores' },
  { id: 'metodo', label: 'Método ML & Shopee', url: '/metodo-ml-shopee' },
  { id: 'custom', label: 'Outro link…', url: '' },
];

const TEMPLATES = [
  { title: '🔥 Novos modelos na Nossa Loja Exclusiva para Membros', body: 'Acabaram de chegar modelos novos prontos para imprimir. Toque para ver.' },
  { title: '🧶 Coleção Crochês na Mesa', body: '43 bonecos com textura de crochê já disponíveis para baixar.' },
  { title: '⚽ Mascotes de futebol chegaram', body: 'Galo, Urubu, Porco, Mosqueteiro e mais: arquivos prontos na plataforma.' },
];

export const PushComposer: React.FC<PushComposerProps> = ({ adminToken, showToast }) => {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [linkId, setLinkId] = useState('loja');
  const [customUrl, setCustomUrl] = useState('');
  const [image, setImage] = useState('');
  const [subscribers, setSubscribers] = useState<number | null>(null);
  const [history, setHistory] = useState<PushHistoryItem[]>([]);
  const [sending, setSending] = useState<'test' | 'all' | null>(null);
  const [confirmAll, setConfirmAll] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/push', { headers: { Authorization: `Bearer ${adminToken}` } });
      if (!res.ok) return;
      const data = (await res.json()) as { subscribers: number; history: PushHistoryItem[] };
      setSubscribers(data.subscribers);
      setHistory(data.history || []);
    } catch {
      // ignore
    }
  }, [adminToken]);

  useEffect(() => {
    void load();
  }, [load]);

  const url = linkId === 'custom' ? customUrl.trim() : LINKS.find((l) => l.id === linkId)?.url || '/';

  const send = async (test: boolean) => {
    if (!title.trim() || !body.trim()) {
      showToast('err', 'Preencha o título e a mensagem.');
      return;
    }
    const testEndpoint = getThisDeviceEndpoint();
    if (test && !testEndpoint) {
      showToast('err', 'Ative as notificações neste aparelho (quadro no topo das Configurações) para receber o teste.');
      return;
    }
    setSending(test ? 'test' : 'all');
    try {
      const res = await fetch('/api/admin/push/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
        body: JSON.stringify({ title, body, url, image, test, testEndpoint: test ? testEndpoint : undefined }),
      });
      const data = (await res.json()) as {
        error?: string;
        result?: { total: number; sent: number; failed: number };
        subscribers?: number;
        history?: PushHistoryItem[];
      };
      if (!res.ok || !data.result) throw new Error(data.error || 'Falha no envio.');
      if (typeof data.subscribers === 'number') setSubscribers(data.subscribers);
      if (data.history) setHistory(data.history);
      if (test) {
        showToast(data.result.sent ? 'ok' : 'err', data.result.sent ? 'Teste enviado para este aparelho.' : 'Este aparelho não recebeu. Desative e ative as notificações de novo.');
      } else {
        showToast('ok', `Notificação enviada para ${data.result.sent} de ${data.result.total} aparelhos.`);
      }
    } catch (err) {
      showToast('err', (err as Error).message);
    } finally {
      setSending(null);
      setConfirmAll(false);
    }
  };

  const input =
    'w-full rounded-xl bg-ink border border-edge px-3 py-2.5 text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-neon';

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <div className="inline-flex items-center gap-2 rounded-xl bg-raised px-3 py-2 text-xs font-bold text-neutral-200">
          <Users className="w-4 h-4 text-neon" />
          {subscribers === null ? 'Carregando…' : `${subscribers} aparelho${subscribers === 1 ? '' : 's'} com notificação ativa`}
        </div>
        <p className="text-xs text-neutral-400">Os membros ativam pelo quadro verde no topo do catálogo e da Nossa Loja Exclusiva para Membros.</p>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <div className="space-y-3 rounded-2xl border border-edge bg-panel p-4 sm:p-5">
          <div className="flex flex-wrap gap-2">
            {TEMPLATES.map((t) => (
              <button
                key={t.title}
                type="button"
                onClick={() => {
                  setTitle(t.title);
                  setBody(t.body);
                }}
                className="px-3 py-1.5 rounded-lg bg-raised hover:bg-edge text-[11px] font-bold text-neutral-200 cursor-pointer"
              >
                {t.title}
              </button>
            ))}
          </div>
          <label className="block">
            <span className="text-xs font-bold text-neutral-300">Título ({title.length}/60)</span>
            <input className={`${input} mt-1`} maxLength={60} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="🔥 Novos modelos na Nossa Loja Exclusiva para Membros" />
          </label>
          <label className="block">
            <span className="text-xs font-bold text-neutral-300">Mensagem ({body.length}/160)</span>
            <textarea className={`${input} mt-1 min-h-[80px]`} maxLength={160} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Toque para ver os lançamentos de hoje." />
          </label>
          <label className="block">
            <span className="text-xs font-bold text-neutral-300">Ao tocar, abrir</span>
            <select className={`${input} mt-1`} value={linkId} onChange={(e) => setLinkId(e.target.value)}>
              {LINKS.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.label}
                </option>
              ))}
            </select>
          </label>
          {linkId === 'custom' && (
            <input className={input} value={customUrl} onChange={(e) => setCustomUrl(e.target.value)} placeholder="https://… ou /caminho" />
          )}
          <label className="block">
            <span className="text-xs font-bold text-neutral-300">Imagem grande (opcional, aparece no Android)</span>
            <input className={`${input} mt-1`} value={image} onChange={(e) => setImage(e.target.value)} placeholder="https://… (imagem 2:1, ex. 1024×512)" />
          </label>

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={() => send(true)}
              disabled={sending !== null}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-raised hover:bg-edge border border-edge text-white text-sm font-bold disabled:opacity-60 cursor-pointer"
            >
              {sending === 'test' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Smartphone className="w-4 h-4" />}
              Enviar teste para este aparelho
            </button>
            {!confirmAll ? (
              <button
                type="button"
                onClick={() => setConfirmAll(true)}
                disabled={sending !== null || !subscribers}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-neon hover:bg-[#ff7d1f] text-black text-sm font-black disabled:opacity-50 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                Enviar para todos ({subscribers || 0})
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => send(false)}
                  disabled={sending !== null}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-sm font-black disabled:opacity-60 cursor-pointer"
                >
                  {sending === 'all' ? <Loader2 className="w-4 h-4 animate-spin" /> : <BellRing className="w-4 h-4" />}
                  Confirmar envio para {subscribers} aparelhos
                </button>
                <button type="button" onClick={() => setConfirmAll(false)} className="text-xs font-bold text-neutral-400 hover:text-white cursor-pointer">
                  Cancelar
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Prévia de como chega no celular */}
        <div className="rounded-2xl border border-edge bg-gradient-to-b from-raised to-ink p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 mb-3">Prévia no celular</p>
          <div className="rounded-2xl bg-white/95 text-black p-3 shadow-xl">
            <div className="flex items-center gap-2 text-[11px] text-neutral-600">
              <img src="/pwa-192x192.png" alt="" className="w-4 h-4 rounded" />
              <span className="font-semibold">Central 3D</span>
              <span>• agora</span>
            </div>
            <p className="mt-1.5 text-[13px] font-bold leading-tight">{title || 'Título da notificação'}</p>
            <p className="text-[12px] text-neutral-700 leading-snug">{body || 'Mensagem curta que aparece na tela do celular.'}</p>
            {image && <img src={image} alt="" className="mt-2 w-full rounded-lg object-cover aspect-[2/1]" />}
          </div>
          <p className="mt-3 text-[11px] text-neutral-500">Ao tocar abre: {url || '/'}</p>
        </div>
      </div>

      {history.length > 0 && (
        <div className="rounded-2xl border border-edge bg-panel p-4 sm:p-5">
          <p className="flex items-center gap-2 text-sm font-black text-white mb-3">
            <History className="w-4 h-4 text-neon" /> Enviadas
          </p>
          <div className="space-y-2">
            {history.slice(0, 15).map((h) => (
              <div key={h.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-ink px-3 py-2">
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white truncate">
                    {h.test && <span className="mr-1.5 rounded bg-neutral-700 px-1.5 py-0.5 text-[10px]">TESTE</span>}
                    {h.title}
                  </p>
                  <p className="text-[11px] text-neutral-400">{new Date(h.createdAt).toLocaleString('pt-BR')}</p>
                </div>
                <p className="text-[11px] font-bold text-neutral-300">
                  {h.sent}/{h.total} entregues{h.removed ? ` • ${h.removed} inativos removidos` : ''}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default PushComposer;
