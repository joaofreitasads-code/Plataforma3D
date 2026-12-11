import React from 'react';
import type * as THREE from 'three';
import { Download, Layers } from 'lucide-react';
import { geometryToStl } from '../../../lib/plaqueStl';
import { downloadStl } from './shared';

export const DownloadButtons: React.FC<{
  base?: THREE.BufferGeometry | null;
  text?: THREE.BufferGeometry | null;
  fileBase: string;
  label: string;
}> = ({ base, text, fileBase, label }) => {
  const ok = Boolean(base && text);
  return (
    <div className="grid grid-cols-2 gap-2">
      <button
        type="button"
        disabled={!ok}
        onClick={() => ok && downloadStl(geometryToStl([base!, text!]), `${fileBase}.stl`)}
        className="col-span-2 py-3 rounded-xl bg-[#ff5500] hover:bg-[#ff661a] text-white text-sm font-black uppercase flex items-center justify-center gap-2 disabled:opacity-40 cursor-pointer"
      >
        <Download className="w-4 h-4" /> {label}
      </button>
      <button
        type="button"
        disabled={!ok}
        onClick={() => ok && downloadStl(geometryToStl([base!]), `${fileBase}-base.stl`)}
        className="py-2 rounded-xl bg-[#181b25] border border-[#262b3b] text-[11px] font-bold text-neutral-200 flex items-center justify-center gap-1.5 disabled:opacity-40 cursor-pointer"
      >
        <Layers className="w-3.5 h-3.5" /> Só a base (cor 1)
      </button>
      <button
        type="button"
        disabled={!ok}
        onClick={() => ok && downloadStl(geometryToStl([text!]), `${fileBase}-letras.stl`)}
        className="py-2 rounded-xl bg-[#181b25] border border-[#262b3b] text-[11px] font-bold text-neutral-200 flex items-center justify-center gap-1.5 disabled:opacity-40 cursor-pointer"
      >
        <Layers className="w-3.5 h-3.5" /> Só as letras (cor 2)
      </button>
    </div>
  );
};
