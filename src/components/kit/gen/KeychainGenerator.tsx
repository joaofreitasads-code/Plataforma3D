import React, { useMemo, useState } from 'react';
import { buildKeychain, type SilhouetteResult } from '../../../lib/silhouetteStl';
import { FONT_OPTIONS, FontPicker, Preview3D, inputCls, slug, useFonts, type FontOptionId } from './shared';
import { DownloadButtons } from './DownloadButtons';

export const KeychainGenerator: React.FC = () => {
  const [text, setText] = useState('Ana Júlia');
  const [fontId, setFontId] = useState<FontOptionId>('divertida');
  const [width, setWidth] = useState(50);
  const [thick, setThick] = useState(3);
  const { fonts, error } = useFonts([FONT_OPTIONS.find((f) => f.id === fontId)!.file]);

  const result: SilhouetteResult | null = useMemo(() => {
    if (!fonts) return null;
    try {
      return buildKeychain({ text: text.slice(0, 20), font: fonts[0], textWidthMm: width, baseThicknessMm: thick, boldenMm: fontId === 'elegante' ? 0.3 : 0 });
    } catch {
      return null;
    }
  }, [fonts, text, width, thick]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      <div className="space-y-3">
        <label className="block space-y-1">
          <span className="text-[11px] font-bold uppercase text-neutral-400">Nome no chaveiro</span>
          <input className={inputCls} value={text} maxLength={20} onChange={(e) => setText(e.target.value)} placeholder="Ex.: Pedro" />
        </label>
        <FontPicker value={fontId} onChange={setFontId} />
        <label className="block space-y-1">
          <span className="text-[11px] font-bold uppercase text-neutral-400">
            Largura das letras: <span className="text-white">{width} mm</span>
          </span>
          <input type="range" min={30} max={90} value={width} onChange={(e) => setWidth(Number(e.target.value))} className="w-full accent-[#ff5500]" />
          <span className="text-[11px] text-neutral-500">Chaveiro comum: 45 a 60 mm. Nome com letra cursiva fica melhor a partir de 55 mm.</span>
        </label>
        <label className="block space-y-1">
          <span className="text-[11px] font-bold uppercase text-neutral-400">
            Espessura da base: <span className="text-white">{thick.toFixed(1).replace('.', ',')} mm</span>
          </span>
          <input type="range" min={2} max={4} step={0.5} value={thick} onChange={(e) => setThick(Number(e.target.value))} className="w-full accent-[#ff5500]" />
        </label>
        <div className="rounded-xl bg-[#0d0f14] border border-[#262b3b] p-3 text-[11px] text-neutral-400 leading-relaxed">
          <strong className="text-neutral-200">Como imprimir:</strong> deitado, sem suporte, 0,2 mm de camada, 3 paredes. Para duas cores sem AMS, ponha uma pausa
          (troca de filamento) na altura de {thick.toFixed(1).replace('.', ',')} mm. Passe a argola de chaveiro no furo da esquerda.
        </div>
      </div>
      <div className="space-y-3">
        <Preview3D base={result?.base} text={result?.text} widthMm={result?.widthMm || 60} heightMm={result?.heightMm || 20} aspect={0.5} waiting={error || undefined} />
        {result && (
          <div className="text-[11px] text-neutral-400">
            Tamanho final: <strong className="text-white">{result.widthMm.toFixed(0)} × {result.heightMm.toFixed(0)} mm</strong>, {result.totalThicknessMm.toFixed(1).replace('.', ',')} mm de espessura.
          </div>
        )}
        {result && result.heightMm < 15 && (
          <div className="text-[11px] text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-xl p-2.5">
            ⚠️ Nome comprido: as letras ficaram pequenas. Aumente a largura ou use só o primeiro nome.
          </div>
        )}
        <DownloadButtons base={result?.base} text={result?.text} fileBase={`chaveiro-${slug(text, 'nome')}`} label="Baixar STL do chaveiro" />
      </div>
    </div>
  );
};

export default KeychainGenerator;
