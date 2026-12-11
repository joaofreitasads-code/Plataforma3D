import * as THREE from 'three';
import { STLExporter } from 'three/examples/jsm/exporters/STLExporter.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Font } from 'opentype.js';
import { thickenShapes } from './geom2d';

/**
 * Gera a plaquinha personalizada (nome + frase) em 3D, em milímetros.
 * Base arredondada + texto em relevo (+ borda opcional e furo para fita).
 * Tudo roda no navegador: nada é enviado para servidor.
 */
export interface PlaqueOptions {
  line1: string;
  line2?: string;
  font1: Font;
  font2?: Font;
  /** Largura total da plaquinha em mm */
  widthMm: number;
  baseThicknessMm?: number;
  textHeightMm?: number;
  paddingMm?: number;
  border?: boolean;
  /** Furo à esquerda para passar fita/argola */
  hole?: boolean;
  /** Engrossar o traço das letras da linha 1 (mm por lado) — usado na cursiva */
  boldenMm?: number;
}

export interface PlaqueResult {
  base: THREE.BufferGeometry;
  text: THREE.BufferGeometry;
  widthMm: number;
  heightMm: number;
  totalThicknessMm: number;
}

const CURVE_SEGMENTS = 6;

export function textToShapes(font: Font, text: string, size: number): THREE.Shape[] {
  // Monta letra a letra (algumas fontes cursivas quebram o layout automático do opentype)
  const commands: Array<{ type: string; x?: number; y?: number; x1?: number; y1?: number; x2?: number; y2?: number }> = [];
  const scale = size / font.unitsPerEm;
  let x = 0;
  let prev: ReturnType<Font['charToGlyph']> | null = null;
  for (const ch of Array.from(text)) {
    const glyph = font.charToGlyph(ch);
    if (prev) x += font.getKerningValue(prev, glyph) * scale;
    commands.push(...(glyph.getPath(x, 0, size).commands as typeof commands));
    x += (glyph.advanceWidth || 0) * scale;
    prev = glyph;
  }
  const sp = new THREE.ShapePath();
  for (const c of commands as any[]) {
    switch (c.type) {
      case 'M':
        sp.moveTo(c.x, -c.y);
        break;
      case 'L':
        sp.lineTo(c.x, -c.y);
        break;
      case 'Q':
        sp.quadraticCurveTo(c.x1, -c.y1, c.x, -c.y);
        break;
      case 'C':
        sp.bezierCurveTo(c.x1, -c.y1, c.x2, -c.y2, c.x, -c.y);
        break;
      case 'Z':
        // ShapePath fecha os contornos sozinho ao criar as formas
        break;
    }
  }
  // Contornos TrueType externos ficam no sentido horário (eixo Y para cima)
  return (sp.toShapes as (isCCW?: boolean) => THREE.Shape[])(false);
}

export function shapesBounds(shapes: THREE.Shape[]) {
  const box = new THREE.Box2();
  for (const s of shapes) for (const p of s.getPoints(CURVE_SEGMENTS)) box.expandByPoint(p);
  return box;
}

export function transformShapes(shapes: THREE.Shape[], scale: number, dx: number, dy: number): THREE.Shape[] {
  const m = new THREE.Matrix3().set(scale, 0, dx, 0, scale, dy, 0, 0, 1);
  return shapes.map((s) => {
    const pts = s.extractPoints(CURVE_SEGMENTS);
    const tr = (arr: THREE.Vector2[]) => arr.map((p) => p.clone().applyMatrix3(m));
    const shape = new THREE.Shape(tr(pts.shape));
    shape.holes = pts.holes.map((h) => new THREE.Path(tr(h)));
    return shape;
  });
}

function roundedRect(x: number, y: number, w: number, h: number, r: number, reverse = false): THREE.Vector2[] {
  const rr = Math.min(r, w / 2, h / 2);
  const pts: THREE.Vector2[] = [];
  const corner = (cx: number, cy: number, start: number) => {
    for (let i = 0; i <= 8; i++) {
      const a = start + (i / 8) * (Math.PI / 2);
      pts.push(new THREE.Vector2(cx + rr * Math.cos(a), cy + rr * Math.sin(a)));
    }
  };
  corner(x + w - rr, y + rr, -Math.PI / 2);
  corner(x + w - rr, y + h - rr, 0);
  corner(x + rr, y + h - rr, Math.PI / 2);
  corner(x + rr, y + rr, Math.PI);
  return reverse ? pts.reverse() : pts;
}

export function circle(cx: number, cy: number, r: number): THREE.Vector2[] {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i < 32; i++) {
    const a = -(i / 32) * Math.PI * 2;
    pts.push(new THREE.Vector2(cx + r * Math.cos(a), cy + r * Math.sin(a)));
  }
  return pts;
}

export function buildPlaque(opts: PlaqueOptions): PlaqueResult {
  const base = opts.baseThicknessMm ?? 2;
  const relief = opts.textHeightMm ?? 1.2;
  const pad = opts.paddingMm ?? 4;
  const line1 = opts.line1.trim() || 'Nome';
  const line2 = (opts.line2 || '').trim();

  // 1) Texto em unidades da fonte
  const s1 = textToShapes(opts.font1, line1, 100);
  const b1 = shapesBounds(s1);
  const s2 = line2 ? textToShapes(opts.font2 || opts.font1, line2, 100) : [];
  const b2 = line2 ? shapesBounds(s2) : null;

  const w1 = b1.max.x - b1.min.x;
  const h1 = b1.max.y - b1.min.y;
  const holeExtra = opts.hole ? 9 : 0;
  const innerWidth = Math.max(10, opts.widthMm - 2 * pad - holeExtra);
  const scale1 = Math.min(innerWidth / w1, (innerWidth * 0.42) / h1);

  // Linha 2 com ~45% da altura da linha 1, sem passar da largura
  let scale2 = 0;
  let w2mm = 0;
  let h2mm = 0;
  if (b2) {
    const w2 = b2.max.x - b2.min.x;
    const h2 = b2.max.y - b2.min.y;
    scale2 = Math.min((h1 * scale1 * 0.45) / h2, innerWidth / w2);
    w2mm = w2 * scale2;
    h2mm = h2 * scale2;
  }
  const h1mm = h1 * scale1;
  const gap = b2 ? h1mm * 0.25 : 0;
  const textBlockH = h1mm + gap + h2mm;

  const plateW = opts.widthMm;
  const plateH = textBlockH + 2 * pad;
  const textLeft = holeExtra + pad;

  // 2) Posiciona as linhas (origem no canto inferior esquerdo da placa)
  const y1 = pad + h2mm + gap;
  const placed1Raw = transformShapes(s1, scale1, textLeft - b1.min.x * scale1 + (innerWidth - w1 * scale1) / 2, y1 - b1.min.y * scale1);
  const placed1 = thickenShapes(placed1Raw, opts.boldenMm || 0);
  const placed2 = b2
    ? transformShapes(s2, scale2, textLeft - b2.min.x * scale2 + (innerWidth - w2mm) / 2, pad - b2.min.y * scale2)
    : [];

  // 3) Base com cantos arredondados (+ furo)
  const radius = Math.min(4, plateH / 4);
  const baseShape = new THREE.Shape(roundedRect(0, 0, plateW, plateH, radius));
  if (opts.hole) baseShape.holes.push(new THREE.Path(circle(4.5 + 0.5, plateH / 2, 2.2)));
  const baseGeo = new THREE.ExtrudeGeometry(baseShape, { depth: base, bevelEnabled: false, curveSegments: CURVE_SEGMENTS });

  // 4) Relevo: texto + borda
  const reliefShapes = [...placed1, ...placed2];
  if (opts.border) {
    const bw = 1.2;
    const ring = new THREE.Shape(roundedRect(0, 0, plateW, plateH, radius));
    ring.holes.push(new THREE.Path(roundedRect(bw, bw, plateW - 2 * bw, plateH - 2 * bw, Math.max(0.5, radius - bw), true)));
    reliefShapes.push(ring);
  }
  const textGeos = reliefShapes.map((s) => {
    const g = new THREE.ExtrudeGeometry(s, { depth: relief, bevelEnabled: false, curveSegments: CURVE_SEGMENTS });
    g.translate(0, 0, base);
    return g;
  });
  const textGeo = mergeGeometries(textGeos) || new THREE.BufferGeometry();
  textGeos.forEach((g) => g.dispose());

  return { base: baseGeo, text: textGeo, widthMm: plateW, heightMm: plateH, totalThicknessMm: base + relief };
}

export function geometryToStl(geometries: THREE.BufferGeometry[]): ArrayBuffer {
  const group = new THREE.Group();
  for (const g of geometries) group.add(new THREE.Mesh(g));
  const out = new STLExporter().parse(group, { binary: true }) as DataView;
  return out.buffer.slice(out.byteOffset, out.byteOffset + out.byteLength) as ArrayBuffer;
}
