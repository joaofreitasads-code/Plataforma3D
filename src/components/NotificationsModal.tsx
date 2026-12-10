import React from 'react';
import { X, Rocket, ArrowRight, Layers, ShoppingBag } from 'lucide-react';
import { VIP_DRIVE_MAIN_URL } from '../data/catalogMeta';
import { DAILY_APP_NOTICES } from '../data/dailyNotifications';
import type { BroadcastNotice } from '../hooks/useBroadcastNotices';

interface NotificationsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenAccelerators?: () => void;
  onOpenPlatforms?: () => void;
  /** Avisos enviados pelo dono no "Disparo Personalizado" */
  broadcastNotices?: BroadcastNotice[];
}

function formatNoticeDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'America/Sao_Paulo',
    }).format(new Date(iso));
  } catch {
    return '';
  }
}

export const NotificationsModal: React.FC<NotificationsModalProps> = ({
  isOpen,
  onClose,
  onOpenAccelerators,
  onOpenPlatforms,
  broadcastNotices = [],
}) => {
  if (!isOpen) return null;

  const EXTRA_NOTICES = [
    {
      id: 'extra-mini-catolicos',
      tag: 'MINI CATÓLICOS NA MESA',
      title: '11 Novos Mini Católicos com Fotos e Arquivos 3MF',
      desc: 'São José com Menino Jesus, Padre Pio, São Miguel Arcanjo, Sagrado Coração, N. Sra. Aparecida, Carlo Acutis, São Bento, São Camilo, Anjo da Guarda e Moisés.',
      time: 'Novidade',
      isNew: true,
    },
    {
      id: 'extra-1',
      tag: 'POKÉMON 3D',
      title: '38 Modelos Clássicos Adicionados com Fotos e STLs',
      desc: 'Ivysaur Pokébola, Charizard, Blastoise, Gengar, Gyarados, Abra, Haunter, Eeveelutions, Onix e muito mais com download direto do Drive.',
      time: 'Acervo VIP',
      isNew: false,
    },
    {
      id: 'extra-2',
      tag: 'CROCHÊS NA MESA',
      title: '43 Novos Modelos Coleção Crochês na Mesa',
      desc: 'Stitch, Sonic, Pikachu, Capivara, Deadpool, Homem-Aranha, Mario, Luigi, Garfield e dezenas de modelos prontos para imprimir.',
      time: 'Acervo VIP',
      isNew: false,
    },
  ];

  const handleNoticeAction = (targetTab: 'catalog' | 'plataformas' | 'aceleradores') => {
    if (targetTab === 'plataformas' && onOpenPlatforms) {
      onOpenPlatforms();
    } else if (onOpenAccelerators) {
      onOpenAccelerators();
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-md overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-lg bg-[#13151a] border border-[#262933] rounded-2xl shadow-2xl text-left overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#262933] bg-[#0d0e12]">
          <div className="space-y-0.5">
            <h3 className="text-sm font-black text-white uppercase tracking-wider">
              3 Notificações Diárias & Novidades
            </h3>
            <span className="text-[11px] text-neutral-400">
              Produtos, Plataformas Exclusivas e Aceleradores da Central 3D
            </span>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-xl border border-[#262933] bg-[#181a20] text-neutral-300 hover:text-white transition-all cursor-pointer"
            aria-label="Fechar"
          >
            <X className="w-4 h-4 stroke-[2.5]" />
          </button>
        </div>

        <div className="p-5 space-y-3.5 max-h-[70vh] overflow-y-auto">
          {broadcastNotices.map((b) => (
            <div
              key={b.id}
              className="p-3.5 rounded-2xl border border-[#ff6600] bg-gradient-to-br from-[#ff5500]/15 to-[#181a20] shadow-md shadow-[#ff6600]/15 text-left"
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="text-[10px] font-mono font-black uppercase text-white bg-[#ff6600] px-2 py-0.5 rounded-full">
                  {b.categoryTag}
                </span>
                <span className="text-[10px] font-mono text-neutral-400">{formatNoticeDate(b.createdAt)}</span>
              </div>
              <h4 className="text-xs font-black text-white mb-1 uppercase">{b.headline}</h4>
              <p className="text-[11px] text-neutral-300 leading-relaxed font-medium whitespace-pre-line">{b.introText}</p>
              <div className="mt-3 space-y-2">
                {b.items.map((item) => (
                  <a
                    key={item.id}
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between gap-3 rounded-xl bg-[#13151a] border border-[#262933] hover:border-[#ff6600]/70 px-3 py-2 transition"
                  >
                    <div className="min-w-0">
                      <div className="text-[11px] font-black text-white truncate">{item.title}</div>
                      {(item.badge || item.price) && (
                        <div className="text-[10px] font-bold text-[#ff8a3d] uppercase">
                          {[item.badge, item.price].filter(Boolean).join(' • ')}
                        </div>
                      )}
                    </div>
                    <span className="shrink-0 inline-flex items-center gap-1 text-[10px] font-black uppercase text-white bg-[#ff5500] rounded-lg px-2.5 py-1.5">
                      {item.ctaLabel || 'Ver'}
                      <ArrowRight className="w-3 h-3" />
                    </span>
                  </a>
                ))}
              </div>
            </div>
          ))}

          {DAILY_APP_NOTICES.map((n) => {
            const Icon =
              n.slotId === 'afternoon'
                ? Layers
                : n.slotId === 'morning'
                ? ShoppingBag
                : Rocket;
            return (
              <div
                key={n.id}
                className="p-3.5 rounded-2xl border border-[#ff6600]/60 bg-[#181a20] shadow-md shadow-[#ff6600]/10 transition-all text-left"
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-[10px] font-mono font-black uppercase text-white bg-[#ff6600] px-2 py-0.5 rounded-full">
                    {n.tag}
                  </span>
                  <span className="text-[10px] font-mono text-neutral-400">{n.timeLabel}</span>
                </div>
                <h4 className="text-xs font-black text-white mb-1 uppercase">{n.title}</h4>
                <p className="text-[11px] text-neutral-300 leading-relaxed font-medium">{n.desc}</p>
                <button
                  type="button"
                  onClick={() => handleNoticeAction(n.targetTab)}
                  className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#ff5500] hover:bg-[#ff661a] text-white text-[11px] font-black uppercase tracking-wider transition cursor-pointer shadow-md shadow-[#ff5500]/25"
                >
                  <Icon className="w-3.5 h-3.5 stroke-[2.5]" />
                  <span>{n.ctaLabel}</span>
                  <ArrowRight className="w-3.5 h-3.5 stroke-[2.5]" />
                </button>
              </div>
            );
          })}

          {EXTRA_NOTICES.map((n) => (
            <div
              key={n.id}
              className="p-3.5 rounded-2xl border border-[#262933] bg-[#13151a] transition-all text-left"
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="text-[10px] font-mono font-black uppercase text-neutral-200 bg-[#232734] px-2 py-0.5 rounded-full">
                  {n.tag}
                </span>
                <span className="text-[10px] font-mono text-neutral-400">{n.time}</span>
              </div>
              <h4 className="text-xs font-black text-white mb-1 uppercase">{n.title}</h4>
              <p className="text-[11px] text-neutral-300 leading-relaxed font-medium">{n.desc}</p>
            </div>
          ))}
        </div>

        <div className="px-5 py-3.5 border-t border-[#262933] bg-[#0d0e12] flex items-center justify-between">
          <span className="text-[11px] font-mono text-neutral-400">3 alertas diários por e-mail e app</span>
          <a
            href={VIP_DRIVE_MAIN_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-black text-white bg-[#ff6600] hover:bg-[#ea580c] px-3.5 py-1.5 rounded-xl transition shadow-md shadow-[#ff6600]/25"
          >
            Acessar Raiz VIP
          </a>
        </div>
      </div>
    </div>
  );
};
