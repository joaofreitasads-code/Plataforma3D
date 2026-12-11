/**
 * Kit Embalagens Profissionais: desenho de cada peça em canvas, em milímetros.
 * Tudo roda no navegador do cliente (sem servidor, sem banco).
 */

export type TitleFont = 'moderna' | 'divertida' | 'elegante';
export type QrTarget = 'instagram' | 'whatsapp' | 'link';

export interface BrandData {
  name: string;
  instagram: string;
  whatsapp: string;
  link: string;
  linkLabel: string;
  qrTarget: QrTarget;
  thanksTitle: string;
  thanksMessage: string;
  coupon: string;
  couponText: string;
  themeId: string;
  customAccent: string;
  titleFont: TitleFont;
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
  coupon: 'VOLTEI10',
  couponText: '10% OFF na sua próxima compra',
  themeId: 'rosa',
  customAccent: '#ff5500',
  titleFont: 'elegante',
};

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
  { id: 'rosa', label: 'Rosa delicado', bg: '#fff6f8', text: '#4a2633', accent: '#e0557f', soft: '#fbdde6', muted: '#9b7682', onAccent: '#ffffff' },
  { id: 'preto', label: 'Preto & dourado', bg: '#141414', text: '#f4efe2', accent: '#d4af37', soft: '#2b2719', muted: '#a8a08a', onAccent: '#1a1a1a', dark: true },
  { id: 'azul', label: 'Azul moderno', bg: '#f4f8ff', text: '#13223f', accent: '#2563eb', soft: '#dce7ff', muted: '#6b7a99', onAccent: '#ffffff' },
  { id: 'verde', label: 'Verde natural', bg: '#f6f8f1', text: '#253214', accent: '#5a7d1a', soft: '#e2ead0', muted: '#7d8a6a', onAccent: '#ffffff' },
  { id: 'lilas', label: 'Lilás', bg: '#f9f6ff', text: '#2f2050', accent: '#8b5cf6', soft: '#ebe3ff', muted: '#857aa3', onAccent: '#ffffff' },
  { id: 'laranja', label: 'Laranja vibrante', bg: '#fff8f2', text: '#3b1f0b', accent: '#f26a0d', soft: '#ffe3cc', muted: '#9a7a62', onAccent: '#ffffff' },
];

function hexToRgb(h: string) {
  const n = parseInt(h.replace('#', '').padEnd(6, '0').slice(0, 6), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function mix(a: string, b: string, t: number) {
  const A = hexToRgb(a);
  const B = hexToRgb(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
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

// ------------------------------------------------------------------ fontes
const TITLE_FAMILY: Record<TitleFont, string> = { moderna: 'K3Bold', divertida: 'K3Fun', elegante: 'K3Script' };
/** Ajuste visual: a cursiva é "menor" no mesmo tamanho */
const TITLE_SCALE: Record<TitleFont, number> = { moderna: 1, divertida: 1.05, elegante: 1.45 };

let fontsPromise: Promise<void> | null = null;
export function loadKitFonts(): Promise<void> {
  if (!fontsPromise) {
    const faces = [
      new FontFace('K3Body', 'url(/fonts/Poppins-Regular.woff2)', { weight: '400' }),
      new FontFace('K3Body', 'url(/fonts/Poppins-SemiBold.woff2)', { weight: '600' }),
      new FontFace('K3Bold', 'url(/fonts/Poppins-Bold.ttf)', { weight: '700' }),
      new FontFace('K3Fun', 'url(/fonts/LilitaOne-Regular.ttf)'),
      new FontFace('K3Script', 'url(/fonts/GreatVibes-Regular.ttf)'),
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

const handle = (ig: string) => (ig.trim() ? '@' + ig.trim().replace(/^@+/, '').replace(/^https?:\/\/(www\.)?instagram\.com\//, '').replace(/\/$/, '') : '');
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

function setFont(c: C, family: string, size: number, weight: number | string = 400) {
  c.font = `${weight} ${size}px ${family}`;
}

/** Diminui a fonte até o texto caber na largura. */
function fit(c: C, text: string, family: string, maxW: number, start: number, min: number, weight: number | string = 400) {
  let s = start;
  setFont(c, family, s, weight);
  while (s > min && c.measureText(text).width > maxW) {
    s -= 0.1;
    setFont(c, family, s, weight);
  }
  return s;
}

function titleFit(c: C, d: DrawCtx, text: string, maxW: number, base: number, min = 3) {
  const f = d.b.titleFont;
  return fit(c, text, TITLE_FAMILY[f], maxW, base * TITLE_SCALE[f], min, f === 'moderna' ? 700 : 400);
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
function paragraph(c: C, text: string, x: number, y: number, maxW: number, size: number, maxLines: number, align: CanvasTextAlign = 'left', lh = 1.35, weight = 400) {
  let s = size;
  let lines: string[];
  for (;;) {
    setFont(c, 'K3Body', s, weight);
    lines = wrap(c, text, maxW);
    if (lines.length <= maxLines || s <= size * 0.7) break;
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
  if (d.logo && d.logo.width) {
    const s = Math.min(size / d.logo.width, size / d.logo.height);
    const w = d.logo.width * s;
    const h = d.logo.height * s;
    c.drawImage(d.logo, cx - w / 2, cy - h / 2, w, h);
    return;
  }
  c.fillStyle = d.t.accent;
  c.beginPath();
  c.arc(cx, cy, size / 2, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = d.t.onAccent;
  const ini = initials(d.b.name);
  fit(c, ini, 'K3Bold', size * 0.62, size * 0.42, 1, 700);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(ini, cx, cy + size * 0.03);
  c.textAlign = 'left';
  c.textBaseline = 'alphabetic';
}

function drawQr(c: C, d: DrawCtx, x: number, y: number, s: number) {
  c.fillStyle = '#ffffff';
  rr(c, x - 1, y - 1, s + 2, s + 2, 1.5);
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
    paper: 'Papel couché 250 g ou fotográfico 180 g',
    w: 90,
    h: 50,
    cols: 2,
    rows: 5,
    gap: 0,
    draw(c, d) {
      const { t, b } = d;
      c.fillStyle = t.bg;
      c.fillRect(0, 0, 90, 50);
      c.fillStyle = t.soft;
      c.beginPath();
      c.arc(92, -4, 26, 0, Math.PI * 2);
      c.fill();
      c.beginPath();
      c.arc(-6, 54, 12, 0, Math.PI * 2);
      c.fill();
      drawLogo(c, d, 10.5, 10, 8.5);
      c.fillStyle = t.text;
      fit(c, b.name, 'K3Body', 40, 3.1, 2, 600);
      c.fillText(b.name, 16.5, 11.1);
      c.fillStyle = t.accent;
      titleFit(c, d, b.thanksTitle || 'Obrigada!', 54, 7.2);
      c.fillText(b.thanksTitle || 'Obrigada!', 6, 26);
      c.fillStyle = t.text;
      paragraph(c, b.thanksMessage, 6, 31.5, 53, 2.55, 4);
      drawQr(c, d, 66, 14, 18);
      c.fillStyle = t.text;
      const cap = qrCaption(b);
      fit(c, cap, 'K3Body', 24, 2.3, 1.4, 600);
      c.textAlign = 'center';
      c.fillText(cap, 75, 37.2);
      c.textAlign = 'left';
    },
  },
  {
    id: 'redonda',
    name: 'Etiqueta redonda (lacre da caixa)',
    desc: 'Cola na tampa da caixa ou no saquinho. Deixa com cara de marca.',
    paper: 'Papel adesivo A4 (fosco ou brilho)',
    w: 50,
    h: 50,
    round: true,
    cols: 3,
    rows: 5,
    gap: 4,
    draw(c, d) {
      const { t, b } = d;
      c.fillStyle = t.bg;
      c.beginPath();
      c.arc(25, 25, 25, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = t.accent;
      c.lineWidth = 0.7;
      c.beginPath();
      c.arc(25, 25, 22.8, 0, Math.PI * 2);
      c.stroke();
      c.strokeStyle = t.soft;
      c.lineWidth = 0.35;
      c.beginPath();
      c.arc(25, 25, 13.2, 0, Math.PI * 2);
      c.stroke();
      drawLogo(c, d, 25, 25, 18);
      c.fillStyle = t.text;
      const nm = b.name.toUpperCase();
      fit(c, nm, 'K3Bold', 18.2 * Math.PI * 0.82, 3.3, 1.8, 700);
      arcText(c, nm, 25, 25, 18.2, true);
      const h = handle(b.instagram) || formatWhats(b.whatsapp);
      if (h) {
        c.fillStyle = t.accent;
        fit(c, h, 'K3Body', 18.6 * Math.PI * 0.7, 2.7, 1.6, 600);
        arcText(c, h, 25, 25, 18.6, false);
      }
      c.fillStyle = t.accent;
      for (const a of [0, Math.PI]) {
        c.beginPath();
        c.arc(25 + 18.3 * Math.cos(a), 25 + 18.3 * Math.sin(a), 0.7, 0, Math.PI * 2);
        c.fill();
      }
    },
  },
  {
    id: 'fragil',
    name: 'Etiqueta Frágil',
    desc: 'Na parte de fora da caixa de envio. Os Correios e o motoboy cuidam mais.',
    paper: 'Papel adesivo A4',
    w: 90,
    h: 50,
    cols: 2,
    rows: 5,
    gap: 0,
    draw(c, d) {
      const { t, b } = d;
      c.fillStyle = t.bg;
      c.fillRect(0, 0, 90, 50);
      c.fillStyle = t.accent;
      c.fillRect(0, 0, 21, 50);
      c.fillStyle = t.onAccent;
      upArrow(c, 7, 9, 7, 16);
      upArrow(c, 14.5, 9, 7, 16);
      setFont(c, 'K3Bold', 2.6, 700);
      c.textAlign = 'center';
      c.fillText('ESTE LADO', 10.5, 32);
      c.fillText('PARA CIMA', 10.5, 35.6);
      c.textAlign = 'left';
      c.fillStyle = t.accent;
      fit(c, 'FRÁGIL', 'K3Bold', 60, 15, 8, 700);
      c.fillText('FRÁGIL', 26, 21);
      c.fillStyle = t.text;
      setFont(c, 'K3Body', 3.1, 600);
      c.fillText('Peça feita em impressão 3D.', 26, 28.5);
      setFont(c, 'K3Body', 2.9, 400);
      c.fillText('Manuseie com cuidado.', 26, 32.8);
      c.strokeStyle = t.soft;
      c.lineWidth = 0.3;
      c.beginPath();
      c.moveTo(26, 37.5);
      c.lineTo(85, 37.5);
      c.stroke();
      drawLogo(c, d, 29, 43.5, 5.6);
      c.fillStyle = t.muted;
      const line = [b.name, handle(b.instagram)].filter(Boolean).join('  •  ');
      fit(c, line, 'K3Body', 52, 2.4, 1.5, 600);
      c.fillText(line, 33.2, 44.4);
    },
  },
  {
    id: 'cuidados',
    name: 'Tag de cuidados com a peça',
    desc: 'Amarre na peça com fitinha. Evita reclamação de peça empenada no sol.',
    paper: 'Papel couché 250 g (fure no círculo)',
    w: 50,
    h: 90,
    cols: 4,
    rows: 3,
    gap: 0,
    draw(c, d) {
      const { t, b } = d;
      c.fillStyle = t.bg;
      c.fillRect(0, 0, 50, 90);
      c.fillStyle = t.soft;
      c.fillRect(0, 0, 50, 3);
      c.strokeStyle = t.muted;
      c.lineWidth = 0.25;
      c.setLineDash([0.6, 0.6]);
      c.beginPath();
      c.arc(25, 7.5, 2.3, 0, Math.PI * 2);
      c.stroke();
      c.setLineDash([]);
      drawLogo(c, d, 25, 17, 9);
      c.fillStyle = t.text;
      fit(c, b.name, 'K3Bold', 42, 3, 1.8, 700);
      c.textAlign = 'center';
      c.fillText(b.name, 25, 25.5);
      c.fillStyle = t.accent;
      c.fillRect(19, 27.3, 12, 0.5);
      titleFit(c, d, 'Cuidados com a sua peça', 42, 4.2, 2.4);
      c.fillText('Cuidados com a sua peça', 25, 34);
      c.textAlign = 'left';
      const items = [
        'Evite sol forte e carro fechado: o calor pode deformar a peça.',
        'Limpe só com pano seco ou pincel macio.',
        'Não use na lava-louças nem no micro-ondas.',
        'Tem partes pequenas: longe de crianças menores de 3 anos.',
      ];
      let size = 2.45;
      for (let tries = 0; tries < 8; tries++) {
        setFont(c, 'K3Body', size, 400);
        const h = items.reduce((acc, it) => acc + wrap(c, it, 37).length * size * 1.32 + 1.3, 0);
        if (40 + h < 82) break;
        size -= 0.1;
      }
      let y = 40;
      for (const it of items) {
        c.fillStyle = t.accent;
        c.beginPath();
        c.arc(6, y - size * 0.32, 0.65, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = t.text;
        y = paragraph(c, it, 8.5, y, 37, size, 4, 'left', 1.32) + 1.3;
      }
      const h = handle(b.instagram);
      if (h) {
        c.fillStyle = t.muted;
        fit(c, h, 'K3Body', 42, 2.4, 1.5, 600);
        c.textAlign = 'center';
        c.fillText(h, 25, 86.5);
        c.textAlign = 'left';
      }
    },
  },
  {
    id: 'cupom',
    name: 'Cartão cupom "Volte sempre"',
    desc: 'Cupom de desconto para a próxima compra. Traz a cliente de volta.',
    paper: 'Papel couché 250 g ou fotográfico 180 g',
    w: 90,
    h: 50,
    cols: 2,
    rows: 5,
    gap: 0,
    draw(c, d) {
      const { t, b } = d;
      c.fillStyle = t.bg;
      c.fillRect(0, 0, 90, 50);
      c.fillStyle = t.soft;
      c.fillRect(61, 0, 29, 50);
      c.fillStyle = t.accent;
      titleFit(c, d, 'Volte sempre!', 51, 7);
      c.fillText('Volte sempre!', 6, 14);
      c.fillStyle = t.text;
      setFont(c, 'K3Body', 2.7, 400);
      c.fillText('Use o cupom', 6, 20.5);
      c.strokeStyle = t.accent;
      c.lineWidth = 0.45;
      c.setLineDash([1.2, 0.8]);
      rr(c, 6, 22.8, 50, 11, 2);
      c.stroke();
      c.setLineDash([]);
      c.fillStyle = t.accent;
      const code = (b.coupon || 'VOLTEI10').toUpperCase();
      fit(c, code, 'K3Bold', 45, 6.4, 3, 700);
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(code, 31, 28.6);
      c.textBaseline = 'alphabetic';
      c.textAlign = 'left';
      c.fillStyle = t.text;
      paragraph(c, b.couponText, 6, 39, 52, 2.7, 2, 'left', 1.3, 600);
      c.fillStyle = t.muted;
      fit(c, b.name, 'K3Body', 52, 2.2, 1.4, 400);
      c.fillText(b.name, 6, 46.5);
      drawQr(c, d, 66.5, 12, 18);
      c.fillStyle = t.text;
      const cap = qrCaption(b);
      fit(c, cap, 'K3Body', 25, 2.3, 1.4, 600);
      c.textAlign = 'center';
      c.fillText(cap, 75.5, 35.2);
      c.textAlign = 'left';
    },
  },
  {
    id: 'lacre',
    name: 'Lacre "Feito com carinho"',
    desc: 'Fecha o papel de seda ou o saquinho. Cliente abre como presente.',
    paper: 'Papel adesivo A4',
    w: 80,
    h: 25,
    cols: 2,
    rows: 10,
    gap: 0,
    draw(c, d) {
      const { t, b } = d;
      c.fillStyle = t.accent;
      c.fillRect(0, 0, 80, 25);
      c.strokeStyle = t.onAccent;
      c.globalAlpha = 0.5;
      c.lineWidth = 0.3;
      c.setLineDash([0.8, 0.6]);
      rr(c, 2, 2, 76, 21, 2.5);
      c.stroke();
      c.setLineDash([]);
      c.globalAlpha = 1;
      c.fillStyle = t.onAccent;
      heart(c, 8.5, 9.3, 4.2);
      heart(c, 71.5, 9.3, 4.2);
      titleFit(c, d, 'Feito com carinho', 52, 6.2, 3);
      c.textAlign = 'center';
      c.fillText('Feito com carinho', 40, 13.2);
      fit(c, b.name, 'K3Body', 50, 2.7, 1.6, 600);
      c.fillText(b.name, 40, 19.4);
      c.textAlign = 'left';
    },
  },
  {
    id: 'envio',
    name: 'Etiqueta de envio',
    desc: 'Para a caixa dos Correios ou do motoboy. Já sai com remetente e sua marca.',
    paper: 'Papel adesivo A4',
    w: 100,
    h: 70,
    cols: 2,
    rows: 4,
    gap: 0,
    draw(c, d) {
      const { t, b } = d;
      c.fillStyle = t.dark ? '#ffffff' : t.bg;
      c.fillRect(0, 0, 100, 70);
      c.fillStyle = t.accent;
      c.fillRect(0, 0, 100, 10);
      c.fillStyle = t.onAccent;
      setFont(c, 'K3Bold', 4, 700);
      c.fillText('DESTINATÁRIO', 6, 6.6);
      setFont(c, 'K3Body', 2.3, 600);
      c.textAlign = 'right';
      c.fillText('FRÁGIL • PEÇA EM IMPRESSÃO 3D', 94, 6.2);
      c.textAlign = 'left';
      const ink = t.dark ? '#222222' : t.text;
      const line = t.dark ? '#bbbbbb' : t.muted;
      const field = (label: string, x: number, y: number, w: number) => {
        c.fillStyle = ink;
        setFont(c, 'K3Body', 2.3, 600);
        c.fillText(label, x, y - 1);
        c.strokeStyle = line;
        c.lineWidth = 0.25;
        c.beginPath();
        c.moveTo(x + c.measureText(label).width + 1.5, y - 1);
        c.lineTo(x + w, y - 1);
        c.stroke();
      };
      field('Nome:', 6, 19, 88);
      field('Endereço:', 6, 27, 88);
      field('', 6, 35, 88);
      field('CEP:', 6, 43, 30);
      field('Cidade/UF:', 40, 43, 54);
      c.fillStyle = t.dark ? '#f1eee4' : t.soft;
      rr(c, 4, 48.5, 92, 18, 2.5);
      c.fill();
      drawLogo(c, d, 12.5, 57.5, 10);
      c.fillStyle = t.dark ? '#8a6d14' : t.accent;
      setFont(c, 'K3Bold', 2.3, 700);
      c.fillText('REMETENTE', 20, 53.6);
      c.fillStyle = ink;
      fit(c, b.name, 'K3Body', 72, 3.3, 2, 600);
      c.fillText(b.name, 20, 58.4);
      const contacts = [handle(b.instagram), b.whatsapp.trim() ? 'WhatsApp ' + formatWhats(b.whatsapp) : ''].filter(Boolean).join('   •   ');
      fit(c, contacts, 'K3Body', 72, 2.5, 1.5, 400);
      c.fillText(contacts, 20, 63);
    },
  },
];

/** Desenha uma peça num canvas novo, com k pixels por mm. */
export function renderPiece(p: Piece, d: DrawCtx, k: number): HTMLCanvasElement {
  const cv = document.createElement('canvas');
  cv.width = Math.round(p.w * k);
  cv.height = Math.round(p.h * k);
  const c = cv.getContext('2d')!;
  c.fillStyle = '#ffffff';
  c.fillRect(0, 0, cv.width, cv.height);
  c.scale(k, k);
  if (p.round) {
    c.beginPath();
    c.arc(p.w / 2, p.h / 2, p.w / 2, 0, Math.PI * 2);
    c.clip();
  }
  p.draw(c, d);
  return cv;
}
