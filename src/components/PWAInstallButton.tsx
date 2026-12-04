import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Smartphone, Download, Share, PlusSquare, MoreVertical, X, CheckCircle2, Apple } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'header' | 'sidebar' | 'card';
  onInstalledOrOpened?: () => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'header',
  onInstalledOrOpened,
}) => {
  const { canPromptNatively, isInstalled, isIOS, promptInstall } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [selectedPlatform, setSelectedPlatform] = useState<'android' | 'ios'>(() =>
    isIOS ? 'ios' : 'android'
  );

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (canPromptNatively) {
      const result = await promptInstall();
      if (result === 'manual') {
        setShowGuideModal(true);
      }
    } else {
      setSelectedPlatform(isIOS ? 'ios' : 'android');
      setShowGuideModal(true);
    }
    if (onInstalledOrOpened) {
      onInstalledOrOpened();
    }
  };

  return (
    <>
      {variant === 'header' && (
        <button
          type="button"
          onClick={handleClick}
          title="Colocar Área de Membros como aplicativo no celular"
          className="h-10 px-3 sm:px-3.5 rounded-full bg-[#ff5500]/15 hover:bg-[#ff5500] text-[#ff7733] hover:text-white border border-[#ff5500]/40 hover:border-[#ff5500] flex items-center gap-2 transition-all cursor-pointer shrink-0 shadow-sm"
        >
          <Smartphone className="w-4 h-4 stroke-[2.2]" />
          <span className="text-[11px] sm:text-xs font-extrabold tracking-wide uppercase">
            Instalar App
          </span>
        </button>
      )}

      {variant === 'sidebar' && (
        <button
          type="button"
          onClick={handleClick}
          className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium text-neutral-200 hover:text-white bg-[#131622] hover:bg-[#191d2d] border border-[#232838] hover:border-[#ff5500]/50 transition-all text-left cursor-pointer mt-1"
        >
          <div className="flex items-center gap-3 min-w-0">
            <Smartphone className="w-4 h-4 text-[#ff5500] stroke-[2.2] shrink-0" />
            <span className="text-[13px] font-bold leading-tight truncate">
              Instalar no Celular
            </span>
          </div>
          <span className="text-[9px] font-black px-2 py-0.5 rounded-md bg-[#ff5500] text-white uppercase tracking-wider shrink-0">
            APP
          </span>
        </button>
      )}

      {variant === 'card' && (
        <div className="bg-gradient-to-br from-[#161923] to-[#11131a] border border-[#ff5500]/35 rounded-3xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[#ff5500]/15 border border-[#ff5500]/40 flex items-center justify-center text-[#ff5500] shrink-0">
              <Smartphone className="w-6 h-6 stroke-[2]" />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <h3 className="text-sm sm:text-base font-black uppercase text-white">
                  Usar como Aplicativo no Celular
                </h3>
                <span className="px-2 py-0.5 rounded-md bg-[#ff5500]/20 text-[#ff7733] text-[10px] font-black uppercase">
                  PWA
                </span>
              </div>
              <p className="text-xs text-neutral-400 leading-relaxed max-w-xl">
                Adicione a Área de Membros na tela inicial do seu Android ou iPhone para abrir em tela cheia com um toque, igual a um aplicativo nativo.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClick}
            className="w-full sm:w-auto py-3 px-5 rounded-xl bg-[#ff5500] hover:bg-[#ff661a] text-white text-xs font-black uppercase tracking-wider shadow-lg shadow-[#ff5500]/25 flex items-center justify-center gap-2 transition cursor-pointer shrink-0"
          >
            <Download className="w-4 h-4 stroke-[2.5]" />
            <span>Instalar Aplicativo</span>
          </button>
        </div>
      )}

      {showGuideModal &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm text-left">
            <div className="w-full max-w-md bg-[#12151e] border border-[#252a38] rounded-3xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
              {/* Modal Header */}
              <div className="p-5 sm:p-6 border-b border-[#1d212d] flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#ff5500] to-[#e63300] flex items-center justify-center text-white shadow-lg shadow-[#ff5500]/30 shrink-0">
                    <Smartphone className="w-5 h-5 stroke-[2.2]" />
                  </div>
                  <div>
                    <h3 className="text-base font-black text-white uppercase tracking-tight">
                      Instalar Central 3D no Celular
                    </h3>
                    <p className="text-xs text-neutral-400 mt-0.5">
                      Acesse em tela cheia direto da sua tela inicial
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGuideModal(false)}
                  aria-label="Fechar janela de instalação"
                  className="p-1.5 rounded-xl text-neutral-400 hover:text-white hover:bg-[#1b1f2b] transition cursor-pointer"
                >
                  <X className="w-4 h-4 stroke-[2.5]" />
                </button>
              </div>

              {/* Platform Switcher */}
              <div className="px-5 sm:px-6 pt-4">
                <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-[#0b0d13] border border-[#1d212d]">
                  <button
                    type="button"
                    onClick={() => setSelectedPlatform('android')}
                    className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
                      selectedPlatform === 'android'
                        ? 'bg-[#ff5500] text-white shadow-md shadow-[#ff5500]/25'
                        : 'text-neutral-400 hover:text-white'
                    }`}
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                    <span>Android (Chrome)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedPlatform('ios')}
                    className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
                      selectedPlatform === 'ios'
                        ? 'bg-[#ff5500] text-white shadow-md shadow-[#ff5500]/25'
                        : 'text-neutral-400 hover:text-white'
                    }`}
                  >
                    <Apple className="w-3.5 h-3.5" />
                    <span>iPhone / iPad</span>
                  </button>
                </div>
              </div>

              {/* Instructions Body */}
              <div className="p-5 sm:p-6 space-y-3">
                {selectedPlatform === 'android' ? (
                  <>
                    {canPromptNatively ? (
                      <div className="p-4 rounded-2xl bg-[#ff5500]/10 border border-[#ff5500]/30 space-y-3">
                        <p className="text-xs text-neutral-200 leading-relaxed">
                          Seu dispositivo já suporta instalação direta com 1 toque:
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            promptInstall().then((res) => {
                              if (res === 'accepted') setShowGuideModal(false);
                            });
                          }}
                          className="w-full py-3 rounded-xl bg-[#ff5500] hover:bg-[#ff661a] text-white text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 transition cursor-pointer"
                        >
                          <Download className="w-4 h-4" />
                          <span>Instalar Agora</span>
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-2.5 text-xs text-neutral-300">
                        <div className="p-3.5 rounded-2xl bg-[#161a26] border border-[#222839] flex items-start gap-3">
                          <span className="w-6 h-6 rounded-lg bg-[#ff5500]/20 text-[#ff5500] font-black flex items-center justify-center shrink-0">
                            1
                          </span>
                          <p className="leading-relaxed">
                            Abra esta página pelo <strong className="text-white">Google Chrome</strong> no seu celular e toque no menu <strong className="text-white inline-flex items-center gap-0.5">(<MoreVertical className="w-3.5 h-3.5 inline text-[#ff5500]" />)</strong> no canto superior direito.
                          </p>
                        </div>
                        <div className="p-3.5 rounded-2xl bg-[#161a26] border border-[#222839] flex items-start gap-3">
                          <span className="w-6 h-6 rounded-lg bg-[#ff5500]/20 text-[#ff5500] font-black flex items-center justify-center shrink-0">
                            2
                          </span>
                          <p className="leading-relaxed">
                            Toque em <strong className="text-white">"Instalar aplicativo"</strong> ou <strong className="text-white">"Adicionar à tela inicial"</strong>.
                          </p>
                        </div>
                        <div className="p-3.5 rounded-2xl bg-[#161a26] border border-[#222839] flex items-start gap-3">
                          <span className="w-6 h-6 rounded-lg bg-[#ff5500]/20 text-[#ff5500] font-black flex items-center justify-center shrink-0">
                            3
                          </span>
                          <p className="leading-relaxed">
                            Confirme tocando em <strong className="text-white">Instalar</strong>. O ícone da Central 3D aparecerá junto aos seus apps!
                          </p>
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="space-y-2.5 text-xs text-neutral-300">
                    <div className="p-3.5 rounded-2xl bg-[#161a26] border border-[#222839] flex items-start gap-3">
                      <span className="w-6 h-6 rounded-lg bg-[#ff5500]/20 text-[#ff5500] font-black flex items-center justify-center shrink-0">
                        1
                      </span>
                      <p className="leading-relaxed">
                        Abra a Área de Membros no navegador <strong className="text-white">Safari</strong> do iPhone ou iPad.
                      </p>
                    </div>
                    <div className="p-3.5 rounded-2xl bg-[#161a26] border border-[#222839] flex items-start gap-3">
                      <span className="w-6 h-6 rounded-lg bg-[#ff5500]/20 text-[#ff5500] font-black flex items-center justify-center shrink-0">
                        2
                      </span>
                      <p className="leading-relaxed">
                        Toque no botão <strong className="text-white inline-flex items-center gap-1">Compartilhar <Share className="w-3.5 h-3.5 inline text-[#ff5500]" /></strong> na barra inferior do Safari.
                      </p>
                    </div>
                    <div className="p-3.5 rounded-2xl bg-[#161a26] border border-[#222839] flex items-start gap-3">
                      <span className="w-6 h-6 rounded-lg bg-[#ff5500]/20 text-[#ff5500] font-black flex items-center justify-center shrink-0">
                        3
                      </span>
                      <p className="leading-relaxed">
                        Role para baixo e toque em <strong className="text-white inline-flex items-center gap-1"><PlusSquare className="w-3.5 h-3.5 inline text-[#ff5500]" /> Adicionar à Tela de Início</strong> e depois em <strong className="text-white">Adicionar</strong>.
                      </p>
                    </div>
                  </div>
                )}

                <div className="pt-2 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-1.5 text-[11px] text-emerald-400 font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>Sem ocupar memória extra no celular</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowGuideModal(false)}
                    className="px-4 py-2 rounded-xl bg-[#1b202d] hover:bg-[#242a3b] text-white text-xs font-bold transition cursor-pointer"
                  >
                    Entendi
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};
