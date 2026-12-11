import React, { lazy, Suspense, useEffect, useState } from 'react';
import { Loader2, Bookmark, Lock } from 'lucide-react';
import { DIGITAL_PRODUCTS, type DigitalProduct } from '../data/digitalProducts';

const KitEmbalagens = lazy(() => import('../components/embalagens/KitEmbalagens'));
const PrimeFilament = lazy(() => import('../components/filament/PrimeFilament'));
const MetodoApp = lazy(() => import('../components/metodo/MetodoApp'));
const UpsellPage = lazy(() => import('../components/metodo/UpsellPage'));

const pathNow = () => window.location.pathname.replace(/\/+$/, '');
const isUpsellPage = () => pathNow() === '/metodo-oferta';
const isDownsellPage = () => pathNow() === '/metodo-ultima-chance';
const isSalesPage = () => pathNow() === '/metodo-ml-shopee' || isUpsellPage() || isDownsellPage();

async function sha256(text: string) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/** Lê /entrega/<slug>/<código> e confere o código pela impressão digital. */
async function resolveProduct(): Promise<DigitalProduct | null> {
  const parts = window.location.pathname.split('/').filter(Boolean);
  const token = parts[2] || new URLSearchParams(window.location.search).get('c') || '';
  if (!token || !crypto?.subtle) return null;
  const h = await sha256(token.trim());
  return DIGITAL_PRODUCTS.find((p) => p.tokenHash === h && (!parts[1] || p.slug === parts[1])) || null;
}

const Loading = () => (
  <div className="p-10 flex items-center justify-center gap-2 text-sm text-neutral-400">
    <Loader2 className="w-4 h-4 animate-spin" /> Carregando...
  </div>
);

const EntregaApp: React.FC = () => {
  const [product, setProduct] = useState<DigitalProduct | null | undefined>(undefined);

  useEffect(() => {
    if (isSalesPage()) return;
    resolveProduct()
      .then(setProduct)
      .catch(() => setProduct(null));
  }, []);

  useEffect(() => {
    if (product) document.title = `${product.title} - Central 3D`;
  }, [product]);

  if (isSalesPage()) {
    return (
      <Suspense fallback={<Loading />}>
        <UpsellPage mode={isUpsellPage() ? 'upsell' : isDownsellPage() ? 'downsell' : 'sales'} />
      </Suspense>
    );
  }

  if (product?.id === 'metodo') {
    return (
      <Suspense fallback={<Loading />}>
        <MetodoApp />
      </Suspense>
    );
  }

  if (product?.id === 'filament') {
    return (
      <Suspense fallback={<Loading />}>
        <PrimeFilament />
      </Suspense>
    );
  }

  return (
    <div className="min-h-screen font-['Montserrat',sans-serif] bg-[radial-gradient(ellipse_at_top,_#1b1408_0%,_#0b0c0e_55%)]">
      <header className="border-b border-white/5">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <img src="/favicon.svg" alt="" className="w-8 h-8" />
            <span className="font-black tracking-tight">
              Central <span className="text-[#ff5500]">3D</span>
            </span>
          </div>
          {product && (
            <span className="hidden sm:flex items-center gap-1.5 text-[11px] text-neutral-400">
              <Bookmark className="w-3.5 h-3.5 text-[#facc15]" /> Salve esta página nos favoritos
            </span>
          )}
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6 sm:py-8 space-y-6">
        {product === undefined && <Loading />}

        {product === null && (
          <div className="max-w-md mx-auto mt-16 text-center space-y-3 rounded-3xl bg-[#11141c] border border-[#222736] p-8">
            <Lock className="w-10 h-10 text-[#facc15] mx-auto" />
            <h1 className="text-xl font-black">Link inválido</h1>
            <p className="text-sm text-neutral-400">
              Confira se copiou o link completo que chegou no seu e-mail depois da compra. Se o problema continuar, responda o e-mail da compra que a gente te ajuda.
            </p>
          </div>
        )}

        {product && (
          <>
            <div className="rounded-3xl border border-[#c9a227]/40 bg-gradient-to-br from-[#1b1408] via-[#12151e] to-[#0d0f14] p-5 sm:p-7 space-y-2">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/50 text-emerald-300 text-[11px] font-black uppercase tracking-wider">
                ✓ Compra confirmada • acesso vitalício
              </div>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight">{product.title}</h1>
              <p className="text-sm text-neutral-300 max-w-3xl">{product.pitch}</p>
              <p className="text-[11px] text-neutral-500 sm:hidden">📌 Salve esta página nos favoritos para usar sempre que tiver um pedido.</p>
            </div>

            <Suspense fallback={<Loading />}>
              {product.id === 'embalagens' && <KitEmbalagens />}
            </Suspense>
          </>
        )}
      </main>

      <footer className="max-w-6xl mx-auto px-4 py-8 text-center text-[11px] text-neutral-600">
        Central 3D • Seus arquivos são criados no seu próprio aparelho.
      </footer>
    </div>
  );
};

export default EntregaApp;
