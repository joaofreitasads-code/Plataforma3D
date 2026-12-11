import React from 'react';
import { Check, ExternalLink, Lock, LockOpen, Mail } from 'lucide-react';
import { DIGITAL_PRODUCTS } from '../../data/digitalProducts';

/**
 * Vitrine da Loja 3D. Não consulta banco nem verifica compra:
 * quem compra recebe o link de entrega direto da plataforma de pagamento.
 */
export const FerramentasVitrine: React.FC = () => {
  const single = DIGITAL_PRODUCTS.length === 1;
  return (
  <div className="space-y-6">
    <div className="rounded-3xl border border-[#c9a227]/40 bg-gradient-to-br from-[#1b1408] via-[#12151e] to-[#0d0f14] p-5 sm:p-7 space-y-2">
      <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">Loja 3D</h2>
      <p className="text-sm text-neutral-300 max-w-3xl">
        Materiais prontos para vender mais e com cara de loja profissional. Compra uma vez e usa para sempre.
      </p>
    </div>

    <div className={single ? 'grid grid-cols-1 gap-4' : 'grid grid-cols-1 md:grid-cols-2 gap-5'}>
      {DIGITAL_PRODUCTS.map((p) => (
        <article key={p.id} className={`rounded-2xl bg-[#11141c] border border-[#222736] overflow-hidden ${single ? 'grid grid-cols-1 lg:grid-cols-2' : 'flex flex-col'}`}>
          <div className={`relative ${single ? 'bg-[#e6dfd3] flex items-center' : ''}`}>
            {p.unlocked ? (
              <a href={p.checkoutUrl} target="_blank" rel="noopener noreferrer" className="group block relative" aria-label={`Acessar ${p.title}`}>
                <img
                  src={p.cover}
                  alt={p.title}
                  loading="lazy"
                  className={`w-full aspect-[16/10] bg-[#020617] ${p.coverFit === 'contain' ? 'object-contain' : 'object-cover'}`}
                />
                <span className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <span className="w-14 h-14 rounded-full bg-emerald-500 border-2 border-white/80 flex items-center justify-center shadow-[0_0_24px_rgba(16,185,129,0.8)] group-hover:scale-110 transition">
                    <LockOpen className="w-7 h-7 text-white" />
                  </span>
                </span>
              </a>
            ) : p.locked ? (
              <a href={p.checkoutUrl} target="_blank" rel="noopener noreferrer" className="group block relative" aria-label={`Desbloquear ${p.title}`}>
                <img
                  src={p.cover}
                  alt={p.title}
                  loading="lazy"
                  className={`w-full aspect-[16/10] bg-[#020617] ${p.coverFit === 'contain' ? 'object-contain' : 'object-cover'}`}
                />
                <span className="absolute inset-0 bg-black/35 group-hover:bg-black/20 transition flex items-center justify-center">
                  <span className="w-16 h-16 rounded-full bg-black/75 border-2 border-[#facc15] flex items-center justify-center shadow-[0_0_30px_rgba(250,204,21,0.45)] group-hover:scale-110 transition">
                    <Lock className="w-7 h-7 text-[#facc15]" />
                  </span>
                </span>
              </a>
            ) : p.salesUrl ? (
              <a href={p.salesUrl} target="_blank" rel="noopener" className="block" aria-label={`Conhecer ${p.title}`}>
                <img src={p.cover} alt={p.title} loading="lazy" className={`w-full aspect-[16/10] bg-[#0d0f14] ${p.coverFit === 'contain' ? 'object-contain' : 'object-cover'}`} />
              </a>
            ) : (
              <img src={p.cover} alt={p.title} loading="lazy" className={`w-full aspect-[16/10] bg-[#0d0f14] ${p.coverFit === 'contain' ? 'object-contain' : 'object-cover'}`} />
            )}
            {p.unlocked ? (
              <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded-full bg-emerald-500/90 border border-emerald-300 text-white text-[10px] font-black uppercase flex items-center gap-1 pointer-events-none">
                <LockOpen className="w-3 h-3" /> Liberado para você
              </span>
            ) : (
              <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded-full bg-black/70 border border-[#facc15]/60 text-[#facc15] text-[10px] font-black uppercase flex items-center gap-1 pointer-events-none">
                <Lock className="w-3 h-3" /> {p.price || 'Bloqueado'}
              </span>
            )}
          </div>
          <div className="p-4 sm:p-5 flex-1 flex flex-col gap-3">
            <h3 className={`${single ? 'text-2xl' : 'text-lg'} font-black text-white leading-tight`}>{p.title}</h3>
            <p className="text-xs text-neutral-400 leading-relaxed">{p.pitch}</p>
            <ul className="space-y-1.5 flex-1">
              {p.includes.map((t) => (
                <li key={t} className="text-xs text-neutral-200 flex items-start gap-2">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" /> {t}
                </li>
              ))}
            </ul>
            {p.unlocked ? (
              <a
                href={p.checkoutUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white text-sm font-black uppercase flex items-center justify-center gap-2"
              >
                <LockOpen className="w-4 h-4" /> Acessar aplicativos <ExternalLink className="w-4 h-4" />
              </a>
            ) : p.salesUrl ? (
              <a
                href={p.salesUrl}
                target="_blank"
                rel="noopener"
                className="py-3 rounded-xl bg-gradient-to-r from-[#facc15] to-[#fb923c] hover:brightness-110 text-black text-sm font-black uppercase flex items-center justify-center gap-2"
              >
                Conhecer o método • {p.price} <ExternalLink className="w-4 h-4" />
              </a>
            ) : p.checkoutUrl ? (
              <a
                href={p.checkoutUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="py-3 rounded-xl bg-[#facc15] hover:bg-[#fde047] text-black text-sm font-black uppercase flex items-center justify-center gap-2"
              >
                {p.locked ? (
                  <>
                    <Lock className="w-4 h-4" /> Desbloquear acesso
                  </>
                ) : (
                  <>
                    Quero por {p.price} <ExternalLink className="w-4 h-4" />
                  </>
                )}
              </a>
            ) : (
              <span className="py-3 rounded-xl bg-[#2a2f40] text-neutral-300 text-sm font-black uppercase text-center">Lançamento em breve • {p.price}</span>
            )}
          </div>
        </article>
      ))}
    </div>

    <p className="text-[11px] text-neutral-500 flex items-start gap-2">
      <Mail className="w-4 h-4 shrink-0" /> Já comprou? O link de acesso chega no seu e-mail logo depois do pagamento. Salve nos favoritos: ele não expira.
    </p>
  </div>
  );
};

export default FerramentasVitrine;
