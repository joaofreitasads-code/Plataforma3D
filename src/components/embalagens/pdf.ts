import { jsPDF } from 'jspdf';
import { renderPiece, type DrawCtx, type Piece } from './designs';

const A4 = { w: 210, h: 297 };
const K = 12; // ~300 dpi
const BLEED = 2;
const MARK = 6;

function addSheet(doc: jsPDF, p: Piece, d: DrawCtx) {
  const img = renderPiece(p, d, K).toDataURL('image/jpeg', 0.94);
  const gridW = p.cols * p.w + (p.cols - 1) * p.gap;
  const gridH = p.rows * p.h + (p.rows - 1) * p.gap;
  const x0 = (A4.w - gridW) / 2;
  const y0 = (A4.h - gridH) / 2 - 2;
  for (let r = 0; r < p.rows; r++) {
    for (let col = 0; col < p.cols; col++) {
      doc.addImage(img, 'JPEG', x0 + col * (p.w + p.gap), y0 + r * (p.h + p.gap), p.w, p.h, `img-${p.id}`, 'FAST');
    }
  }
  // linhas de corte bem clarinhas
  doc.setDrawColor(190, 190, 190);
  doc.setLineWidth(0.1);
  for (let r = 0; r < p.rows; r++) {
    for (let col = 0; col < p.cols; col++) {
      const x = x0 + col * (p.w + p.gap);
      const y = y0 + r * (p.h + p.gap);
      if (p.round) doc.circle(x + p.w / 2, y + p.h / 2, p.w / 2, 'S');
      else doc.rect(x, y, p.w, p.h, 'S');
    }
  }
  doc.setFontSize(7);
  doc.setTextColor(150, 150, 150);
  doc.text(`${p.name} - ${p.cols * p.rows} por folha - ${p.paper}. Imprima em "Tamanho real / 100%".`, A4.w / 2, A4.h - 4, { align: 'center' });
}

/** Folhas A4 com várias peças, para imprimir em casa. */
export function buildPdf(pieces: Piece[], d: DrawCtx): Blob {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
  pieces.forEach((p, i) => {
    if (i > 0) doc.addPage('a4', 'portrait');
    addSheet(doc, p, d);
  });
  return doc.output('blob');
}

/**
 * Arquivo para gráfica: 1 peça por página, no tamanho final + 2 mm de sangria
 * e marcas de corte (padrão das gráficas rápidas e online).
 */
export function buildPrintShopPdf(pieces: Piece[], d: DrawCtx): Blob {
  let doc: jsPDF | null = null;
  for (const p of pieces) {
    const W = p.w + 2 * (BLEED + MARK);
    const H = p.h + 2 * (BLEED + MARK);
    const orient = W > H ? 'landscape' : 'portrait';
    if (!doc) doc = new jsPDF({ orientation: orient, unit: 'mm', format: [W, H], compress: true });
    else doc.addPage([W, H], orient);
    const img = renderPiece(p, d, K, BLEED).toDataURL('image/jpeg', 0.95);
    doc.addImage(img, 'JPEG', MARK, MARK, p.w + 2 * BLEED, p.h + 2 * BLEED, undefined, 'FAST');
    // marcas de corte (fora da sangria)
    doc.setDrawColor(0, 0, 0);
    doc.setLineWidth(0.15);
    const L = MARK + BLEED;
    const R = L + p.w;
    const T = MARK + BLEED;
    const B = T + p.h;
    const gap = 1;
    for (const x of [L, R]) {
      doc.line(x, 0.5, x, MARK - gap);
      doc.line(x, H - 0.5, x, H - MARK + gap);
    }
    for (const y of [T, B]) {
      doc.line(0.5, y, MARK - gap, y);
      doc.line(W - 0.5, y, W - MARK + gap, y);
    }
  }
  return doc!.output('blob');
}

export function saveBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}

export function canvasPng(cv: HTMLCanvasElement): Promise<Blob> {
  return new Promise((res, rej) => cv.toBlob((b) => (b ? res(b) : rej(new Error('png'))), 'image/png'));
}

export function piecePng(p: Piece, d: DrawCtx): Promise<Blob> {
  return canvasPng(renderPiece(p, d, K));
}
