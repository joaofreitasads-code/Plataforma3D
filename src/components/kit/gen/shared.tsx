import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import opentype, { type Font } from 'opentype.js';
import { Loader2 } from 'lucide-react';

export const FONT_OPTIONS = [
  { id: 'divertida', label: 'Divertida', file: '/fonts/LilitaOne-Regular.ttf' },
  { id: 'moderna', label: 'Moderna', file: '/fonts/Poppins-Bold.ttf' },
  { id: 'elegante', label: 'Elegante (cursiva)', file: '/fonts/GreatVibes-Regular.ttf' },
] as const;
export type FontOptionId = (typeof FONT_OPTIONS)[number]['id'];

const fontCache = new Map<string, Promise<Font>>();
export function loadFont(file: string): Promise<Font> {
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

export function useFonts(ids: string[]) {
  const [fonts, setFonts] = React.useState<Font[] | null>(null);
  const [error, setError] = React.useState('');
  const key = ids.join('|');
  useEffect(() => {
    let alive = true;
    Promise.all(ids.map((f) => loadFont(f)))
      .then((list) => alive && (setFonts(list), setError('')))
      .catch(() => alive && setError('Não foi possível carregar a fonte. Verifique a internet e tente de novo.'));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return { fonts, error };
}

export function slug(text: string, fallback = 'peca') {
  return (
    text
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[^a-zA-Z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .toLowerCase() || fallback
  );
}

export function downloadStl(buffer: ArrayBuffer, name: string) {
  const url = URL.createObjectURL(new Blob([buffer], { type: 'model/stl' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export const inputCls =
  'w-full px-3 py-2.5 rounded-xl bg-[#0d0f14] border border-[#262b3b] text-sm text-white placeholder:text-neutral-500 outline-none focus:border-[#ff5500]/60';

export const FontPicker: React.FC<{ value: string; onChange: (id: FontOptionId) => void }> = ({ value, onChange }) => (
  <div className="space-y-1">
    <span className="text-[11px] font-bold uppercase text-neutral-400">Estilo da letra</span>
    <div className="grid grid-cols-3 gap-2">
      {FONT_OPTIONS.map((f) => (
        <button
          key={f.id}
          type="button"
          onClick={() => onChange(f.id)}
          className={`px-2 py-2 rounded-xl border text-xs font-bold cursor-pointer ${value === f.id ? 'bg-[#ff5500]/15 border-[#ff5500] text-white' : 'bg-[#0d0f14] border-[#262b3b] text-neutral-300'}`}
        >
          {f.label}
        </button>
      ))}
    </div>
  </div>
);

/** Prévia 3D simples (base clara + letras douradas). */
export const Preview3D: React.FC<{
  base?: THREE.BufferGeometry | null;
  text?: THREE.BufferGeometry | null;
  widthMm: number;
  heightMm: number;
  aspect?: number;
  waiting?: string;
}> = ({ base, text, widthMm, heightMm, aspect = 0.55, waiting }) => {
  const el = useRef<HTMLDivElement>(null);
  const ctx = useRef<{ renderer: THREE.WebGLRenderer; scene: THREE.Scene; camera: THREE.PerspectiveCamera; group: THREE.Group } | null>(null);

  useEffect(() => {
    const host = el.current;
    if (!host) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    } catch {
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    const scene = new THREE.Scene();
    scene.add(new THREE.AmbientLight(0xffffff, 1.1));
    const dir = new THREE.DirectionalLight(0xffffff, 1.6);
    dir.position.set(-30, -50, 90);
    scene.add(dir);
    const camera = new THREE.PerspectiveCamera(35, 2, 1, 4000);
    const group = new THREE.Group();
    scene.add(group);
    host.appendChild(renderer.domElement);
    ctx.current = { renderer, scene, camera, group };
    const resize = () => {
      const w = host.clientWidth;
      const h = Math.round(w * aspect);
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
      host.innerHTML = '';
      ctx.current = null;
    };
  }, [aspect]);

  useEffect(() => {
    const c = ctx.current;
    if (!c || !base) return;
    const { group, camera, renderer, scene } = c;
    group.clear();
    group.add(new THREE.Mesh(base, new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 0.75 })));
    if (text) group.add(new THREE.Mesh(text, new THREE.MeshStandardMaterial({ color: 0xc9a227, roughness: 0.45, metalness: 0.2 })));
    group.position.set(-widthMm / 2, -heightMm / 2, 0);
    const dist = Math.max(widthMm * 1.05, (heightMm / aspect) * 0.95 * 1.3);
    camera.position.set(0, -dist * 0.5, dist);
    camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);
  }, [base, text, widthMm, heightMm, aspect]);

  return (
    <div className="rounded-2xl border border-[#262b3b] bg-gradient-to-b from-[#1a1e2a] to-[#0d0f14] overflow-hidden">
      <div ref={el} className="w-full" />
      {!base && (
        <div className="p-6 text-xs text-neutral-400 flex items-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin" /> {waiting || 'Preparando a prévia...'}
        </div>
      )}
    </div>
  );
};
