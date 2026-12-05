import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Bot, Send, X, Sparkles, ArrowRight, RotateCcw, Loader2 } from 'lucide-react';
import type { ModelItem } from '../data/catalogMeta';
import { ResilientImg } from './ResilientImg';

interface OfferCard {
  id: string;
  title: string;
  subtitle: string;
  price?: string;
  url: string;
  ctaLabel: string;
  kind: 'produtos' | 'plataformas' | 'aceleradores';
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  models?: ModelItem[];
  offers?: OfferCard[];
  isError?: boolean;
}

interface AIAssistantProps {
  memberName: string;
  onOpenModel: (model: ModelItem) => void;
  onOpenChange?: (open: boolean) => void;
}

const STORAGE_KEY = 'central3d_ai_chat_v1';

const SUGGESTIONS = [
  'Tem modelo do Pikachu?',
  'Quais modelos vendem mais no Natal?',
  'Como calcular o preço de uma peça?',
  'Minha impressão está soltando da mesa',
];

const OFFER_KIND_LABEL: Record<OfferCard['kind'], string> = {
  produtos: 'Produto',
  plataformas: 'Plataforma Exclusiva',
  aceleradores: 'Acelerador',
};

function newId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Formatação simples e segura: **negrito**, listas com "-" e quebras de linha. */
function renderRichText(text: string): React.ReactNode {
  const renderInline = (line: string, keyBase: string) =>
    line.split(/(\*\*[^*]+\*\*)/g).map((chunk, i) =>
      chunk.startsWith('**') && chunk.endsWith('**') ? (
        <strong key={`${keyBase}-${i}`} className="text-white font-bold">
          {chunk.slice(2, -2)}
        </strong>
      ) : (
        <React.Fragment key={`${keyBase}-${i}`}>{chunk.replace(/\*/g, '')}</React.Fragment>
      )
    );

  const blocks: React.ReactNode[] = [];
  let listItems: string[] = [];
  const flushList = () => {
    if (listItems.length === 0) return;
    const items = listItems;
    blocks.push(
      <ul key={`ul-${blocks.length}`} className="list-disc pl-4 space-y-0.5">
        {items.map((item, i) => (
          <li key={i}>{renderInline(item, `li-${blocks.length}-${i}`)}</li>
        ))}
      </ul>
    );
    listItems = [];
  };

  text.split('\n').forEach((rawLine, idx) => {
    const line = rawLine.trimEnd();
    const listMatch = /^\s*(?:[-*•]|\d+[.)])\s+(.*)$/.exec(line);
    if (listMatch) {
      listItems.push(listMatch[1]);
      return;
    }
    flushList();
    if (!line.trim()) return;
    blocks.push(
      <p key={`p-${idx}`}>{renderInline(line.replace(/^#+\s*/, ''), `p-${idx}`)}</p>
    );
  });
  flushList();
  return <div className="space-y-1.5">{blocks}</div>;
}

export const AIAssistant: React.FC<AIAssistantProps> = ({ memberName, onOpenModel, onOpenChange }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    try {
      const saved = sessionStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved) as ChatMessage[];
    } catch {
      // ignore
    }
    return [];
  });
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const firstName = (memberName || '').trim().split(/\s+/)[0] || 'Membro';

  useEffect(() => {
    let cancelled = false;
    fetch('/api/ai/status')
      .then((r) => (r.ok ? r.json() : { enabled: false }))
      .then((d: { enabled?: boolean }) => !cancelled && setEnabled(Boolean(d.enabled)))
      .catch(() => !cancelled && setEnabled(false));
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-30)));
    } catch {
      // ignore
    }
  }, [messages]);

  useEffect(() => {
    if (!isOpen) return;
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, loading, isOpen]);

  useEffect(() => {
    if (isOpen) globalThis.setTimeout(() => inputRef.current?.focus(), 80);
    onOpenChange?.(isOpen);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const sendMessage = useCallback(
    async (textToSend: string) => {
      const text = textToSend.trim();
      if (!text || loading) return;
      const userMsg: ChatMessage = { id: newId(), role: 'user', text };
      const nextMessages = [...messages.filter((m) => !m.isError), userMsg];
      setMessages(nextMessages);
      setInput('');
      setLoading(true);
      try {
        const res = await fetch('/api/ai/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            memberName,
            messages: nextMessages.map((m) => ({ role: m.role, text: m.text })),
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || 'Não consegui responder agora.');
        setMessages((prev) => [
          ...prev,
          {
            id: newId(),
            role: 'assistant',
            text: String(data.reply || ''),
            models: Array.isArray(data.models) ? data.models : [],
            offers: Array.isArray(data.offers) ? data.offers : [],
          },
        ]);
      } catch (err) {
        setMessages((prev) => [
          ...prev,
          {
            id: newId(),
            role: 'assistant',
            text: err instanceof Error ? err.message : 'Não consegui responder agora.',
            isError: true,
          },
        ]);
      } finally {
        setLoading(false);
      }
    },
    [loading, messages, memberName]
  );

  // Sem chave configurada na Vercel: não mostra o botão para os membros
  if (enabled !== true) return null;

  return (
    <>
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="fixed right-4 bottom-20 lg:bottom-6 z-40 flex items-center gap-2 pl-3 pr-4 py-3 rounded-full bg-gradient-to-r from-[#ff5500] to-[#ff7a1a] text-white shadow-[0_12px_32px_rgba(255,85,0,0.45)] hover:scale-105 active:scale-95 transition-transform cursor-pointer"
          aria-label="Abrir Assistente 3D com IA"
        >
          <Sparkles className="w-5 h-5 stroke-[2.5]" />
          <span className="text-xs font-black uppercase tracking-wide">Assistente IA</span>
        </button>
      )}

      {isOpen && (
        <div
          className="fixed z-50 inset-x-0 bottom-0 top-14 sm:inset-auto sm:right-4 sm:bottom-20 lg:bottom-6 sm:w-[400px] sm:h-[600px] sm:max-h-[calc(100vh-6rem)] flex flex-col bg-[#101217] border border-[#262933] sm:rounded-2xl rounded-t-2xl shadow-[0_24px_60px_rgba(0,0,0,0.8)] overflow-hidden text-left"
          role="dialog"
          aria-label="Assistente 3D com IA"
        >
          <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-[#262933] bg-[#0b0c10]">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-[#ff5500]/15 border border-[#ff5500]/40 flex items-center justify-center shrink-0">
                <Bot className="w-5 h-5 text-[#ff6a1a]" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-black text-white uppercase tracking-wide truncate">Assistente 3D</div>
                <div className="text-[11px] text-emerald-400 font-semibold">IA online • acervo + dicas + vendas</div>
              </div>
            </div>
            <div className="flex items-center gap-1">
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={() => setMessages([])}
                  className="p-2 rounded-lg text-neutral-400 hover:text-white hover:bg-white/5 cursor-pointer"
                  title="Nova conversa"
                  aria-label="Nova conversa"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-2 rounded-lg text-neutral-400 hover:text-white hover:bg-white/5 cursor-pointer"
                aria-label="Fechar"
              >
                <X className="w-4 h-4 stroke-[2.5]" />
              </button>
            </div>
          </div>

          <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-4 text-[13px] leading-relaxed">
            {messages.length === 0 && (
              <div className="space-y-4">
                <div className="rounded-2xl bg-[#171a22] border border-[#262933] p-3.5 text-neutral-300">
                  Olá, <strong className="text-white">{firstName}</strong>! Sou a IA da Central 3D. Posso{' '}
                  <strong className="text-white">achar modelos no acervo</strong>, tirar dúvidas de impressão e te
                  ajudar a <strong className="text-white">precificar e vender</strong>. O que você precisa?
                </div>
                <div className="flex flex-wrap gap-2">
                  {SUGGESTIONS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => void sendMessage(s)}
                      className="px-3 py-1.5 rounded-full border border-[#ff5500]/40 bg-[#ff5500]/10 text-[#ff8a3d] text-xs font-semibold hover:bg-[#ff5500]/20 cursor-pointer"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((m) =>
              m.role === 'user' ? (
                <div key={m.id} className="flex justify-end">
                  <div className="max-w-[85%] rounded-2xl rounded-br-md bg-[#ff5500] text-white px-3.5 py-2 whitespace-pre-wrap break-words">
                    {m.text}
                  </div>
                </div>
              ) : (
                <div key={m.id} className="space-y-2.5">
                  <div
                    className={`max-w-[92%] rounded-2xl rounded-bl-md px-3.5 py-2.5 break-words ${
                      m.isError
                        ? 'bg-red-500/10 border border-red-500/30 text-red-300'
                        : 'bg-[#171a22] border border-[#262933] text-neutral-300'
                    }`}
                  >
                    {renderRichText(m.text)}
                  </div>

                  {m.models && m.models.length > 0 && (
                    <div className="grid grid-cols-2 gap-2">
                      {m.models.map((model) => {
                        const img = model.thumbnailUrl || model.imageUrl || model.images?.[0] || '';
                        return (
                          <button
                            key={model.id}
                            type="button"
                            onClick={() => onOpenModel(model)}
                            className="group text-left rounded-xl overflow-hidden border border-[#262933] bg-[#14161c] hover:border-[#ff5500]/60 transition-colors cursor-pointer"
                          >
                            <div className="aspect-square bg-[#0b0c0e] overflow-hidden">
                              {img ? (
                                <ResilientImg
                                  rawSrc={img}
                                  targetWidth={320}
                                  alt={model.title}
                                  loading="lazy"
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-neutral-600 text-[10px] font-bold">
                                  STL
                                </div>
                              )}
                            </div>
                            <div className="p-2 space-y-0.5">
                              <div className="text-[11px] font-bold text-white leading-tight line-clamp-2">{model.title}</div>
                              <div className="text-[10px] text-[#ff8a3d] font-bold uppercase">Ver e baixar →</div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {m.offers && m.offers.length > 0 && (
                    <div className="space-y-2">
                      {m.offers.map((offer) => (
                        <a
                          key={offer.id}
                          href={offer.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center justify-between gap-3 rounded-xl border border-[#ff5500]/40 bg-gradient-to-r from-[#ff5500]/10 to-transparent px-3 py-2.5 hover:border-[#ff5500] transition-colors"
                        >
                          <div className="min-w-0">
                            <div className="text-[9px] font-black uppercase tracking-wider text-[#ff8a3d]">
                              {OFFER_KIND_LABEL[offer.kind] || 'Oferta'}
                              {offer.price ? ` • ${offer.price}` : ''}
                            </div>
                            <div className="text-xs font-bold text-white truncate">{offer.title}</div>
                          </div>
                          <span className="shrink-0 inline-flex items-center gap-1 text-[10px] font-black uppercase text-white bg-[#ff5500] rounded-lg px-2.5 py-1.5">
                            {offer.ctaLabel || 'Ver'}
                            <ArrowRight className="w-3 h-3" />
                          </span>
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              )
            )}

            {loading && (
              <div className="flex items-center gap-2 text-neutral-400 text-xs">
                <Loader2 className="w-4 h-4 animate-spin text-[#ff6a1a]" />
                Pensando...
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage(input);
            }}
            className="border-t border-[#262933] bg-[#0b0c10] p-3 flex items-end gap-2"
          >
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value.slice(0, 1500))}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void sendMessage(input);
                }
              }}
              rows={1}
              placeholder="Pergunte sobre modelos ou impressão"
              className="flex-1 resize-none max-h-28 rounded-xl bg-[#171a22] border border-[#262933] focus:border-[#ff5500]/60 outline-none px-3 py-2.5 text-[13px] text-white placeholder:text-neutral-500"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="shrink-0 w-10 h-10 rounded-xl bg-[#ff5500] text-white flex items-center justify-center disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer hover:bg-[#ff6a1a]"
              aria-label="Enviar"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
};
