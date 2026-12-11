import { jsPDF } from 'jspdf';
import { renderPiece, type DrawCtx, type Piece } from './designs';

const A4 = { w: 210, h: 297 };
const K = 12; // ~300 dpi

function addSheet(doc: jsPDF, p: Piece, d: DrawCtx) {
  const img = renderPiece(p, d, K).toDataURL('image/jpeg', 0.93);
  const gridW = p.cols * p.w + (p.cols - 1) * p.gap;
  const gridH = p.rows * p.h + (p.rows - 1) * p.gap;
  const x0 = (A4.w - gridW) / 2;
  const y0 = (A4.h - gridH) / 2 - 2;
  for (let r = 0; r < p.rows; r++) {
    for (let col = 0; col < p.cols; col++) {
      const x = x0 + col * (p.w + p.gap);
      const y = y0 + r * (p.h + p.gap);
      doc.addImage(img, 'JPEG', x, y, p.w, p.h, `img-${p.id}`, 'FAST');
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
  doc.text(
    `${p.name} - ${p.cols * p.rows} por folha - ${p.paper}. Imprima em "Tamanho real / 100%".`,
    A4.w / 2,
    A4.h - 4,
    { align: 'center' }
  );
}

export function buildPdf(pieces: Piece[], d: DrawCtx): Blob {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
  pieces.forEach((p, i) => {
    if (i > 0) doc.addPage('a4', 'portrait');
    addSheet(doc, p, d);
  });
  return doc.output('blob');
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

export function piecePng(p: Piece, d: DrawCtx): Promise<Blob> {
  return new Promise((res, rej) => renderPiece(p, d, K).toBlob((b) => (b ? res(b) : rej(new Error('png'))), 'image/png'));
}
