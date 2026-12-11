/**
 * Kit Embalagens Profissionais: desenho de cada peça em canvas, em milímetros.
 * Tudo roda no navegador do cliente (sem servidor, sem banco).
 */

export type TitleFont = 'elegante' | 'classica' | 'moderna' | 'divertida';
export type QrTarget = 'instagram' | 'whatsapp' | 'link';
export type DesignStyle = 'classico' | 'minimal' | 'moderno';

export interface BrandData {
  name: string;
  instagram: string;
  whatsapp: string;
  link: string;
  linkLabel: string;
  qrTarget: QrTarget;
  thanksTitle: string;
  thanksMessage: string;
  signature: string;
  coupon: string;
  couponText: string;
  themeId: string;
  customAccent: string;
  titleFont: TitleFont;
  style: DesignStyle;
}

export const DEFAULT_BRAND: BrandData = {
  name: 'Ateliê 3D da Ana',
  instagram: 'atelie3dana',
  whatsapp: '11987654321',
  link: '',
  linkLabel: 'Avalie nossa loja',
  qrTarget: 'instagram',
  thanksTitle: 'Obrigada!',
  thanksMessage: 'Sua peça foi impressa camada por camada, pensando em você. Obrigada por apoiar um pequeno negócio!',
  signature: 'Com carinho, Ana',
  coupon: 'VOLTEI10',
  couponText: '10% OFF na sua próxima compra',
  themeId: 'rosa',
  customAccent: '#ff5500',
  titleFont: 'elegante',
  style: 'classico',
};

export const STYLES: Array<{ id: DesignStyle; label: string; desc: string }> = [
  { id: 'classico', label: 'Clássico', desc: 'Fundo suave e detalhes delicados' },
  { id: 'minimal', label: 'Minimalista', desc: 'Branco, fino e elegante' },
  { id: 'moderno', label: 'Moderno', desc: 'Cor cheia, marcante' },
];

export interface Theme {
  id: string;
  label: string;
  bg: string;
  text: string;
  accent: string;
  soft: string;
  muted: string;
  onAccent: string;
  dark?: boolean;
}

export const THEMES: Theme[] = [
  { id: 'rosa', label: 'Rosa delicado', bg: '#fff6f8', text: '#4a2633', accent: '#d9537c', soft: '#fbdde6', muted: '#9b7682', onAccent: '#ffffff' },
  { id: 'preto', label: 'Preto & dourado', bg: '#141414', text: '#f4efe2', accent: '#d4af37', soft: '#2b2719', muted: '#a8a08a', onAccent: '#1a1a1a', dark: true },
  { id: 'azul', label: 'Azul moderno', bg: '#f4f8ff', text: '#13223f', accent: '#2563eb', soft: '#dce7ff', muted: '#6b7a99', onAccent: '#ffffff' },
  { id: 'verde', label: 'Verde natural', bg: '#f6f8f1', text: '#253214', accent: '#5a7d1a', soft: '#e2ead0', muted: '#7d8a6a', onAccent: '#ffffff' },
  { id: 'lilas', label: 'Lilás', bg: '#f9f6ff', text: '#2f2050', accent: '#8b5cf6', soft: '#ebe3ff', muted: '#857aa3', onAccent: '#ffffff' },
  { id: 'laranja', label: 'Laranja vibrante', bg: '#fff8f2', text: '#3b1f0b', accent: '#ef6a12', soft: '#ffe3cc', muted: '#9a7a62', onAccent: '#ffffff' },
  { id: 'terracota', label: 'Terracota', bg: '#fbf5f0', text: '#3d2418', accent: '#b5562f', soft: '#f1dccf', muted: '#94766a', onAccent: '#ffffff' },
];

function hexToRgb(h: string) {
  const n = parseInt(h.replace('#', '').padEnd(6, '0').slice(0, 6), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function mix(a: string, b: string, t: number) {
  const A = hexToRgb(a);
  const B = hexToRgb(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
function rgba(h: string, a: number) {
  const [r, g, b] = hexToRgb(h);
  return `rgba(${r},${g},${b},${a})`;
}
function luminance(h: string) {
  const [r, g, b] = hexToRgb(h).map((v) => v / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function resolveTheme(b: BrandData): Theme {
  if (b.themeId !== 'custom') return THEMES.find((t) => t.id === b.themeId) || THEMES[0];
  const a = /^#[0-9a-f]{6}$/i.test(b.customAccent) ? b.customAccent : '#ff5500';
  return {
    id: 'custom',
    label: 'Minha cor',
    accent: a,
    bg: mix(a, '#ffffff', 0.95),
    soft: mix(a, '#ffffff', 0.8),
    text: mix(a, '#000000', 0.72),
    muted: mix(mix(a, '#000000', 0.5), '#ffffff', 0.35),
    onAccent: luminance(a) > 0.6 ? '#1a1a1a' : '#ffffff',
  };
}

/** Cores de cada estilo, derivadas do tema. */
interface Tok {
  paper: string;
  ink: string;
  accent: string;
  soft: string;
  muted: string;
  line: string;
  band: string;
  bandInk: string;
  panel: string;
  panelInk: string;
  monoBg: string;
  monoFg: string;
  logoDisc: boolean;
  /** Papel claro para escrever à mão (etiqueta de envio) */
  writePaper: string;
  writeInk: string;
}

export function tokens(d: DrawCtx): Tok {
  const t = d.t;
  if (d.b.style === 'moderno') {
    const band = mix(t.accent, '#000000', 0.22);
    return {
      paper: t.accent,
      ink: t.onAccent,
      accent: t.onAccent,
      soft: rgba(t.onAccent, 0.13),
      muted: rgba(t.onAccent, 0.78),
      line: rgba(t.onAccent, 0.45),
      band,
      bandInk: luminance(band) > 0.5 ? '#1a1a1a' : '#ffffff',
      panel: band,
      panelInk: luminance(band) > 0.5 ? '#1a1a1a' : '#ffffff',
      monoBg: t.onAccent,
      monoFg: t.accent,
      logoDisc: true,
      writePaper: '#ffffff',
      writeInk: '#222222',
    };
  }
  if (d.b.style === 'minimal') {
    return {
      paper: t.dark ? t.bg : '#ffffff',
      ink: t.text,
      accent: t.accent,
      soft: t.dark ? t.soft : mix(t.soft, '#ffffff', 0.45),
      muted: t.muted,
      line: rgba(t.accent, 0.6),
      band: t.accent,
      bandInk: t.onAccent,
      panel: t.dark ? t.bg : '#ffffff',
      panelInk: t.text,
      monoBg: t.accent,
      monoFg: t.onAccent,
      logoDisc: false,
      writePaper: '#ffffff',
      writeInk: t.dark ? '#222222' : t.text,
    };
  }
  return {
    paper: t.bg,
    ink: t.text,
    accent: t.accent,
    soft: t.soft,
    muted: t.muted,
    line: rgba(t.muted, 0.5),
    band: t.accent,
    bandInk: t.onAccent,
    panel: t.soft,
    panelInk: t.text,
    monoBg: t.accent,
    monoFg: t.onAccent,
    logoDisc: false,
    writePaper: t.dark ? '#ffffff' : t.bg,
    writeInk: t.dark ? '#222222' : t.text,
  };
}

// ------------------------------------------------------------------ fontes
const TITLE_FAMILY: Record<TitleFont, [string, number]> = {
  elegante: ['K3Script', 400],
  classica: ['K3Serif', 700],
  moderna: ['K3Bold', 700],
  divertida: ['K3Fun', 400],
};
/** Ajuste visual: a cursiva é "menor" no mesmo tamanho */
const TITLE_SCALE: Record<TitleFont, number> = { elegante: 1.45, classica: 1.0, moderna: 1, divertida: 1.05 };

let fontsPromise: Promise<void> | null = null;
export function loadKitFonts(): Promise<void> {
  if (!fontsPromise) {
    const faces = [
      new FontFace('K3Body', 'url(/fonts/Poppins-Regular.woff2)', { weight: '400' }),
      new FontFace('K3Body', 'url(/fonts/Poppins-SemiBold.woff2)', { weight: '600' }),
      new FontFace('K3Bold', 'url(/fonts/Poppins-Bold.ttf)', { weight: '700' }),
      new FontFace('K3Fun', 'url(/fonts/LilitaOne-Regular.ttf)'),
      new FontFace('K3Script', 'url(/fonts/GreatVibes-Regular.ttf)'),
      new FontFace('K3Serif', 'url(/fonts/PlayfairDisplay-Bold.woff2)', { weight: '700' }),
      new FontFace('K3SerifIt', 'url(/fonts/PlayfairDisplay-SemiBoldItalic.woff2)', { weight: '600', style: 'italic' }),
    ];
    fontsPromise = Promise.all(faces.map((f) => f.load())).then((list) => {
      list.forEach((f) => document.fonts.add(f));
    });
  }
  return fontsPromise;
}

// ------------------------------------------------------------------ contexto
export interface DrawCtx {
  b: BrandData;
  t: Theme;
  logo: HTMLImageElement | null;
  qr: HTMLCanvasElement | null;
}

type C = CanvasRenderingContext2D;

export const handle = (ig: string) =>
  ig.trim() ? '@' + ig.trim().replace(/^https?:\/\/(www\.)?instagram\.com\//, '').replace(/^@+/, '').replace(/\/.*$/, '') : '';
const digits = (s: string) => s.replace(/\D/g, '');

export function formatWhats(w: string) {
  let d = digits(w);
  if (d.startsWith('55') && d.length >= 12) d = d.slice(2);
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return w.trim();
}

export function qrUrl(b: BrandData): string {
  if (b.qrTarget === 'whatsapp' && digits(b.whatsapp)) {
    const d = digits(b.whatsapp);
    return `https://wa.me/${d.startsWith('55') && d.length >= 12 ? d : '55' + d}`;
  }
  if (b.qrTarget === 'link' && b.link.trim()) {
    const l = b.link.trim();
    return /^https?:\/\//i.test(l) ? l : 'https://' + l;
  }
  const h = handle(b.instagram).slice(1);
  return h ? `https://instagram.com/${h}` : '';
}

function qrCaption(b: BrandData) {
  if (b.qrTarget === 'whatsapp') return 'Peça pelo WhatsApp';
  if (b.qrTarget === 'link') return b.linkLabel.trim() || 'Acesse aqui';
  return handle(b.instagram) ? `Siga ${handle(b.instagram)}` : 'Siga a loja';
}

function setFont(c: C, family: string, size: number, weight: number | string = 400, italic = false) {
  c.font = `${italic ? 'italic ' : ''}${weight} ${size}px ${family}`;
}

function spacing(c: C, mm: number) {
  (c as unknown as { letterSpacing: string }).letterSpacing = `${mm}px`;
}

/** Diminui a fonte até o texto caber na largura. */
function fit(c: C, text: string, family: string, maxW: number, start: number, min: number, weight: number | string = 400, italic = false) {
  let s = start;
  setFont(c, family, s, weight, italic);
  while (s > min && c.measureText(text).width > maxW) {
    s -= 0.1;
    setFont(c, family, s, weight, italic);
  }
  return s;
}

function titleFit(c: C, d: DrawCtx, text: string, maxW: number, base: number, min = 3) {
  const [fam, w] = TITLE_FAMILY[d.b.titleFont] || TITLE_FAMILY.elegante;
  spacing(c, 0);
  return fit(c, text, fam, maxW, base * (TITLE_SCALE[d.b.titleFont] || 1), min, w);
}

/** Rótulo em CAIXA ALTA espaçada (estilo minimalista / elementos pequenos). */
function label(c: C, text: string, x: number, y: number, maxW: number, size: number, align: CanvasTextAlign = 'left', weight = 600, track = 0.32) {
  spacing(c, track);
  fit(c, text.toUpperCase(), 'K3Body', maxW, size, size * 0.6, weight);
  c.textAlign = align;
  c.fillText(text.toUpperCase(), x, y);
  c.textAlign = 'left';
  spacing(c, 0);
}

function wrap(c: C, text: string, maxW: number): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (c.measureText(test).width > maxW && line) {
      lines.push(line);
      line = w;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

/** Texto em bloco com no máximo N linhas (diminui a fonte se precisar). */
function paragraph(c: C, text: string, x: number, y: number, maxW: number, size: number, maxLines: number, align: CanvasTextAlign = 'left', lh = 1.38, weight = 400) {
  let s = size;
  let lines: string[];
  spacing(c, 0);
  for (;;) {
    setFont(c, 'K3Body', s, weight);
    lines = wrap(c, text, maxW);
    if (lines.length <= maxLines || s <= size * 0.72) break;
    s -= 0.1;
  }
  lines = lines.slice(0, maxLines);
  c.textAlign = align;
  lines.forEach((l, i) => c.fillText(l, x, y + i * s * lh));
  c.textAlign = 'left';
  return y + lines.length * s * lh;
}

function rr(c: C, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

function initials(name: string) {
  const parts = name.replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter((p) => p.length > 2 || /\d/.test(p));
  const src = parts.length ? parts : name.split(/\s+/).filter(Boolean);
  return (src.slice(0, 2).map((p) => p[0]).join('') || '3D').toUpperCase();
}

function drawLogo(c: C, d: DrawCtx, cx: number, cy: number, size: number) {
  const k = tokens(d);
  if (d.logo && d.logo.width) {
    let inner = size;
    if (k.logoDisc) {
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.arc(cx, cy, size / 2, 0, Math.PI * 2);
      c.fill();
      inner = size * 0.68;
    }
    const s = Math.min(inner / d.logo.width, inner / d.logo.height);
    const w = d.logo.width * s;
    const h = d.logo.height * s;
    c.drawImage(d.logo, cx - w / 2, cy - h / 2, w, h);
    return;
  }
  c.fillStyle = k.monoBg;
  c.beginPath();
  c.arc(cx, cy, size / 2, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = k.monoFg;
  c.globalAlpha = 0.35;
  c.lineWidth = Math.max(0.15, size * 0.025);
  c.beginPath();
  c.arc(cx, cy, size / 2 - size * 0.09, 0, Math.PI * 2);
  c.stroke();
  c.globalAlpha = 1;
  c.fillStyle = k.monoFg;
  const ini = initials(d.b.name);
  spacing(c, 0);
  fit(c, ini, 'K3Serif', size * 0.6, size * 0.44, 1, 700);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(ini, cx, cy + size * 0.02);
  c.textAlign = 'left';
  c.textBaseline = 'alphabetic';
}

function drawQr(c: C, d: DrawCtx, x: number, y: number, s: number) {
  c.fillStyle = '#ffffff';
  rr(c, x - 1.2, y - 1.2, s + 2.4, s + 2.4, 1.6);
  c.fill();
  if (d.qr) {
    c.imageSmoothingEnabled = false;
    c.drawImage(d.qr, x, y, s, s);
    c.imageSmoothingEnabled = true;
  } else {
    c.fillStyle = '#e5e5e5';
    c.fillRect(x, y, s, s);
  }
}

function heart(c: C, x: number, y: number, s: number) {
  c.beginPath();
  c.moveTo(x, y + s * 0.3);
  c.bezierCurveTo(x, y, x - s * 0.5, y, x - s * 0.5, y + s * 0.3);
  c.bezierCurveTo(x - s * 0.5, y + s * 0.6, x, y + s * 0.75, x, y + s);
  c.bezierCurveTo(x, y + s * 0.75, x + s * 0.5, y + s * 0.6, x + s * 0.5, y + s * 0.3);
  c.bezierCurveTo(x + s * 0.5, y, x, y, x, y + s * 0.3);
  c.fill();
}

function diamond(c: C, x: number, y: number, r: number) {
  c.beginPath();
  c.moveTo(x, y - r);
  c.lineTo(x + r, y);
  c.lineTo(x, y + r);
  c.lineTo(x - r, y);
  c.closePath();
  c.fill();
}

/** Ornamento — linha · losango · linha */
function ornament(c: C, cx: number, y: number, w: number, color: string) {
  c.strokeStyle = color;
  c.fillStyle = color;
  c.lineWidth = 0.22;
  c.beginPath();
  c.moveTo(cx - w / 2, y);
  c.lineTo(cx - 1.4, y);
  c.moveTo(cx + 1.4, y);
  c.lineTo(cx + w / 2, y);
  c.stroke();
  diamond(c, cx, y, 0.7);
}

function upArrow(c: C, cx: number, y: number, w: number, h: number) {
  c.beginPath();
  c.moveTo(cx, y);
  c.lineTo(cx + w / 2, y + h * 0.45);
  c.lineTo(cx + w * 0.17, y + h * 0.45);
  c.lineTo(cx + w * 0.17, y + h);
  c.lineTo(cx - w * 0.17, y + h);
  c.lineTo(cx - w * 0.17, y + h * 0.45);
  c.lineTo(cx - w / 2, y + h * 0.45);
  c.closePath();
  c.fill();
}

function arcText(c: C, text: string, cx: number, cy: number, r: number, top: boolean) {
  const chars = Array.from(text);
  const widths = chars.map((ch) => c.measureText(ch).width);
  const total = widths.reduce((a, b) => a + b, 0) / r;
  let cum = 0;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  chars.forEach((ch, i) => {
    const mid = (cum + widths[i] / 2) / r;
    const a = top ? -Math.PI / 2 - total / 2 + mid : Math.PI / 2 + total / 2 - mid;
    c.save();
    c.translate(cx + r * Math.cos(a), cy + r * Math.sin(a));
    c.rotate(top ? a + Math.PI / 2 : a - Math.PI / 2);
    c.fillText(ch, 0, 0);
    c.restore();
    cum += widths[i];
  });
  c.textAlign = 'left';
  c.textBaseline = 'alphabetic';
}

/** Fundo + decoração de cada estilo (peças retangulares). */
function background(c: C, d: DrawCtx, w: number, h: number) {
  const k = tokens(d);
  c.fillStyle = k.paper;
  c.fillRect(-4, -4, w + 8, h + 8);
  if (d.b.style === 'classico') {
    c.fillStyle = k.soft;
    c.beginPath();
    c.arc(w + 2, -4, Math.min(w, h) * 0.52, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.arc(-5, h + 5, Math.min(w, h) * 0.24, 0, Math.PI * 2);
    c.fill();
    c.globalAlpha = 0.55;
    c.fillStyle = d.t.accent;
    for (let i = 0; i < (w > h ? 3 : 0); i++) {
      c.beginPath();
      c.arc(w - Math.min(w, h) * 0.52 - 2 - i * 2.2, 3.2 + i * 0.9, 0.35, 0, Math.PI * 2);
      c.fill();
    }
    c.globalAlpha = 1;
  } else if (d.b.style === 'minimal') {
    c.strokeStyle = k.line;
    c.lineWidth = 0.2;
    c.strokeRect(2.4, 2.4, w - 4.8, h - 4.8);
  } else {
    c.fillStyle = k.soft;
    c.beginPath();
    c.arc(w * 0.96, h * 0.02, Math.min(w, h) * 0.62, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.arc(w * 0.04, h * 1.02, Math.min(w, h) * 0.22, 0, Math.PI * 2);
    c.fill();
  }
}

// ------------------------------------------------------------------ peças
export interface Piece {
  id: string;
  name: string;
  desc: string;
  paper: string;
  w: number;
  h: number;
  round?: boolean;
  cols: number;
  rows: number;
  gap: number;
  draw: (c: C, d: DrawCtx) => void;
}

export const PIECES: Piece[] = [
  {
    id: 'agradecimento',
    name: 'Cartão de agradecimento',
    desc: 'Vai dentro da caixa. Faz a cliente postar e comprar de novo.',
    paper: 'Couché 250 g ou fotográfico 180 g',
    w: 90,
    h: 50,
    cols: 2,
    rows: 5,
    gap: 0,
    draw(c, d) {
      const { b } = d;
      const k = tokens(d);
      background(c, d, 90, 50);
      drawLogo(c, d, 11, 10.8, 9);
      c.fillStyle = k.ink;
      if (b.style === 'minimal') label(c, b.name, 17.6, 11.8, 38, 2.3);
      else {
        fit(c, b.name, 'K3Body', 38, 3.0, 2, 600);
        c.fillText(b.name, 17.6, 12);
      }
      c.fillStyle = k.accent;
      const title = b.thanksTitle || 'Obrigada!';
      titleFit(c, d, title, 52, 7.4);
      c.fillText(title, 6, 26.5);
      c.fillStyle = k.ink;
      const sig = b.signature.trim();
      const msgY = b.titleFont === 'elegante' ? 32.7 : 31.9;
      paragraph(c, b.thanksMessage, 6, msgY, 52, 2.5, sig ? 3 : 4);
      if (sig) {
        c.fillStyle = k.muted;
        fit(c, sig, 'K3SerifIt', 50, 2.9, 1.8, 600, true);
        c.fillText(sig, 6, 45.4);
      }
      if (b.style === 'minimal') {
        c.strokeStyle = k.line;
        c.lineWidth = 0.2;
        c.beginPath();
        c.moveTo(61.5, 9);
        c.lineTo(61.5, 41);
        c.stroke();
      }
      drawQr(c, d, 66.5, 13.5, 17.5);
      c.fillStyle = k.ink;
      const cap = qrCaption(b);
      spacing(c, 0);
      fit(c, cap, 'K3Body', 23, 2.25, 1.4, 600);
      c.textAlign = 'center';
      c.fillText(cap, 75.25, 37);
      c.textAlign = 'left';
    },
  },
  {
    id: 'redonda',
    name: 'Etiqueta redonda',
    desc: 'Fecha a caixa ou o saquinho. Deixa com cara de marca grande.',
    paper: 'Papel adesivo A4 (fosco ou brilho)',
    w: 50,
    h: 50,
    round: true,
    cols: 3,
    rows: 5,
    gap: 4,
    draw(c, d) {
      const { b } = d;
      const k = tokens(d);
      c.fillStyle = k.paper;
      c.fillRect(-6, -6, 62, 62);
      if (b.style === 'classico') {
        c.fillStyle = k.soft;
        c.beginPath();
        c.arc(25, 25, 13.6, 0, Math.PI * 2);
        c.fill();
      }
      c.strokeStyle = k.accent;
      c.lineWidth = b.style === 'minimal' ? 0.3 : 0.7;
      c.beginPath();
      c.arc(25, 25, 22.6, 0, Math.PI * 2);
      c.stroke();
      if (b.style === 'minimal') {
        c.lineWidth = 0.18;
        c.beginPath();
        c.arc(25, 25, 21.8, 0, Math.PI * 2);
        c.stroke();
      }
      c.strokeStyle = k.line;
      c.lineWidth = 0.22;
      c.setLineDash([0.5, 0.7]);
      c.beginPath();
      c.arc(25, 25, 13.9, 0, Math.PI * 2);
      c.stroke();
      c.setLineDash([]);
      drawLogo(c, d, 25, 25, 18);
      c.fillStyle = k.ink;
      const nm = b.name.toUpperCase();
      spacing(c, 0.25);
      fit(c, nm, b.style === 'minimal' ? 'K3Body' : 'K3Bold', 18.1 * Math.PI * 0.78, 3.1, 1.7, b.style === 'minimal' ? 600 : 700);
      arcText(c, nm, 25, 25, 18.1, true);
      const h = handle(b.instagram) || formatWhats(b.whatsapp);
      if (h) {
        c.fillStyle = k.accent;
        spacing(c, 0.15);
        fit(c, h, 'K3Body', 18.6 * Math.PI * 0.62, 2.6, 1.5, 600);
        arcText(c, h, 25, 25, 18.6, false);
      }
      spacing(c, 0);
      c.fillStyle = k.accent;
      diamond(c, 25 - 18.3, 25, 0.75);
      diamond(c, 25 + 18.3, 25, 0.75);
    },
  },
  {
    id: 'cupom',
    name: 'Cartão cupom "Volte sempre"',
    desc: 'Cupom de desconto para a próxima compra. Traz a cliente de volta.',
    paper: 'Couché 250 g ou fotográfico 180 g',
    w: 90,
    h: 50,
    cols: 2,
    rows: 5,
    gap: 0,
    draw(c, d) {
      const { b } = d;
      const k = tokens(d);
      background(c, d, 90, 50);
      if (b.style !== 'minimal') {
        c.fillStyle = k.panel;
        c.fillRect(61.5, -4, 33, 58);
      }
      // picote
      c.strokeStyle = b.style === 'moderno' ? k.line : k.line;
      c.lineWidth = 0.25;
      c.setLineDash([0.9, 0.9]);
      c.beginPath();
      c.moveTo(61.5, 0);
      c.lineTo(61.5, 50);
      c.stroke();
      c.setLineDash([]);
      c.fillStyle = k.accent;
      titleFit(c, d, 'Volte sempre!', 51, 7);
      c.fillText('Volte sempre!', 6, 14);
      c.fillStyle = k.ink;
      label(c, 'Use o cupom', 6, 20.2, 50, 2.1, 'left', 600, 0.35);
      c.strokeStyle = k.accent;
      c.lineWidth = 0.4;
      c.setLineDash([1.2, 0.8]);
      rr(c, 6, 22.6, 50, 11.2, 2);
      c.stroke();
      c.setLineDash([]);
      c.fillStyle = k.accent;
      const code = (b.coupon || 'VOLTEI10').toUpperCase();
      spacing(c, 0.6);
      fit(c, code, 'K3Bold', 44, 6.3, 3, 700);
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(code, 31, 28.6);
      c.textBaseline = 'alphabetic';
      c.textAlign = 'left';
      spacing(c, 0);
      c.fillStyle = k.ink;
      paragraph(c, b.couponText, 6, 39, 52, 2.6, 2, 'left', 1.3, 600);
      c.fillStyle = k.muted;
      fit(c, b.name, 'K3Body', 52, 2.1, 1.4, 400);
      c.fillText(b.name, 6, 46.2);
      drawQr(c, d, 67, 12.5, 17.5);
      c.fillStyle = b.style === 'minimal' ? k.ink : k.panelInk;
      const cap = qrCaption(b);
      fit(c, cap, 'K3Body', 23, 2.25, 1.4, 600);
      c.textAlign = 'center';
      c.fillText(cap, 75.75, 36);
      c.textAlign = 'left';
    },
  },
  {
    id: 'cuidados',
    name: 'Tag de cuidados com a peça',
    desc: 'Amarre na peça com fitinha. Evita a reclamação de peça empenada no sol.',
    paper: 'Couché 250 g (fure no círculo)',
    w: 50,
    h: 90,
    cols: 4,
    rows: 3,
    gap: 0,
    draw(c, d) {
      const { b } = d;
      const k = tokens(d);
      background(c, d, 50, 90);
      c.strokeStyle = k.line;
      c.lineWidth = 0.25;
      c.setLineDash([0.6, 0.6]);
      c.beginPath();
      c.arc(25, 7.2, 2.3, 0, Math.PI * 2);
      c.stroke();
      c.setLineDash([]);
      drawLogo(c, d, 25, 17.6, 9.4);
      c.fillStyle = k.ink;
      if (b.style === 'minimal') label(c, b.name, 25, 26.4, 42, 2.2, 'center');
      else {
        spacing(c, 0);
        fit(c, b.name, 'K3Bold', 42, 2.9, 1.8, 700);
        c.textAlign = 'center';
        c.fillText(b.name, 25, 26.4);
        c.textAlign = 'left';
      }
      ornament(c, 25, 29, 16, k.accent);
      c.fillStyle = k.accent;
      titleFit(c, d, 'Cuidados com a sua peça', 42, 4.1, 2.4);
      c.textAlign = 'center';
      c.fillText('Cuidados com a sua peça', 25, 35.6);
      c.textAlign = 'left';
      const items = [
        'Evite sol forte e carro fechado: o calor pode deformar a peça.',
        'Limpe só com pano seco ou pincel macio.',
        'Não use na lava-louças nem no micro-ondas.',
        'Tem partes pequenas: longe de crianças menores de 3 anos.',
      ];
      let size = 2.4;
      for (let tries = 0; tries < 8; tries++) {
        setFont(c, 'K3Body', size, 400);
        const h = items.reduce((acc, it) => acc + wrap(c, it, 36.5).length * size * 1.34 + 1.4, 0);
        if (41 + h < 81.5) break;
        size -= 0.1;
      }
      let y = 41.2;
      for (const it of items) {
        c.fillStyle = k.accent;
        diamond(c, 6.2, y - size * 0.34, 0.6);
        c.fillStyle = k.ink;
        y = paragraph(c, it, 8.6, y, 36.5, size, 4, 'left', 1.34) + 1.4;
      }
      const h = handle(b.instagram);
      if (h) {
        c.fillStyle = k.muted;
        label(c, h, 25, 86, 42, 2.1, 'center', 600, 0.15);
      }
    },
  },
  {
    id: 'lacre',
    name: 'Lacre "Feito com carinho"',
    desc: 'Fecha o papel de seda ou o saquinho. A cliente abre como presente.',
    paper: 'Papel adesivo A4',
    w: 80,
    h: 25,
    cols: 2,
    rows: 10,
    gap: 0,
    draw(c, d) {
      const { b, t } = d;
      const k = tokens(d);
      const minimal = b.style === 'minimal';
      const bg = minimal ? k.paper : b.style === 'moderno' ? k.band : t.accent;
      const fg = minimal ? k.accent : b.style === 'moderno' ? k.bandInk : t.onAccent;
      c.fillStyle = bg;
      c.fillRect(-4, -4, 88, 33);
      c.strokeStyle = fg;
      c.globalAlpha = minimal ? 0.8 : 0.55;
      c.lineWidth = minimal ? 0.25 : 0.3;
      if (!minimal) c.setLineDash([0.8, 0.6]);
      rr(c, 2, 2, 76, 21, 2.5);
      c.stroke();
      c.setLineDash([]);
      c.globalAlpha = 1;
      c.fillStyle = fg;
      heart(c, 8.6, 10.2, 3.6);
      heart(c, 71.4, 10.2, 3.6);
      titleFit(c, d, 'Feito com carinho', 50, 6, 3);
      c.textAlign = 'center';
      c.fillText('Feito com carinho', 40, 13.4);
      c.fillStyle = minimal ? k.ink : fg;
      label(c, b.name, 40, 19.4, 48, 2.1, 'center', 600, 0.3);
    },
  },
  {
    id: 'fragil',
    name: 'Etiqueta Frágil',
    desc: 'Por fora da caixa de envio. Correios e motoboy cuidam mais.',
    paper: 'Papel adesivo A4',
    w: 90,
    h: 50,
    cols: 2,
    rows: 5,
    gap: 0,
    draw(c, d) {
      const { b } = d;
      const k = tokens(d);
      c.fillStyle = k.paper;
      c.fillRect(-4, -4, 98, 58);
      if (b.style === 'minimal') {
        c.strokeStyle = k.line;
        c.lineWidth = 0.2;
        c.strokeRect(2.4, 2.4, 85.2, 45.2);
      }
      c.fillStyle = k.band;
      c.fillRect(-4, -4, 25, 58);
      c.fillStyle = k.bandInk;
      upArrow(c, 7, 9, 7, 16);
      upArrow(c, 14.5, 9, 7, 16);
      label(c, 'Este lado', 10.5, 32, 18, 2.3, 'center', 700, 0.15);
      label(c, 'para cima', 10.5, 35.5, 18, 2.3, 'center', 700, 0.15);
      c.fillStyle = k.accent;
      spacing(c, 0.8);
      fit(c, 'FRÁGIL', 'K3Bold', 58, 15, 8, 700);
      c.fillText('FRÁGIL', 26.5, 21.5);
      spacing(c, 0);
      c.fillStyle = k.ink;
      setFont(c, 'K3Body', 3.1, 600);
      c.fillText('Peça feita em impressão 3D.', 26.5, 28.6);
      setFont(c, 'K3Body', 2.9, 400);
      c.fillText('Manuseie com cuidado.', 26.5, 32.9);
      c.strokeStyle = k.line;
      c.lineWidth = 0.2;
      c.beginPath();
      c.moveTo(26.5, 37.5);
      c.lineTo(84.5, 37.5);
      c.stroke();
      drawLogo(c, d, 29.3, 43.4, 5.6);
      c.fillStyle = k.muted;
      const line = [b.name, handle(b.instagram)].filter(Boolean).join('  •  ');
      fit(c, line, 'K3Body', 51, 2.35, 1.5, 600);
      c.fillText(line, 33.6, 44.3);
    },
  },
  {
    id: 'envio',
    name: 'Etiqueta de envio',
    desc: 'Na caixa dos Correios ou do motoboy, já com remetente e sua marca.',
    paper: 'Papel adesivo A4',
    w: 100,
    h: 70,
    cols: 2,
    rows: 4,
    gap: 0,
    draw(c, d) {
      const { b, t } = d;
      const k = tokens(d);
      c.fillStyle = k.writePaper;
      c.fillRect(-4, -4, 108, 78);
      c.fillStyle = k.band;
      c.fillRect(-4, -4, 108, 14);
      c.fillStyle = k.bandInk;
      label(c, 'Destinatário', 6, 6.7, 50, 3.4, 'left', 700, 0.4);
      label(c, 'Frágil • Peça em impressão 3D', 94, 6.4, 46, 2, 'right', 600, 0.2);
      const field = (lab: string, x: number, y: number, w: number) => {
        c.fillStyle = k.writeInk;
        let lw = 0;
        if (lab) {
          spacing(c, 0.15);
          setFont(c, 'K3Body', 2.1, 600);
          c.fillText(lab.toUpperCase(), x, y - 1);
          lw = c.measureText(lab.toUpperCase()).width + 1.5;
          spacing(c, 0);
        }
        c.strokeStyle = '#b9b9b9';
        c.lineWidth = 0.22;
        c.beginPath();
        c.moveTo(x + lw, y - 1);
        c.lineTo(x + w, y - 1);
        c.stroke();
      };
      field('Nome', 6, 19, 88);
      field('Endereço', 6, 27, 88);
      field('', 6, 35, 88);
      field('CEP', 6, 43, 30);
      field('Cidade/UF', 40, 43, 54);
      c.fillStyle = t.dark ? '#f1eee4' : b.style === 'moderno' ? mix(t.accent, '#ffffff', 0.86) : t.soft;
      rr(c, 4, 48.5, 92, 18, 2.5);
      c.fill();
      drawLogo(c, d, 12.5, 57.5, 10);
      c.fillStyle = t.dark ? '#8a6d14' : t.accent;
      label(c, 'Remetente', 20, 53.6, 40, 2.1, 'left', 700, 0.35);
      c.fillStyle = k.writeInk;
      spacing(c, 0);
      fit(c, b.name, 'K3Body', 72, 3.3, 2, 600);
      c.fillText(b.name, 20, 58.4);
      const contacts = [handle(b.instagram), b.whatsapp.trim() ? 'WhatsApp ' + formatWhats(b.whatsapp) : ''].filter(Boolean).join('   •   ');
      fit(c, contacts, 'K3Body', 72, 2.5, 1.5, 400);
      c.fillText(contacts, 20, 63);
    },
  },
];

function drawPiece(p: Piece, d: DrawCtx, k: number, bleed: number): HTMLCanvasElement {
  const cv = document.createElement('canvas');
  cv.width = Math.round((p.w + 2 * bleed) * k);
  cv.height = Math.round((p.h + 2 * bleed) * k);
  const c = cv.getContext('2d')!;
  c.fillStyle = '#ffffff';
  c.fillRect(0, 0, cv.width, cv.height);
  c.scale(k, k);
  c.translate(bleed, bleed);
  if (p.round) {
    c.beginPath();
    c.arc(p.w / 2, p.h / 2, p.w / 2 + bleed, 0, Math.PI * 2);
    c.clip();
  } else if (!bleed) {
    c.beginPath();
    c.rect(0, 0, p.w, p.h);
    c.clip();
  }
  p.draw(c, d);
  spacing(c, 0);
  return cv;
}

/**
 * Desenha uma peça com k pixels por mm. Com `bleed` (sangria, em mm) o fundo
 * continua além da linha de corte, como as gráficas pedem.
 */
export function renderPiece(p: Piece, d: DrawCtx, k: number, bleed = 0): HTMLCanvasElement {
  return drawPiece(p, d, k, bleed);
}
