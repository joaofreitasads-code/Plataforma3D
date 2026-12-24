import React from 'react';
import { ArrowRight, ArrowUpRight, Lock, Store } from 'lucide-react';
import { DIGITAL_PRODUCTS } from '../data/digitalProducts';

const dashboard = {
  id: 'dashboard',
  title: 'Dashboard Financeiro 3D',
  href: 'https://gestao3d-coral.vercel.app/',
  cover: '',
  action: 'Desbloquear',
};

const products = [dashboard, ...DIGITAL_PRODUCTS.map(product => ({
  id: product.id,
  title: product.title,
  href: product.salesUrl || product.checkoutUrl,
  cover: product.cover,
  action: product.unlocked ? 'Acessar' : product.locked ? 'Desbloquear' : product.price || 'Conhecer',
}))];

export function StoreHighlights({ onOpenStore }: { onOpenStore: () => void }) {
  return (
    <section aria-label="Loja 3D" className="@container">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-base font-extrabold text-white">
          <Store size={19} className="text-orange-500" /> Loja 3D
        </h2>
        <button type="button" onClick={onOpenStore}
          className="flex cursor-pointer items-center gap-1.5 py-2 text-xs font-bold text-orange-400 hover:text-orange-300">
          Ver loja completa <ArrowRight size={15} />
        </button>
      </div>
      <div className="grid grid-cols-2 gap-2 @[580px]:grid-cols-4 @[580px]:gap-3 @[1050px]:grid-cols-7">
        {products.map(product => (
          <a key={product.id} href={product.href || undefined} target="_blank" rel="noopener noreferrer"
            className="group flex min-w-0 items-center gap-2 overflow-hidden rounded-xl border border-white/10 bg-[#151922] p-2 transition-colors first:col-span-2 first:border-emerald-400/40 first:bg-[#0d2424] hover:border-orange-400 focus-visible:outline-orange-400 @[580px]:flex-col @[580px]:items-stretch @[580px]:p-2.5 @[1050px]:first:col-span-1">
            {product.cover ? (
              <div className="relative size-10 shrink-0 overflow-hidden rounded-lg bg-black/30 @[580px]:h-20 @[580px]:w-full">
                <div className="absolute inset-0 bg-cover bg-center opacity-45 blur-md" style={{ backgroundImage: `url("${product.cover}")` }} />
                <img src={product.cover} alt="" className="relative size-full object-contain transition-transform group-hover:scale-105" />
              </div>
            ) : (
              <div className="relative flex h-10 w-16 shrink-0 items-end justify-center gap-1 rounded-lg bg-gradient-to-t from-emerald-600/20 to-black/30 p-1 @[580px]:h-20 @[580px]:w-full @[580px]:p-2">
                {[23, 41, 35, 60, 50, 74, 65, 94].map(height => (
                  <span key={height} className="max-w-5 flex-1 rounded-t-sm bg-gradient-to-t from-emerald-600 to-teal-300" style={{ height: height + '%' }} />
                ))}
                <span className="absolute inset-0 grid place-items-center">
                  <Lock className="size-6 rounded-lg bg-amber-400 p-1 text-black shadow-lg @[580px]:size-8 @[580px]:p-1.5" />
                </span>
              </div>
            )}
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <span className="text-[11px] font-bold leading-tight text-white [overflow-wrap:anywhere] @[580px]:text-xs">{product.title}</span>
              <span className="mt-auto flex items-center justify-between text-[10px] font-bold text-orange-400 group-first:text-emerald-300 @[580px]:text-xs">
                {product.href ? product.action : 'Em breve'}
                {product.href && <ArrowUpRight size={14} className="hidden @[580px]:block" />}
              </span>
            </div>
          </a>
        ))}
      </div>
    </section>
  );
}
