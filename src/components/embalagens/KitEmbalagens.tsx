import React, { useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { Download, Image as ImageIcon, Loader2, Upload, X, Printer, Scissors, ShoppingBag, Check, Home, Store, Sparkles } from 'lucide-react';
import { DEFAULT_BRAND, PIECES, STYLES, THEMES, loadKitFonts, qrUrl, renderPiece, resolveTheme, type BrandData, type DrawCtx, type Piece, type TitleFont } from './designs';
import { buildPdf, buildPrintShopPdf, canvasPng, piecePng, saveBlob } from './pdf';
import { renderMockup } from './mockup';

const STORE_KEY = 'kit-embalagens-v2';

function loadSaved(): { brand: BrandData; logo: string } {
  try {
    const raw = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
    if (raw && raw.brand) return { brand: { ...DEFAULT_BRAND, ...raw.brand }, logo: raw.logo || '' };
  } catch {
    /* ignora */
  }
  return { brand: DEFAULT_BRAND, logo: '' };
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = rej;
    img.src = src;
  });
}

/** Reduz o logo para no máximo 800 px (cabe no navegador e imprime bem). */
async function normalizeLogo(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    const s = Math.min(1, 800 / Math.max(img.width, img.height));
    const cv = document.createElement('canvas');
    cv.width = Math.round(img.width * s);
    cv.height = Math.round(img.height * s);
    cv.getContext('2d')!.drawImage(img, 0, 0, cv.width, cv.height);
    return cv.toDataURL('image/png');
  } finally {
    URL.revokeObjectURL(url);
  }
}

const slug = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase() || 'minha-loja';

const inputCls =
  'w-full px-3 py-2.5 rounded-xl bg-[#0d0f14] border border-[#262b3b] text-sm text-white placeholder:text-neutral-500 outline-none focus:border-[#ff5500]/60';
const labelCls = 'text-[11px] font-bold uppercase text-neutral-400';

const FONTS: Array<{ id: TitleFont; label: string; css: string }> = [
  { id: 'elegante', label: 'Elegante', css: "'K3Script'" },
  { id: 'classica', label: 'Clássica', css: "'K3Serif'" },
  { id: 'moderna', label: 'Moderna', css: "'K3Bold'" },
  { id: 'divertida', label: 'Divertida', css: "'K3Fun'" },
];

const PRINT_TIPS = [
  'Na hora de imprimir, escolha "Tamanho real" ou "Escala 100%". Se deixar "Ajustar à página", as medidas mudam.',
  'Cartões e tags: papel couché 250 g (gráfica rápida ou papelaria). Em casa, papel fotográfico 180 g fosco funciona bem.',
  'Etiquetas e lacres: papel adesivo A4 fosco. Recorte com tesoura ou estilete e régua seguindo a linha cinza.',
  'Etiqueta redonda sai perfeita com um furador de 5 cm de papelaria (compra na internet por uns R$ 30).',
  'Vai mandar para a gráfica? Use o botão "Para gráfica": cada peça sai no tamanho exato, com 2 mm de sangria e marcas de corte, do jeito que as gráficas pedem.',
  'Na tag de cuidados, fure no círculo pontilhado e passe uma fitinha de cetim ou barbante.',
];

const ASSEMBLY = [
  'Peça embrulhada em papel de seda e fechada com o lacre "Feito com carinho".',
  'Tag de cuidados amarrada na peça (evita a reclamação de "entortou no carro").',
  'Cartão de agradecimento + cartão cupom por cima, à vista ao abrir.',
  'Etiqueta redonda com sua marca na tampa da caixa ou no saquinho.',
  'Por fora: etiqueta de envio e etiqueta Frágil.',
  'Peça para a cliente marcar você no Instagram: o QR Code do cartão já leva até lá.',
];

export const KitEmbalagens: React.FC = () => {
  const saved = useMemo(loadSaved, []);
  const [brand, setBrand] = useState<BrandData>(saved.brand);
  const [logoSrc, setLogoSrc] = useState<string>(saved.logo);
  const [logo, setLogo] = useState<HTMLImageElement | null>(null);
  const [qr, setQr] = useState<HTMLCanvasElement | null>(null);
  const [fontsOk, setFontsOk] = useState(false);
  const [previews, setPreviews] = useState<Record<string, string>>({});
  const [mockup, setMockup] = useState<string>('');
  const [busy, setBusy] = useState<string>('');
  const [msg, setMsg] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const set = <K extends keyof BrandData>(k: K, v: BrandData[K]) => setBrand((b) => ({ ...b, [k]: v }));

  useEffect(() => {
    loadKitFonts()
      .then(() => setFontsOk(true))
      .catch(() => setFontsOk(true));
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify({ brand, logo: logoSrc }));
    } catch {
      /* logo grande demais para salvar: segue sem salvar */
    }
  }, [brand, logoSrc]);

  useEffect(() => {
    let alive = true;
    if (!logoSrc) {
      setLogo(null);
      return;
    }
    loadImage(logoSrc)
      .then((img) => alive && setLogo(img))
      .catch(() => alive && setLogo(null));
    return () => {
      alive = false;
    };
  }, [logoSrc]);

  const url = qrUrl(brand);
  useEffect(() => {
    let alive = true;
    if (!url) {
      setQr(null);
      return;
    }
    const cv = document.createElement('canvas');
    QRCode.toCanvas(cv, url, { margin: 0, width: 600, errorCorrectionLevel: 'M', color: { dark: '#111111', light: '#ffffff' } })
      .then(() => alive && setQr(cv))
      .catch(() => alive && setQr(null));
    return () => {
      alive = false;
    };
  }, [url]);

  const theme = resolveTheme(brand);
  const drawCtx: DrawCtx = useMemo(() => ({ b: brand, t: theme, logo, qr }), [brand, theme, logo, qr]);

  useEffect(() => {
    if (!fontsOk) return;
    const id = setTimeout(() => {
      const out: Record<string, string> = {};
      for (const p of PIECES) out[p.id] = renderPiece(p, drawCtx, 6).toDataURL('image/png');
      setPreviews(out);
      setMockup(renderMockup(drawCtx, 7).toDataURL('image/jpeg', 0.9));
    }, 160);
    return () => clearTimeout(id);
  }, [drawCtx, fontsOk]);

  const flash = (m: string) => {
    setMsg(m);
    setTimeout(() => setMsg(''), 2500);
  };

  const run = async (key: string, fn: () => Promise<void> | void) => {
    setBusy(key);
    await new Promise((r) => setTimeout(r, 30));
    try {
      await fn();
      flash('Download iniciado ✓');
    } catch {
      flash('Não foi possível gerar o arquivo. Tente de novo.');
    } finally {
      setBusy('');
    }
  };

  const base = slug(brand.name);
  const downloadAll = () => run('all', () => saveBlob(buildPdf(PIECES, drawCtx), `kit-embalagens-${base}-imprimir-em-casa.pdf`));
  const downloadAllShop = () => run('all-shop', () => saveBlob(buildPrintShopPdf(PIECES, drawCtx), `kit-embalagens-${base}-para-grafica.pdf`));
  const downloadSheet = (p: Piece) => run(`pdf-${p.id}`, () => saveBlob(buildPdf([p], drawCtx), `${p.id}-${base}-a4.pdf`));
  const downloadShop = (p: Piece) => run(`shop-${p.id}`, () => saveBlob(buildPrintShopPdf([p], drawCtx), `${p.id}-${base}-grafica.pdf`));
  const downloadMockup = () => run('mockup', async () => saveBlob(await canvasPng(renderMockup(drawCtx, 10)), `embalagem-${base}.png`));
  const downloadPng = (p: Piece) => run(`png-${p.id}`, async () => saveBlob(await piecePng(p, drawCtx), `${p.id}-${base}.png`));

  const onLogo = async (f?: File) => {
    if (!f) return;
    if (!/^image\//.test(f.type)) return flash('Envie uma imagem (PNG ou JPG).');
    try {
      setLogoSrc(await normalizeLogo(f));
    } catch {
      flash('Não consegui ler essa imagem.');
    }
  };

  const step = (n: number, title: string, sub?: string) => (
    <div className="flex items-start gap-3">
      <span className="w-7 h-7 rounded-full bg-gradient-to-br from-[#ff5500] to-[#ff9a3d] text-white text-xs font-black flex items-center justify-center shrink-0 shadow-[0_4px_14px_rgba(255,85,0,0.35)]">{n}</span>
      <div>
        <h2 className="text-[15px] font-black text-white leading-tight">{title}</h2>
        {sub && <p className="text-[11px] text-neutral-400">{sub}</p>}
      </div>
    </div>
  );

  const chip = (active: boolean) =>
    `rounded-xl border text-xs font-bold cursor-pointer transition ${active ? 'bg-[#ff5500]/15 border-[#ff5500] text-white shadow-[0_0_0_1px_rgba(255,85,0,0.35)]' : 'bg-[#0d0f14] border-[#262b3b] text-neutral-300 hover:border-[#3a4156]'}`;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-[380px_1fr] gap-5 items-start">
        {/* ---------------------------------------------------------- FORM */}
        <div className="rounded-3xl bg-[#11141c] border border-[#222736] p-4 sm:p-5 space-y-5 lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)] lg:overflow-y-auto">
          <section className="space-y-3.5">
            {step(1, 'Sua marca', 'Preencha uma vez: fica salvo neste aparelho.')}
            <div className="flex items-center gap-3">
              <div className="w-16 h-16 rounded-2xl bg-white flex items-center justify-center overflow-hidden shrink-0 border border-[#262b3b] p-1">
                {logoSrc ? <img src={logoSrc} alt="Logo" className="max-w-full max-h-full object-contain" /> : <ImageIcon className="w-6 h-6 text-neutral-400" />}
              </div>
              <div className="flex flex-col gap-1.5">
                <button type="button" onClick={() => fileRef.current?.click()} className="px-3 py-2 rounded-xl bg-white text-black text-xs font-black flex items-center gap-1.5 cursor-pointer hover:bg-neutral-200">
                  <Upload className="w-3.5 h-3.5" /> {logoSrc ? 'Trocar logo' : 'Enviar meu logo'}
                </button>
                {logoSrc ? (
                  <button type="button" onClick={() => setLogoSrc('')} className="text-[11px] text-neutral-400 flex items-center gap-1 cursor-pointer">
                    <X className="w-3 h-3" /> Tirar logo (usar iniciais)
                  </button>
                ) : (
                  <span className="text-[11px] text-neutral-500">PNG com fundo transparente fica perfeito.</span>
                )}
              </div>
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => void onLogo(e.target.files?.[0])} />
            </div>
            <label className="block space-y-1">
              <span className={labelCls}>Nome da loja</span>
              <input className={inputCls} value={brand.name} maxLength={40} onChange={(e) => set('name', e.target.value)} />
            </label>
            <div className="grid grid-cols-2 gap-2">
              <label className="block space-y-1">
                <span className={labelCls}>Instagram</span>
                <input className={inputCls} value={brand.instagram} maxLength={40} placeholder="@sualoja" onChange={(e) => set('instagram', e.target.value)} />
              </label>
              <label className="block space-y-1">
                <span className={labelCls}>WhatsApp</span>
                <input className={inputCls} value={brand.whatsapp} maxLength={20} inputMode="tel" placeholder="(11) 98765-4321" onChange={(e) => set('whatsapp', e.target.value)} />
              </label>
            </div>
            <div className="space-y-1">
              <span className={labelCls}>O QR Code dos cartões leva para</span>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    ['instagram', 'Instagram'],
                    ['whatsapp', 'WhatsApp'],
                    ['link', 'Outro link'],
                  ] as const
                ).map(([id, lab]) => (
                  <button key={id} type="button" onClick={() => set('qrTarget', id)} className={`py-2 ${chip(brand.qrTarget === id)}`}>
                    {lab}
                  </button>
                ))}
              </div>
              {brand.qrTarget === 'link' && (
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <input className={inputCls} value={brand.link} placeholder="Link (ex.: avaliação Google)" onChange={(e) => set('link', e.target.value)} />
                  <input className={inputCls} value={brand.linkLabel} maxLength={24} placeholder="Texto do QR" onChange={(e) => set('linkLabel', e.target.value)} />
                </div>
              )}
              {!url && <p className="text-[11px] text-amber-300">Preencha o {brand.qrTarget === 'whatsapp' ? 'WhatsApp' : brand.qrTarget === 'link' ? 'link' : 'Instagram'} para gerar o QR Code.</p>}
            </div>
          </section>

          <section className="space-y-3.5 pt-4 border-t border-white/5">
            {step(2, 'Visual', 'Combine estilo, cor e letra.')}
            <div className="space-y-1">
              <span className={labelCls}>Estilo</span>
              <div className="grid grid-cols-3 gap-2">
                {STYLES.map((st) => (
                  <button key={st.id} type="button" onClick={() => set('style', st.id)} className={`p-2 text-left ${chip(brand.style === st.id)}`}>
                    <div className="text-xs font-black">{st.label}</div>
                    <div className="text-[10px] font-medium text-neutral-400 leading-tight mt-0.5">{st.desc}</div>
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-1">
              <span className={labelCls}>Cores</span>
              <div className="grid grid-cols-4 gap-2">
                {THEMES.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    title={t.label}
                    aria-label={t.label}
                    onClick={() => set('themeId', t.id)}
                    className={`h-10 rounded-xl border-2 cursor-pointer flex items-center justify-center transition ${brand.themeId === t.id ? 'border-white scale-[1.04]' : 'border-transparent'}`}
                    style={{ background: `linear-gradient(135deg, ${t.bg} 0 48%, ${t.accent} 52% 100%)` }}
                  >
                    {brand.themeId === t.id && <Check className="w-4 h-4 drop-shadow" style={{ color: t.onAccent }} />}
                  </button>
                ))}
                <label
                  title="Minha cor"
                  className={`h-10 rounded-xl border-2 cursor-pointer flex items-center justify-center text-[10px] font-black relative overflow-hidden ${brand.themeId === 'custom' ? 'border-white' : 'border-transparent'}`}
                  style={{ background: brand.customAccent }}
                >
                  <span className="text-white [text-shadow:0_1px_2px_rgba(0,0,0,0.8)] leading-tight text-center">MINHA COR</span>
                  <input
                    type="color"
                    value={brand.customAccent}
                    onChange={(e) => setBrand((b) => ({ ...b, customAccent: e.target.value, themeId: 'custom' }))}
                    className="absolute inset-0 opacity-0 cursor-pointer"
                  />
                </label>
              </div>
            </div>
            <div className="space-y-1">
              <span className={labelCls}>Letra dos títulos</span>
              <div className="grid grid-cols-4 gap-2">
                {FONTS.map((f) => (
                  <button key={f.id} type="button" onClick={() => set('titleFont', f.id)} style={{ fontFamily: fontsOk ? f.css : undefined }} className={`py-1.5 !text-[15px] ${chip(brand.titleFont === f.id)}`}>
                    {f.label}
                  </button>
                ))}
              </div>
            </div>
          </section>

          <section className="space-y-3.5 pt-4 border-t border-white/5">
            {step(3, 'Textos')}
            <label className="block space-y-1">
              <span className={labelCls}>Título do cartão de agradecimento</span>
              <input className={inputCls} value={brand.thanksTitle} maxLength={24} onChange={(e) => set('thanksTitle', e.target.value)} />
              <div className="flex flex-wrap gap-1.5 pt-1">
                {['Obrigada!', 'Obrigado!', 'Gratidão!', 'Feito para você'].map((t) => (
                  <button key={t} type="button" onClick={() => set('thanksTitle', t)} className="px-2 py-1 rounded-lg bg-[#181b25] border border-[#262b3b] text-[10px] font-bold text-neutral-300 cursor-pointer">
                    {t}
                  </button>
                ))}
              </div>
            </label>
            <label className="block space-y-1">
              <span className={labelCls}>Mensagem do cartão</span>
              <textarea className={`${inputCls} min-h-[80px]`} value={brand.thanksMessage} maxLength={150} onChange={(e) => set('thanksMessage', e.target.value)} />
            </label>
            <label className="block space-y-1">
              <span className={labelCls}>Assinatura (opcional)</span>
              <input className={inputCls} value={brand.signature} maxLength={34} placeholder="Ex.: Com carinho, Ana" onChange={(e) => set('signature', e.target.value)} />
            </label>
            <div className="grid grid-cols-[112px_1fr] gap-2">
              <label className="block space-y-1">
                <span className={labelCls}>Cupom</span>
                <input className={`${inputCls} uppercase`} value={brand.coupon} maxLength={14} onChange={(e) => set('coupon', e.target.value)} />
              </label>
              <label className="block space-y-1">
                <span className={labelCls}>O que o cupom dá</span>
                <input className={inputCls} value={brand.couponText} maxLength={60} onChange={(e) => set('couponText', e.target.value)} />
              </label>
            </div>
            <button
              type="button"
              onClick={() => {
                setBrand(DEFAULT_BRAND);
                setLogoSrc('');
              }}
              className="text-[11px] text-neutral-500 underline cursor-pointer"
            >
              Voltar ao exemplo
            </button>
          </section>
        </div>

        {/* ---------------------------------------------------------- RESULTADO */}
        <div className="space-y-5 min-w-0">
          <section className="rounded-3xl bg-[#11141c] border border-[#222736] overflow-hidden">
            <div className="px-4 sm:px-5 pt-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#facc15]" />
                <h2 className="text-[15px] font-black text-white">Sua embalagem montada</h2>
              </div>
              <button
                type="button"
                disabled={!mockup || !!busy}
                onClick={downloadMockup}
                className="px-3 py-1.5 rounded-lg bg-[#181b25] border border-[#262b3b] text-[11px] font-bold text-neutral-200 flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
              >
                {busy === 'mockup' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ImageIcon className="w-3.5 h-3.5" />} Baixar imagem para divulgar
              </button>
            </div>
            <div className="p-3 sm:p-4">
              <div className="rounded-2xl overflow-hidden aspect-[16/10] bg-[#e9e3d8] flex items-center justify-center">
                {mockup ? <img src={mockup} alt="Prévia da embalagem montada" className="w-full h-full object-cover" /> : <Loader2 className="w-6 h-6 text-neutral-500 animate-spin" />}
              </div>
            </div>
          </section>

          <section className="rounded-3xl p-[1px] bg-gradient-to-r from-[#ff5500] via-[#ff8a3d] to-[#facc15]">
            <div className="rounded-3xl bg-[#14110e] p-4 sm:p-5 grid grid-cols-1 md:grid-cols-[1fr_auto] gap-4 items-center">
              <div>
                <div className="text-white font-black text-lg leading-tight">Baixar o kit completo</div>
                <div className="text-neutral-400 text-xs mt-0.5">As 7 peças com a sua marca. Escolha onde vai imprimir:</div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={!fontsOk || !!busy}
                  onClick={downloadAll}
                  className="px-4 py-3 rounded-xl bg-gradient-to-r from-[#ff5500] to-[#ff7a1a] text-white text-left disabled:opacity-60 cursor-pointer shadow-[0_8px_24px_rgba(255,85,0,0.35)]"
                >
                  <div className="flex items-center gap-2 text-sm font-black uppercase">
                    {busy === 'all' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Home className="w-4 h-4" />} Imprimir em casa
                  </div>
                  <div className="text-[10px] text-white/85 font-semibold">7 folhas A4 com linha de corte</div>
                </button>
                <button
                  type="button"
                  disabled={!fontsOk || !!busy}
                  onClick={downloadAllShop}
                  className="px-4 py-3 rounded-xl bg-white text-[#14110e] text-left disabled:opacity-60 cursor-pointer"
                >
                  <div className="flex items-center gap-2 text-sm font-black uppercase">
                    {busy === 'all-shop' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Store className="w-4 h-4" />} Para gráfica
                  </div>
                  <div className="text-[10px] text-neutral-600 font-semibold">Tamanho exato, sangria e marcas de corte</div>
                </button>
              </div>
            </div>
          </section>
          {msg && <div className="text-xs font-bold text-emerald-300">{msg}</div>}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {PIECES.map((p) => (
              <article key={p.id} className="rounded-2xl bg-[#11141c] border border-[#222736] p-3.5 flex flex-col gap-3 hover:border-[#343b52] transition">
                <div className="rounded-xl bg-[radial-gradient(ellipse_at_center,#f1ece4_0%,#ddd5c8_100%)] p-5 flex items-center justify-center h-[220px]">
                  {previews[p.id] ? (
                    <img
                      src={previews[p.id]}
                      alt={p.name}
                      className={`max-h-full max-w-full object-contain shadow-[0_10px_24px_rgba(60,40,20,0.28)] ${p.round ? 'rounded-full' : 'rounded-[2px]'}`}
                    />
                  ) : (
                    <Loader2 className="w-5 h-5 text-neutral-500 animate-spin" />
                  )}
                </div>
                <div className="px-0.5">
                  <h3 className="text-sm font-black text-white">{p.name}</h3>
                  <p className="text-[11px] text-neutral-400 leading-relaxed">{p.desc}</p>
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    <span className="px-2 py-0.5 rounded-md bg-[#181b25] text-[10px] font-bold text-neutral-300">{p.round ? `Ø ${p.w / 10} cm` : `${p.w / 10} × ${p.h / 10} cm`}</span>
                    <span className="px-2 py-0.5 rounded-md bg-[#181b25] text-[10px] font-bold text-neutral-300">{p.cols * p.rows} por folha</span>
                    <span className="px-2 py-0.5 rounded-md bg-[#181b25] text-[10px] font-bold text-neutral-300">{p.paper}</span>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-1.5 mt-auto">
                  <button
                    type="button"
                    disabled={!fontsOk || !!busy}
                    onClick={() => downloadSheet(p)}
                    className="py-2.5 rounded-xl bg-[#ff5500] hover:bg-[#ff661a] text-white text-[10.5px] font-black uppercase flex items-center justify-center gap-1 disabled:opacity-50 cursor-pointer"
                  >
                    {busy === `pdf-${p.id}` ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />} Folha A4
                  </button>
                  <button
                    type="button"
                    disabled={!fontsOk || !!busy}
                    onClick={() => downloadShop(p)}
                    className="py-2.5 rounded-xl bg-[#181b25] border border-[#262b3b] text-[10.5px] font-bold text-neutral-200 flex items-center justify-center gap-1 disabled:opacity-50 cursor-pointer"
                  >
                    {busy === `shop-${p.id}` ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Store className="w-3.5 h-3.5" />} Gráfica
                  </button>
                  <button
                    type="button"
                    disabled={!fontsOk || !!busy}
                    onClick={() => downloadPng(p)}
                    className="py-2.5 rounded-xl bg-[#181b25] border border-[#262b3b] text-[10.5px] font-bold text-neutral-200 flex items-center justify-center gap-1 disabled:opacity-50 cursor-pointer"
                  >
                    {busy === `png-${p.id}` ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ImageIcon className="w-3.5 h-3.5" />} PNG
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="rounded-3xl bg-[#11141c] border border-[#222736] p-4 sm:p-5 space-y-3">
          <h2 className="text-base font-black text-white flex items-center gap-2">
            <Printer className="w-4 h-4 text-[#ff5500]" /> Como imprimir e recortar
          </h2>
          <ul className="space-y-2">
            {PRINT_TIPS.map((t) => (
              <li key={t} className="text-xs text-neutral-300 flex items-start gap-2 leading-relaxed">
                <Scissors className="w-3.5 h-3.5 text-neutral-500 shrink-0 mt-0.5" /> {t}
              </li>
            ))}
          </ul>
        </section>
        <section className="rounded-3xl bg-[#11141c] border border-[#222736] p-4 sm:p-5 space-y-3">
          <h2 className="text-base font-black text-white flex items-center gap-2">
            <ShoppingBag className="w-4 h-4 text-[#ff5500]" /> Montagem da embalagem que encanta
          </h2>
          <ol className="space-y-2">
            {ASSEMBLY.map((t, i) => (
              <li key={t} className="text-xs text-neutral-300 flex items-start gap-2 leading-relaxed">
                <span className="w-5 h-5 rounded-full bg-[#ff5500]/15 text-[#ff9a5c] text-[10px] font-black flex items-center justify-center shrink-0">{i + 1}</span> {t}
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  );
};

export default KitEmbalagens;
