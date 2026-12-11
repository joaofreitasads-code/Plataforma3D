import { jsPDF } from 'jspdf';
import { materialOf, pricePerGram, type Spool } from './data';

/** Folha A4 com 21 etiquetas de 63,5 x 38,1 mm (padrão de etiqueta adesiva A4). */
export const LABEL = { w: 63.5, h: 38.1, cols: 3, rows: 7, left: 7.25, top: 15.15, gapX: 2.5 };

const rgb = (hex: string): [number, number, number] => {
  const n = parseInt(hex.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const light = (hex: string) => {
  const [r, g, b] = rgb(hex);
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255 > 0.82;
};
const br = (d: string) => (d ? d.slice(0, 10).split('-').reverse().join('/') : '');

function fitText(doc: jsPDF, text: string, maxW: number, size: number, min = 6) {
  let s = size;
  doc.setFontSize(s);
  while (s > min && doc.getTextWidth(text) > maxW) {
    s -= 0.5;
    doc.setFontSize(s);
  }
  if (doc.getTextWidth(text) > maxW) {
    let t = text;
    while (t.length > 1 && doc.getTextWidth(t + '…') > maxW) t = t.slice(0, -1);
    return t + '…';
  }
  return text;
}

function drawLabel(doc: jsPDF, s: Spool, x: number, y: number, workshop: string, cutLines: boolean) {
  const { w, h } = LABEL;
  const m = materialOf(s.material);
  if (cutLines) {
    doc.setDrawColor(210);
    doc.setLineWidth(0.15);
    doc.roundedRect(x, y, w, h, 2, 2, 'S');
  }
  // faixa de cor
  doc.setFillColor(...rgb(s.colorHex));
  doc.roundedRect(x + 3, y + 3, 15, h - 6, 2, 2, 'F');
  if (light(s.colorHex)) {
    doc.setDrawColor(190);
    doc.setLineWidth(0.2);
    doc.roundedRect(x + 3, y + 3, 15, h - 6, 2, 2, 'S');
  }
  // tag do material dentro da faixa
  doc.setFillColor(255, 255, 255);
  doc.roundedRect(x + 4.2, y + h - 10.5, 12.6, 6, 1.2, 1.2, 'F');
  doc.setTextColor(30, 30, 35);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(s.material.length > 4 ? 6 : 7.5);
  doc.text(s.material.slice(0, 6), x + 10.5, y + h - 6.4, { align: 'center' });

  const tx = x + 21;
  const tw = w - 24;
  doc.setTextColor(20, 20, 25);
  doc.setFont('helvetica', 'bold');
  const title = fitText(doc, s.colorName || 'Sem cor', tw, 11);
  doc.text(title, tx, y + 8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(90, 90, 100);
  const sub = [s.brand, s.finish !== 'normal' ? { silk: 'Silk', matte: 'Fosco', transparente: 'Transparente', glitter: 'Glitter' }[s.finish] : '', `${s.diameter} mm`].filter(Boolean).join(' • ');
  doc.text(fitText(doc, sub, tw, 7), tx, y + 12.2);

  doc.setDrawColor(225);
  doc.setLineWidth(0.2);
  doc.line(tx, y + 14.4, x + w - 3, y + 14.4);

  doc.setTextColor(40, 40, 48);
  doc.setFontSize(6.6);
  doc.setFont('helvetica', 'bold');
  doc.text('Bico', tx, y + 18.4);
  doc.text('Mesa', tx, y + 22.2);
  doc.text('Secar', tx, y + 26);
  doc.setFont('helvetica', 'normal');
  doc.text(fitText(doc, m.nozzle, tw - 9, 6.6), tx + 8, y + 18.4);
  doc.text(fitText(doc, m.bed, tw - 9, 6.6), tx + 8, y + 22.2);
  doc.text(fitText(doc, m.dry, tw - 9, 6.6), tx + 8, y + 26);

  doc.setFontSize(6.2);
  doc.setTextColor(90, 90, 100);
  const opened = s.openedDate ? `Aberto ${br(s.openedDate)}` : 'Aberto __/__/__';
  const ppk = s.price > 0 ? `R$ ${(pricePerGram(s) * 1000).toFixed(2).replace('.', ',')}/kg` : '';
  doc.text(fitText(doc, [opened, ppk].filter(Boolean).join('   '), tw, 6.2), tx, y + 30.4);
  doc.setFontSize(5.4);
  doc.setTextColor(150, 150, 160);
  const foot = [workshop, s.location].filter(Boolean).join(' • ') || 'Prime Filament';
  doc.text(fitText(doc, foot, tw, 5.4, 4.5), tx, y + 34.2);
}

/**
 * Gera o PDF de etiquetas.
 * `skip` pula as primeiras posições (para aproveitar folha adesiva já usada).
 */
export function buildLabelsPdf(spools: Spool[], opts: { workshop: string; copies: number; skip: number; cutLines: boolean }) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const per = LABEL.cols * LABEL.rows;
  const list: Spool[] = [];
  spools.forEach((s) => {
    for (let i = 0; i < Math.max(1, opts.copies); i++) list.push(s);
  });
  let pos = Math.max(0, Math.min(per - 1, opts.skip));
  let first = true;
  list.forEach((s) => {
    if (pos >= per) {
      doc.addPage();
      pos = 0;
    }
    first = false;
    const c = pos % LABEL.cols;
    const r = Math.floor(pos / LABEL.cols);
    drawLabel(doc, s, LABEL.left + c * (LABEL.w + LABEL.gapX), LABEL.top + r * LABEL.h, opts.workshop, opts.cutLines);
    pos++;
  });
  if (first) doc.text('Nenhum carretel selecionado', 20, 20);
  doc.setProperties({ title: 'Etiquetas de filamento - Prime Filament' });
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
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
