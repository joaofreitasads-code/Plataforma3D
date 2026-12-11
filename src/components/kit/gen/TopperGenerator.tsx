import React, { useMemo, useState } from 'react';
import { buildTopper, type SilhouetteResult } from '../../../lib/silhouetteStl';
import { FONT_OPTIONS, FontPicker, Preview3D, inputCls, slug, useFonts, type FontOptionId } from './shared';
import { DownloadButtons } from './DownloadButtons';

const IDEAS = [
  { top: 'Feliz Aniversário', main: 'Helena' },
  { top: '', main: '15 Anos' },
  { top: 'Chá de Bebê', main: 'Theo' },
  { top: 'Felizes para sempre', main: 'Ana & Lucas' },
  { top: 'Primeira Comunhão', main: 'Davi' },
  { top: 'Parabéns', main: 'Vovó' },
];

export const TopperGenerator: React.FC = () => {
  const [top, setTop] = useState('Feliz Aniversário');
  const [main, setMain] = useState('Helena');
  const [fontId, setFontId] = useState<FontOptionId>('elegante');
  const [width, setWidth] = useState(120);
  const [stick, setStick] = useState(45);
  const mainFile = FONT_OPTIONS.find((f) => f.id === fontId)!.file;
  const { fonts, error } = useFonts([mainFile, '/fonts/Poppins-Bold.ttf']);

  const result: SilhouetteResult | null = useMemo(() => {
    if (!fonts) return null;
    try {
      return buildTopper({ main: main.slice(0, 18), top: top.slice(0, 30), font: fonts[0], topFont: fonts[1], widthMm: width, stickLengthMm: stick, boldenMm: fontId === 'elegante' ? 0.3 : 0 });
    } catch {
      return null;
    }
  }, [fonts, main, top, width, stick]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      <div className="space-y-3">
        <label className="block space-y-1">
          <span className="text-[11px] font-bold uppercase text-neutral-400">Texto de cima (opcional)</span>
          <input className={inputCls} value={top} maxLength={30} onChange={(e) => setTop(e.target.value)} placeholder="Ex.: Feliz Aniversário" />
        </label>
        <label className="block space-y-1">
          <span className="text-[11px] font-bold uppercase text-neutral-400">Texto principal</span>
          <input className={inputCls} value={main} maxLength={18} onChange={(e) => setMain(e.target.value)} placeholder="Ex.: Helena" />
        </label>
        <div className="flex flex-wrap gap-1.5">
          {IDEAS.map((i) => (
            <button
              key={i.main}
              type="button"
              onClick={() => {
                setTop(i.top);
                setMain(i.main);
              }}
              className="px-2.5 py-1 rounded-lg bg-[#181b25] border border-[#262b3b] text-[11px] font-bold text-neutral-300 cursor-pointer"
            >
              {i.top ? `${i.top} • ` : ''}
              {i.main}
            </button>
          ))}
        </div>
        <FontPicker value={fontId} onChange={setFontId} />
        <label className="block space-y-1">
          <span className="text-[11px] font-bold uppercase text-neutral-400">
            Largura do topo: <span className="text-white">{width} mm</span>
          </span>
          <input type="range" min={70} max={180} value={width} onChange={(e) => setWidth(Number(e.target.value))} className="w-full accent-[#ff5500]" />
          <span className="text-[11px] text-neutral-500">Bolo de 15 cm: 100 a 120 mm. Bolo de 20 cm ou mais: 140 a 170 mm.</span>
        </label>
        <label className="block space-y-1">
          <span className="text-[11px] font-bold uppercase text-neutral-400">
            Palitos: <span className="text-white">{stick} mm</span>
          </span>
          <input type="range" min={30} max={70} step={5} value={stick} onChange={(e) => setStick(Number(e.target.value))} className="w-full accent-[#ff5500]" />
        </label>
        <div className="rounded-xl bg-[#0d0f14] border border-[#262b3b] p-3 text-[11px] text-neutral-400 leading-relaxed">
          <strong className="text-neutral-200">Como imprimir:</strong> deitado, sem suporte, 100% de preenchimento nos palitos (ou 4 paredes). Fica lindo em PLA
          dourado/glitter. Para a cliente, envie embalado em saquinho com a ponta dos palitos protegida com filme. Use filamento novo e limpo se for encostar no bolo.
        </div>
      </div>
      <div className="space-y-3">
        <Preview3D base={result?.base} text={result?.text} widthMm={result?.widthMm || 120} heightMm={result?.heightMm || 100} aspect={0.8} waiting={error || undefined} />
        {result && (
          <div className="text-[11px] text-neutral-400">
            Tamanho final: <strong className="text-white">{result.widthMm.toFixed(0)} × {result.heightMm.toFixed(0)} mm</strong>, {result.totalThicknessMm.toFixed(1).replace('.', ',')} mm de espessura.
          </div>
        )}
        <DownloadButtons base={result?.base} text={result?.text} fileBase={`topo-de-bolo-${slug(main, 'nome')}`} label="Baixar STL do topo de bolo" />
      </div>
    </div>
  );
};

export default TopperGenerator;
