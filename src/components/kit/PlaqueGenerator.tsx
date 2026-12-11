import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import opentype, { type Font } from 'opentype.js';
import { Download, Loader2, Layers, RotateCcw } from 'lucide-react';
import { buildPlaque, geometryToStl, type PlaqueResult } from '../../lib/plaqueStl';

export interface PlaquePreset {
  line1: string;
  line2: string;
}

const FONTS = [
  { id: 'divertida', label: 'Divertida', file: '/fonts/LilitaOne-Regular.ttf' },
  { id: 'moderna', label: 'Moderna', file: '/fonts/Poppins-Bold.ttf' },
  { id: 'elegante', label: 'Elegante (cursiva)', file: '/fonts/GreatVibes-Regular.ttf' },
] as const;
type FontId = (typeof FONTS)[number]['id'];

const fontCache = new Map<string, Promise<Font>>();
function loadFont(file: string): Promise<Font> {
  if (!fontCache.has(file)) {
    fontCache.set(
      file,
      fetch(file)
        .then((r) => {
          if (!r.ok) throw new Error('Falha ao carregar a fonte.');
          return r.arrayBuffer();
        })
        .then((buf) => opentype.parse(buf))
    );
  }
  return fontCache.get(file)!;
}

function slug(text: string) {
  return (
    text
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[^a-zA-Z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .toLowerCase() || 'plaquinha'
  );
}

function download(buffer: ArrayBuffer, name: string) {
  const url = URL.createObjectURL(new Blob([buffer], { type: 'model/stl' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export const PlaqueGenerator: React.FC<{ preset?: PlaquePreset | null }> = ({ preset }) => {
  const [line1, setLine1] = useState('Maria Clara');
  const [line2, setLine2] = useState('Batizado • 12/01/2027');
  const [fontId, setFontId] = useState<FontId>('divertida');
  const [widthMm, setWidthMm] = useState(50);
  const [border, setBorder] = useState(true);
  const [hole, setHole] = useState(false);
  const [fonts, setFonts] = useState<{ main: Font; small: Font } | null>(null);
  const [error, setError] = useState('');
  const canvasRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<{ renderer: THREE.WebGLRenderer; scene: THREE.Scene; camera: THREE.PerspectiveCamera; group: THREE.Group } | null>(null);

  useEffect(() => {
    if (preset) {
      setLine1(preset.line1);
      setLine2(preset.line2);
    }
  }, [preset]);

  useEffect(() => {
    let alive = true;
    const def = FONTS.find((f) => f.id === fontId)!;
    Promise.all([loadFont(def.file), loadFont('/fonts/Poppins-Bold.ttf')])
      .then(([main, small]) => {
        if (alive) {
          setFonts({ main, small });
          setError('');
        }
      })
      .catch(() => alive && setError('Não foi possível carregar a fonte. Verifique a internet e tente de novo.'));
    return () => {
      alive = false;
    };
  }, [fontId]);

  const result: PlaqueResult | null = useMemo(() => {
    if (!fonts) return null;
    try {
      return buildPlaque({
        line1: line1.slice(0, 30),
        line2: line2.slice(0, 45),
        font1: fonts.main,
        font2: fonts.small,
        widthMm,
        border,
        hole,
        boldenMm: fontId === 'elegante' ? 0.3 : 0,
      });
    } catch {
      return null;
    }
  }, [fonts, fontId, line1, line2, widthMm, border, hole]);

  // Prévia 3D
  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    const scene = new THREE.Scene();
    scene.add(new THREE.AmbientLight(0xffffff, 1.1));
    const dir = new THREE.DirectionalLight(0xffffff, 1.6);
    dir.position.set(-30, -50, 90);
    scene.add(dir);
    const camera = new THREE.PerspectiveCamera(35, 2, 1, 2000);
    const group = new THREE.Group();
    scene.add(group);
    el.appendChild(renderer.domElement);
    sceneRef.current = { renderer, scene, camera, group };
    const resize = () => {
      const w = el.clientWidth;
      const h = Math.round(w * 0.5);
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.render(scene, camera);
    };
    resize();
    window.addEventListener('resize', resize);
    return () => {
      window.removeEventListener('resize', resize);
      renderer.dispose();
      el.innerHTML = '';
      sceneRef.current = null;
    };
  }, []);

  useEffect(() => {
    const ctx = sceneRef.current;
    if (!ctx || !result) return;
    const { group, camera, renderer, scene } = ctx;
    group.clear();
    group.add(new THREE.Mesh(result.base, new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 0.75 })));
    group.add(new THREE.Mesh(result.text, new THREE.MeshStandardMaterial({ color: 0xc9a227, roughness: 0.45, metalness: 0.2 })));
    group.position.set(-result.widthMm / 2, -result.heightMm / 2, 0);
    const dist = Math.max(result.widthMm, result.heightMm * 2) * 1.35;
    camera.position.set(0, -dist * 0.55, dist);
    camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);
  }, [result]);

  const fileBase = slug(line1);
  const inputCls =
    'w-full px-3 py-2.5 rounded-xl bg-[#0d0f14] border border-[#262b3b] text-sm text-white placeholder:text-neutral-500 outline-none focus:border-[#ff5500]/60';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      <div className="space-y-3">
        <label className="block space-y-1">
          <span className="text-[11px] font-bold uppercase text-neutral-400">Nome (linha principal)</span>
          <input className={inputCls} value={line1} maxLength={30} onChange={(e) => setLine1(e.target.value)} />
        </label>
        <label className="block space-y-1">
          <span className="text-[11px] font-bold uppercase text-neutral-400">Frase / data (linha de baixo, opcional)</span>
          <input className={inputCls} value={line2} maxLength={45} onChange={(e) => setLine2(e.target.value)} placeholder="Ex.: Batizado • 12/01/2027" />
        </label>
        <div className="space-y-1">
          <span className="text-[11px] font-bold uppercase text-neutral-400">Estilo da letra</span>
          <div className="grid grid-cols-3 gap-2">
            {FONTS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFontId(f.id)}
                className={`px-2 py-2 rounded-xl border text-xs font-bold cursor-pointer ${fontId === f.id ? 'bg-[#ff5500]/15 border-[#ff5500] text-white' : 'bg-[#0d0f14] border-[#262b3b] text-neutral-300'}`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
        <label className="block space-y-1">
          <span className="text-[11px] font-bold uppercase text-neutral-400">
            Largura da plaquinha: <span className="text-white">{widthMm} mm</span>
          </span>
          <input type="range" min={30} max={100} step={1} value={widthMm} onChange={(e) => setWidthMm(Number(e.target.value))} className="w-full accent-[#ff5500]" />
          <span className="text-[11px] text-neutral-500">Para colar na base do Mini Católico use 40 a 50 mm. Letra cursiva fica melhor a partir de 55 mm.</span>
        </label>
        <div className="flex flex-wrap gap-4">
          <label className="flex items-center gap-2 text-xs font-bold text-white cursor-pointer">
            <input type="checkbox" checked={border} onChange={(e) => setBorder(e.target.checked)} className="accent-[#ff5500]" /> Borda em relevo
          </label>
          <label className="flex items-center gap-2 text-xs font-bold text-white cursor-pointer">
            <input type="checkbox" checked={hole} onChange={(e) => setHole(e.target.checked)} className="accent-[#ff5500]" /> Furo para fita / tag
          </label>
        </div>
      </div>

      <div className="space-y-3">
        <div className="rounded-2xl border border-[#262b3b] bg-gradient-to-b from-[#1a1e2a] to-[#0d0f14] overflow-hidden">
          <div ref={canvasRef} className="w-full" />
          {!result && (
            <div className="p-6 text-xs text-neutral-400 flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin" /> {error || 'Preparando a prévia...'}
            </div>
          )}
        </div>
        {result && (
          <div className="text-[11px] text-neutral-400">
            Tamanho final: <strong className="text-white">{result.widthMm.toFixed(0)} × {result.heightMm.toFixed(0)} mm</strong>, {result.totalThicknessMm.toFixed(1)} mm de espessura (base 2 mm + letras 1,2 mm).
          </div>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <button
            type="button"
            disabled={!result}
            onClick={() => result && download(geometryToStl([result.base, result.text]), `${fileBase}-plaquinha.stl`)}
            className="sm:col-span-3 py-3 rounded-xl bg-[#ff5500] hover:bg-[#ff661a] text-white text-sm font-black uppercase flex items-center justify-center gap-2 disabled:opacity-40 cursor-pointer"
          >
            <Download className="w-4 h-4" /> Baixar STL da plaquinha
          </button>
          <button
            type="button"
            disabled={!result}
            onClick={() => result && download(geometryToStl([result.base]), `${fileBase}-base.stl`)}
            className="py-2 rounded-xl bg-[#181b25] border border-[#262b3b] text-[11px] font-bold text-neutral-200 flex items-center justify-center gap-1.5 disabled:opacity-40 cursor-pointer"
          >
            <Layers className="w-3.5 h-3.5" /> Só a base
          </button>
          <button
            type="button"
            disabled={!result}
            onClick={() => result && download(geometryToStl([result.text]), `${fileBase}-letras.stl`)}
            className="py-2 rounded-xl bg-[#181b25] border border-[#262b3b] text-[11px] font-bold text-neutral-200 flex items-center justify-center gap-1.5 disabled:opacity-40 cursor-pointer"
          >
            <Layers className="w-3.5 h-3.5" /> Só as letras
          </button>
          <button
            type="button"
            onClick={() => {
              setLine1('Maria Clara');
              setLine2('Batizado • 12/01/2027');
              setWidthMm(50);
              setBorder(true);
              setHole(false);
              setFontId('divertida');
            }}
            className="py-2 rounded-xl bg-[#181b25] border border-[#262b3b] text-[11px] font-bold text-neutral-200 flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Recomeçar
          </button>
        </div>
        <p className="text-[11px] text-neutral-500 leading-relaxed">
          <strong className="text-neutral-300">Duas cores:</strong> com AMS, abra "Só a base" e "Só as letras" juntos como partes do mesmo objeto e escolha uma cor para cada. Sem AMS, use o STL completo e coloque uma pausa para trocar o filamento na altura de 2,0 mm.
        </p>
      </div>
    </div>
  );
};

export default PlaqueGenerator;
