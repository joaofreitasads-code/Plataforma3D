import { archiveFormat, fileDownload, hasModelAccess, modelDownload } from '../utils/modelDownload';
import { ArchiveAccess } from './ArchiveAccess';
import React, { useState, useEffect, useRef } from 'react';
import { X, ExternalLink, Download, Heart, Box, ChevronLeft, ChevronRight, Images, Lock } from 'lucide-react';
import { ModelItem, VIP_DRIVE_MAIN_URL } from '../data/catalogMeta';
import {
  getOptimizedModalImageUrl,
  getCachedBlobUrl,
  fetchSameOriginImageAsBlobUrl,
  shouldPreferBlobFetch,
  markPreferBlobFetch,
  getCachedLocalFallback,
  loadLocalImageFallback,
} from '../utils/imageOptimizer';
import { ResilientImg } from './ResilientImg';
import { ThematicSVGPreview } from './ThematicSVGPreview';

interface ModelDetailModalProps {
  model: ModelItem | null;
  isOpen: boolean;
  onClose: () => void;
  isFavorite: boolean;
  onToggleFavorite: (id: string) => void;
  onRecordDownload?: (model: ModelItem) => void;
}

export const ModelDetailModal: React.FC<ModelDetailModalProps> = ({
  model,
  isOpen,
  onClose,
  isFavorite,
  onToggleFavorite,
  onRecordDownload
}) => {
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [imageError, setImageError] = useState(false);
  const [fallbackAttempt, setFallbackAttempt] = useState(0);
  const [blobOverride, setBlobOverride] = useState<{ forUrl: string; blobUrl: string } | null>(null);
  const latestSrcRef = useRef<string>('');

  // Strictly deduplicate all images for this model without repetition
  const allImages = React.useMemo(() => {
    if (!model) return [];
    const list: string[] = [];
    if (model.imageUrl && !list.includes(model.imageUrl)) list.push(model.imageUrl);
    if (model.thumbnailUrl && !list.includes(model.thumbnailUrl)) list.push(model.thumbnailUrl);
    if (model.images && Array.isArray(model.images)) {
      model.images.forEach(img => {
        if (img && !list.includes(img)) list.push(img);
      });
    }
    return list;
  }, [model]);

  const rawSrc = model
    ? (allImages.length > 0 ? allImages[selectedImageIndex] : (model.imageUrl || model.thumbnailUrl || ''))
    : '';

  const currentSrc = getOptimizedModalImageUrl(rawSrc, fallbackAttempt);
  latestSrcRef.current = currentSrc;

  const cachedSync = currentSrc.startsWith('/')
    ? getCachedLocalFallback(currentSrc) || getCachedBlobUrl(currentSrc)
    : null;
  const activeBlobUrl =
    blobOverride && blobOverride.forUrl === currentSrc ? blobOverride.blobUrl : cachedSync;
  const displaySrc = activeBlobUrl || currentSrc;

  useEffect(() => {
    setImageError(false);
    setFallbackAttempt(0);
    setSelectedImageIndex(0);
    setBlobOverride(null);
  }, [model]);

  useEffect(() => {
    if (!isOpen || !currentSrc.startsWith('/') || activeBlobUrl || !shouldPreferBlobFetch()) return;
    let cancelled = false;
    const capturedSrc = currentSrc;
    fetchSameOriginImageAsBlobUrl(capturedSrc).then((blobUrl) => {
      if (cancelled || latestSrcRef.current !== capturedSrc) return;
      if (blobUrl) {
        setBlobOverride({ forUrl: capturedSrc, blobUrl });
        return;
      }
      loadLocalImageFallback(capturedSrc).then((dataUri) => {
        if (!cancelled && dataUri && latestSrcRef.current === capturedSrc) {
          setBlobOverride({ forUrl: capturedSrc, blobUrl: dataUri });
        }
      });
    });
    return () => {
      cancelled = true;
    };
  }, [isOpen, currentSrc, activeBlobUrl]);

  if (!isOpen || !model) return null;
  const format = archiveFormat(model);

  const isVipCheckout = model.id === 'produto-vip-vitalicio-cadeado';
  const hasPhoto = Boolean(displaySrc && !imageError);

  const handleImageError = () => {
    const capturedSrc = currentSrc;
    const isLocalPath = Boolean(rawSrc && rawSrc.startsWith('/'));
    const maxAttempts = isLocalPath ? 1 : 4;

    const advanceFallback = () => {
      if (latestSrcRef.current !== capturedSrc) return;
      if (fallbackAttempt < maxAttempts) {
        setFallbackAttempt(prev => prev + 1);
        return;
      }
      if (allImages.length > 1 && selectedImageIndex < allImages.length - 1) {
        setFallbackAttempt(0);
        setSelectedImageIndex(prev => prev + 1);
        return;
      }
      setImageError(true);
    };

    if (capturedSrc.startsWith('/') && !activeBlobUrl) {
      markPreferBlobFetch();
      fetchSameOriginImageAsBlobUrl(capturedSrc).then((blobUrl) => {
        if (latestSrcRef.current !== capturedSrc) return;
        if (blobUrl) {
          setBlobOverride({ forUrl: capturedSrc, blobUrl });
          return;
        }
        loadLocalImageFallback(capturedSrc).then((dataUri) => {
          if (latestSrcRef.current !== capturedSrc) return;
          if (dataUri) {
            setBlobOverride({ forUrl: capturedSrc, blobUrl: dataUri });
            return;
          }
          advanceFallback();
        });
      });
      return;
    }

    advanceFallback();
  };

  const handlePrevImage = () => {
    setImageError(false);
    setFallbackAttempt(0);
    setSelectedImageIndex(prev => (prev - 1 + allImages.length) % allImages.length);
  };

  const handleNextImage = () => {
    setImageError(false);
    setFallbackAttempt(0);
    setSelectedImageIndex(prev => (prev + 1) % allImages.length);
  };

  const handleOpenDrive = () => {
    if (model.driveUrl === '#') return;
    if (onRecordDownload) onRecordDownload(model);
    window.open(modelDownload(model) || VIP_DRIVE_MAIN_URL, '_blank', 'noopener,noreferrer');
  };

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/90 backdrop-blur-md overflow-y-auto"
      onClick={onClose}
    >
      <div 
        className="relative w-full max-w-2xl bg-ink border border-edge rounded-2xl shadow-2xl my-8 text-left overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header (Central 3D Style - Black & Orange) */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-edge bg-ink">
          <div className="flex items-center gap-2 text-xs font-mono tracking-wider uppercase font-black">
            <span className="text-neon">CENTRAL 3D</span>
            <span className="text-neutral-500">/</span>
            <span className="text-neutral-300">{model.category}</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onToggleFavorite(model.id)}
              className={`p-2 rounded-xl border transition-all cursor-pointer ${
                isFavorite
                  ? 'bg-neon text-black border-neon shadow-md shadow-neon/30'
                  : 'bg-panel border-edge text-neutral-300 hover:text-white hover:border-neon'
              }`}
              title={isFavorite ? "Remover dos favoritos" : "Salvar nos favoritos"}
            >
              <Heart className={`w-4 h-4 ${isFavorite ? 'fill-white stroke-white' : ''}`} />
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl border border-edge bg-panel text-neutral-300 hover:bg-white hover:text-black transition-all cursor-pointer"
              aria-label="Fechar"
            >
              <X className="w-4 h-4 stroke-[2.5]" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-5 sm:p-6 space-y-6 max-h-[82vh] overflow-y-auto bg-panel">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-start">
            {/* Visual with Full Gallery */}
            <div className="space-y-3">
              <div className="w-full aspect-square rounded-2xl overflow-hidden border border-edge bg-ink flex items-center justify-center relative group/modalImage shadow-inner">
                {/* Photorealistic Studio Wooden Table Background */}
                <ResilientImg
                  rawSrc={model.imageUrl?.startsWith("/modelos/colecionaveis/") && model.imageUrl.endsWith(".png") ? "/modelos/mesa.png" : "/model_card_bg.webp"}
                  externalFallback="https://i.imgur.com/dxozWx0.png"
                  alt=""
                  aria-hidden="true"
                  className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none select-none z-0"
                />

                {/* Subtle spotlight glow behind model */}
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_rgba(255,255,255,0.08)_0%,_transparent_75%)] pointer-events-none z-[1]" />

                {hasPhoto ? (
                  <img
                    src={displaySrc} data-figure={model.id}
                    alt={model.title}
                    referrerPolicy={displaySrc.startsWith('http') ? 'no-referrer' : undefined}
                    decoding="async"
                    fetchPriority="high"
                    className={`w-full h-full ${
                      currentSrc.endsWith('.svg') || currentSrc.includes('pocket-pals') || currentSrc.includes('canecas_times') || currentSrc.includes('front_models') || currentSrc.toLowerCase().includes('.png') || currentSrc.includes('imgur.com')
                        ? 'object-contain p-4'
                        : 'object-cover'
                    } object-center relative z-10 drop-shadow-[0_12px_28px_rgba(0,0,0,0.7)]`}
                    onError={handleImageError}
                  />
                ) : (
                  <ThematicSVGPreview
                    sectionId={model.sectionId}
                    title={model.title}
                    colorTheme={model.colorTheme}
                    isHot={model.isHot}
                  />
                )}

                {/* Transparent Centered Lock for VIP checkout only */}
                {isVipCheckout && (
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20">
                    <span className="p-4 sm:p-5 rounded-2xl bg-black/40 backdrop-blur-md border border-white/25 flex items-center justify-center shadow-[0_8px_32px_rgba(0,0,0,0.6)]">
                      <Lock className="w-10 h-10 sm:w-12 sm:h-12 text-white/90 drop-shadow-[0_2px_10px_rgba(0,0,0,0.8)] stroke-[1.8]" />
                    </span>
                  </div>
                )}

                {/* Counter Tag */}
                {allImages.length > 1 && (
                  <div className="absolute top-2.5 right-2.5 z-20 flex items-center gap-1.5 bg-black/85 backdrop-blur-sm text-white text-[11px] font-mono font-black px-2 py-0.5 rounded-md border border-white/20">
                    <Images className="w-3.5 h-3.5 text-white" />
                    <span>{selectedImageIndex + 1}/{allImages.length}</span>
                  </div>
                )}

                {/* Left/Right Carousel Controls */}
                {allImages.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={handlePrevImage}
                      className="absolute left-2 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/80 hover:bg-white text-white hover:text-black border border-white/20 transition-all z-20 shadow-md cursor-pointer"
                      title="Foto anterior"
                    >
                      <ChevronLeft className="w-4 h-4 stroke-[2.5]" />
                    </button>
                    <button
                      type="button"
                      onClick={handleNextImage}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/80 hover:bg-white text-white hover:text-black border border-white/20 transition-all z-20 shadow-md cursor-pointer"
                      title="Próxima foto"
                    >
                      <ChevronRight className="w-4 h-4 stroke-[2.5]" />
                    </button>
                  </>
                )}

                {model.fileSize && (
                  <div className="absolute bottom-2.5 left-2.5 bg-black/90 text-white text-[10px] font-mono font-bold px-2 py-0.5 rounded border border-white/20 z-20">
                    {model.fileSize}
                  </div>
                )}
              </div>

              {/* Thumbnail Strip */}
              {allImages.length > 1 && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-mono">
                    <span className="text-white font-black uppercase">Galeria de Fotos</span>
                  </div>
                  <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
                    {allImages.map((imgUrl, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          setImageError(false);
                          setFallbackAttempt(0);
                          setSelectedImageIndex(idx);
                        }}
                        className={`w-14 h-14 rounded-lg overflow-hidden border shrink-0 transition-all cursor-pointer ${
                          idx === selectedImageIndex
                            ? 'border-2 border-white ring-2 ring-white/50 shadow-md'
                            : 'border-edge opacity-70 hover:opacity-100 hover:border-white'
                        }`}
                      >
                        <ResilientImg
                          rawSrc={imgUrl}
                          targetWidth={160}
                          alt=""
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-contain object-center p-1 bg-ink"
                        />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Information Column */}
            <div className="space-y-4">
              <div>
                <div className="flex items-center gap-2 text-xs text-neutral-400 mb-1 font-bold">
                  <span className="text-white">{model.category}</span>
                  {model.scale && (
                    <>
                      <span>•</span>
                      <span>{model.scale}</span>
                    </>
                  )}
                </div>
                <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight uppercase leading-tight">
                  {model.title}
                </h2>
              </div>

              {model.description && (
                <p className="text-neutral-300 text-xs sm:text-sm leading-relaxed font-medium">
                  {model.description}
                </p>
              )}

              {Boolean(model.printTimeHours || model.weightGrams || model.suggestedPrice || model.infill || model.walls || model.amsSupport !== undefined) && (
              <div className="p-3.5 rounded-xl bg-black border border-raised space-y-2.5 text-xs">
                <span className="text-white font-extrabold uppercase tracking-wider block text-[10px]">
                  Ficha Técnica da Impressão 3D
                </span>
                <div className="grid grid-cols-2 gap-2 text-neutral-300 font-medium">
                  {model.printTimeHours && (
                    <div>
                      <span className="text-neutral-400 block text-[10px] font-bold">TEMPO ESTIMADO</span>
                      <span className="text-white font-bold">{model.printTimeHours}h</span>
                    </div>
                  )}
                  {model.weightGrams && (
                    <div>
                      <span className="text-neutral-400 block text-[10px] font-bold">PESO FILAMENTO</span>
                      <span className="text-white font-bold">~{model.weightGrams}g</span>
                    </div>
                  )}
                  {model.suggestedPrice && (
                    <div>
                      <span className="text-neutral-400 block text-[10px] font-bold">VALOR SUGERIDO</span>
                      <span className="text-white font-extrabold">R$ {model.suggestedPrice.toFixed(2)}</span>
                    </div>
                  )}
                  {model.infill && (
                    <div>
                      <span className="text-neutral-400 block text-[10px] font-bold">PREENCHIMENTO</span>
                      <span className="text-white font-bold">{model.infill}</span>
                    </div>
                  )}
                  {model.walls && (
                    <div>
                      <span className="text-neutral-400 block text-[10px] font-bold">PAREDES</span>
                      <span className="text-white font-bold">{model.walls} loops</span>
                    </div>
                  )}
                  {model.amsSupport !== undefined && (
                    <div>
                      <span className="text-neutral-400 block text-[10px] font-bold">MULTICOLOR</span>
                      <span className="font-bold text-white">
                        {model.amsSupport ? 'Compatível com AMS' : 'Pintura/Mono'}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              )}
              {/* STL & 3MF Files List */}
              {!format && model.stlFiles && model.stlFiles.length > 0 && (
                <div className="p-3 rounded-xl bg-ink border border-edge space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-bold text-neutral-400">
                    <span className="text-white uppercase tracking-wider flex items-center gap-1.5 font-mono text-[10px]">
                      <Box className="w-3.5 h-3.5 text-neon" />
                      Arquivos Inclusos ({model.stlFiles.length})
                    </span>
                    <span className="text-[10px] text-neutral-400">Download individual</span>
                  </div>
                  <div className="space-y-1.5">
                    {model.stlFiles.map((file, idx) => (
                      <a
                        key={idx}
                        href={fileDownload(file.url)}
                        download={file.name}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => onRecordDownload && onRecordDownload(model)}
                        className="flex items-center justify-between p-2 rounded-lg bg-panel hover:bg-raised border border-edge hover:border-neon transition group text-xs cursor-pointer"
                      >
                        <div className="flex items-center gap-2 truncate min-w-0">
                          <Download className="w-3.5 h-3.5 text-neon group-hover:scale-110 transition shrink-0" />
                          <span className="text-neutral-200 group-hover:text-white font-medium truncate">
                            {file.name}
                          </span>
                        </div>
                        {file.size && (
                          <span className="text-[10px] text-neutral-400 font-mono font-bold shrink-0 ml-2">
                            {file.size}
                          </span>
                        )}
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {hasModelAccess(model) ? <ArchiveAccess key={model.id} model={model} format={format} record={onRecordDownload} /> : (
              <div className="space-y-2.5 pt-2">
                <button
                  type="button"
                  onClick={handleOpenDrive}
                  className={`w-full flex items-center justify-center gap-2 py-3 px-4 font-black text-xs uppercase tracking-wider rounded-xl transition-all shadow-md cursor-pointer ${
                    isVipCheckout
                      ? 'bg-amber-400 hover:bg-amber-300 text-black'
                      : 'bg-neon hover:bg-lime-300 active:bg-lime-400 text-black shadow-md shadow-neon/30 hover:shadow-neon/50'
                  }`}
                >
                  {isVipCheckout && <Lock className="w-4 h-4 stroke-[2.5]" />}
                  <ExternalLink className="w-4 h-4 stroke-[2.5]" />
                  <span>{isVipCheckout ? 'ACESSAR PRODUTO' : model.driveUrl === '#' ? 'DOWNLOAD EM BREVE' : model.driveUrl?.startsWith('/') ? 'BAIXAR ARQUIVO STL' : model.driveUrl?.includes('/file/d/') ? 'BAIXAR ARQUIVO' : 'ACESSAR PASTA NO GOOGLE DRIVE'}</span>
                </button>
              </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
