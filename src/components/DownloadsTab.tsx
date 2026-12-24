import { hasModelAccess, isFolder, modelDownload } from '../utils/modelDownload';
import React from 'react';
import { Download, ExternalLink, HardDrive, Trash2, Box } from 'lucide-react';
import { ModelItem, VIP_DRIVE_MAIN_URL } from '../data/catalogMeta';
import { ResilientImg } from './ResilientImg';

interface DownloadsTabProps {
  downloadedModels: ModelItem[];
  onClearDownloads: () => void;
  onOpenModel: (model: ModelItem) => void;
  onReDownload: (model: ModelItem) => void;
  onBrowseCatalog: () => void;
}

export const DownloadsTab: React.FC<DownloadsTabProps> = ({
  downloadedModels,
  onClearDownloads,
  onOpenModel,
  onReDownload,
  onBrowseCatalog
}) => {
  return (
    <div className="space-y-6 max-w-5xl mx-auto text-left">
      {/* Header (Black & White) */}
      <div className="border-b border-raised pb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="text-xs font-mono uppercase tracking-widest text-neutral-400 block font-black">
            HISTÓRICO LOCAL
          </span>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white uppercase">
            MEUS DOWNLOADS
          </h1>
          <p className="text-neutral-400 text-xs sm:text-sm font-bold">
            Arquivos STL e 3MF acessados recentemente para reenviar ao fatiador ou baixar novamente.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {downloadedModels.length > 0 && (
            <button
              onClick={onClearDownloads}
              className="px-3.5 py-2 rounded-lg bg-panel hover:bg-raised text-neutral-300 hover:text-white border border-edge text-xs font-mono font-bold transition-all flex items-center gap-1.5 uppercase cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>Limpar Histórico</span>
            </button>
          )}

          <a
            href={VIP_DRIVE_MAIN_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2 rounded-lg bg-white hover:bg-neutral-200 text-black text-xs font-mono font-black uppercase transition flex items-center gap-2 shadow-md cursor-pointer"
          >
            <HardDrive className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>Google Drive Raiz</span>
          </a>
        </div>
      </div>

      {/* Downloads List or Empty State */}
      {downloadedModels.length === 0 ? (
        <div className="p-16 text-center border border-raised rounded-xl bg-ink space-y-4">
          <div className="w-12 h-12 rounded-full bg-black text-white flex items-center justify-center mx-auto border border-white/20">
            <Download className="w-6 h-6 stroke-[2.5]" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-extrabold text-white">Nenhum download registrado nesta sessão</h3>
            <p className="text-neutral-400 text-xs max-w-md mx-auto">
              Ao acessar as pastas no Google Drive ou baixar os arquivos STL, eles ficarão registrados aqui para facilitar seu fluxo de trabalho.
            </p>
          </div>
          <button
            onClick={onBrowseCatalog}
            className="px-5 py-2.5 bg-white hover:bg-neutral-200 text-black text-xs font-mono font-black uppercase rounded-lg transition shadow-md cursor-pointer"
          >
            Explorar Catálogo 3D
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {downloadedModels.map((model) => (
            <div
              key={model.id}
              className="p-3.5 rounded-2xl border border-edge hover:border-neon bg-panel hover:bg-panel transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div 
                className="flex items-center gap-3.5 cursor-pointer flex-1"
                onClick={() => onOpenModel(model)}
              >
                <div className="w-14 h-14 rounded-xl bg-black border border-edge shrink-0 overflow-hidden flex items-center justify-center">
                  {(model.thumbnailUrl || model.imageUrl) ? (
                    <ResilientImg
                      rawSrc={model.thumbnailUrl || model.imageUrl || ''}
                      targetWidth={160}
                      alt=""
                      loading="eager"
                      decoding="async"
                      className="w-full h-full object-cover object-center"
                    />
                  ) : (
                    <Box className="w-6 h-6 text-neon" />
                  )}
                </div>

                <div className="space-y-1 text-left min-w-0">
                  <div className="flex items-center gap-2 text-[10px] font-mono font-bold text-neutral-400 uppercase">
                    <span className="text-neon font-black">{model.category}</span>
                    {model.fileSize && <span>• {model.fileSize}</span>}
                  </div>
                  <h4 className="text-sm font-extrabold text-white truncate hover:text-neon transition">
                    {model.title}
                  </h4>
                  <div className="flex items-center gap-3 text-xs text-neutral-400 font-mono">
                    {model.printTimeHours && <span>{model.printTimeHours}h de impressão</span>}
                    {model.suggestedPrice && <span className="text-white font-black">R$ {model.suggestedPrice.toFixed(2)}</span>}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => { onReDownload(model); window.open(modelDownload(model) || VIP_DRIVE_MAIN_URL, '_blank', 'noopener,noreferrer'); }}
                  className="px-3.5 py-2.5 bg-raised hover:bg-edge text-white font-mono font-bold text-xs uppercase rounded-xl border border-edge hover:border-neon transition flex items-center gap-1.5 cursor-pointer shadow-sm"
                >
                  <Download className="w-3.5 h-3.5 stroke-[2.5]" />
                  <span>{isFolder(modelDownload(model)) ? 'Abrir pasta' : 'Baixar novamente'}</span>
                </button>

                {hasModelAccess(model) ? (
                  <button type="button" onClick={() => onOpenModel(model)}
                    className="rounded-xl bg-neon px-3 py-2.5 text-xs font-bold text-black">
                    Extrair peças
                  </button>
                ) : (
                  <a href={model.driveUrl || VIP_DRIVE_MAIN_URL} target="_blank" rel="noopener noreferrer"
                    className="flex items-center gap-1.5 rounded-xl bg-neon px-3 py-2.5 text-xs font-bold text-black">
                    <ExternalLink className="size-4" /> Abrir Drive
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
