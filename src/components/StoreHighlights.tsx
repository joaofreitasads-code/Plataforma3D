import React from 'react';
import { ArrowRight, ArrowUpRight, Store } from 'lucide-react';
import { DIGITAL_PRODUCTS, STORE_NAME } from '../data/digitalProducts';

const products = DIGITAL_PRODUCTS.map(product => ({
  id: product.id,
  title: product.title,
  href: product.salesUrl || product.checkoutUrl,
  cover: product.cover,
  action: product.unlocked ? 'Acessar' : product.locked ? 'Desbloquear' : product.price || 'Conhecer',
}));

export function StoreHighlights({ onOpenStore }: { onOpenStore: () => void }) {
  return (
    <section aria-label={STORE_NAME} className="@container">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4">
        <h2 className="flex items-center gap-2 text-sm font-extrabold text-white @[580px]:text-lg">
          <Store size={19} className="shrink-0 text-neon" /> {STORE_NAME}
        </h2>
        <button type="button" onClick={onOpenStore}
          className="flex cursor-pointer items-center gap-1.5 py-2 text-xs font-bold text-neon hover:text-neon">
          Ver loja completa <ArrowRight size={15} />
        </button>
      </div>
      <div className="grid grid-cols-2 gap-2 @[580px]:grid-cols-4 @[580px]:gap-3 @[1050px]:grid-cols-7">
        {products.map(product => (
          <a key={product.id} href={product.href || undefined} target="_blank" rel="noopener noreferrer"
            className="flex min-w-0 flex-col gap-2 overflow-hidden rounded-xl border border-white/10 bg-raised p-2 transition-colors hover:border-neon focus-visible:outline-neon">
            <div className="relative aspect-square w-full shrink-0 overflow-hidden rounded-lg bg-black/30">
              <div className="absolute inset-0 bg-cover bg-center opacity-45 blur-md" style={{ backgroundImage: `url("${product.cover}")` }} />
              <img src={product.cover} alt="" className="absolute inset-0 size-full object-contain" />
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <span className="text-[11px] font-bold leading-tight text-white [overflow-wrap:anywhere] @[580px]:text-xs">{product.title}</span>
              <span className="mt-auto flex items-center justify-between text-[10px] font-bold text-neon @[580px]:text-xs">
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
