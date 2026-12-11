import * as THREE from 'three';
import ClipperLib from 'clipper-lib';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Font } from 'opentype.js';
import { textToShapes, shapesBounds, transformShapes } from './plaqueStl';
import { thickenShapes } from './geom2d';

/**
 * Peças com "silhueta": o contorno acompanha as letras (chaveiro com nome e topo de bolo).
 * O texto vira polígono, é unido e engordado (offset) para formar a base inteiriça,
 * e o texto original fica em relevo por cima. Tudo em milímetros, no navegador.
 */
const SCALE = 1000; // clipper trabalha com inteiros
const CURVE_SEGMENTS = 6;

type Path = Array<{ X: number; Y: number }>;

export interface SilhouetteResult {
  base: THREE.BufferGeometry;
  text: THREE.BufferGeometry;
  widthMm: number;
  heightMm: number;
  totalThicknessMm: number;
}

function shapeOuterToPath(shape: THREE.Shape): Path {
  return shape.getPoints(CURVE_SEGMENTS).map((p) => ({ X: Math.round(p.x * SCALE), Y: Math.round(p.y * SCALE) }));
}

function pathFromPoints(pts: Array<{ x: number; y: number }>): Path {
  return pts.map((p) => ({ X: Math.round(p.x * SCALE), Y: Math.round(p.y * SCALE) }));
}

function union(paths: Path[]): Path[] {
  const c = new ClipperLib.Clipper();
  c.AddPaths(paths, ClipperLib.PolyType.ptSubject, true);
  const out: Path[] = [];
  c.Execute(ClipperLib.ClipType.ctUnion, out, ClipperLib.PolyFillType.pftNonZero, ClipperLib.PolyFillType.pftNonZero);
  return out;
}

function offset(paths: Path[], mm: number): Path[] {
  const co = new ClipperLib.ClipperOffset(2, 0.05 * SCALE);
  co.AddPaths(paths, ClipperLib.JoinType.jtRound, ClipperLib.EndType.etClosedPolygon);
  const out: Path[] = [];
  co.Execute(out, mm * SCALE);
  return out;
}

/** Só os contornos externos (preenche os "miolos" do o, a, e...). */
function outersOnly(paths: Path[]): Path[] {
  return paths.filter((p) => ClipperLib.Clipper.Orientation(p));
}

function difference(subject: Path[], clip: Path[]): THREE.Shape[] {
  const c = new ClipperLib.Clipper();
  c.AddPaths(subject, ClipperLib.PolyType.ptSubject, true);
  if (clip.length) c.AddPaths(clip, ClipperLib.PolyType.ptClip, true);
  const tree = new ClipperLib.PolyTree();
  c.Execute(ClipperLib.ClipType.ctDifference, tree, ClipperLib.PolyFillType.pftNonZero, ClipperLib.PolyFillType.pftNonZero);
  const ex = ClipperLib.JS.PolyTreeToExPolygons(tree) as Array<{ outer: Path; holes: Path[] }>;
  const toV = (p: Path) => p.map((q) => new THREE.Vector2(q.X / SCALE, q.Y / SCALE));
  return ex.map((e) => {
    const s = new THREE.Shape(toV(e.outer));
    s.holes = e.holes.map((h) => new THREE.Path(toV(h)));
    return s;
  });
}

function rect(x: number, y: number, w: number, h: number) {
  return [
    { x, y },
    { x: x + w, y },
    { x: x + w, y: y + h },
    { x, y: y + h },
  ];
}

function circlePts(cx: number, cy: number, r: number, n = 40) {
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) };
  });
}

/** Offset crescente até a silhueta virar uma peça só (acentos e letras soltas grudam). */
function solidSilhouette(textShapes: THREE.Shape[], extra: Path[], baseOffset: number): Path[] {
  const src = [...textShapes.map(shapeOuterToPath), ...extra];
  let best: Path[] = [];
  for (let d = baseOffset; d <= baseOffset * 2.01; d += baseOffset * 0.25) {
    best = outersOnly(union(offset(union(src), d)));
    if (best.length <= 1) return best;
  }
  // Último recurso: fica com a maior ilha
  const area = (p: Path) => Math.abs(ClipperLib.Clipper.Area(p));
  return [best.sort((a, b) => area(b) - area(a))[0]];
}

function extrude(shapes: THREE.Shape[], depth: number, z = 0) {
  const geos = shapes.map((s) => {
    const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: CURVE_SEGMENTS });
    if (z) g.translate(0, 0, z);
    return g;
  });
  const merged = mergeGeometries(geos) || new THREE.BufferGeometry();
  geos.forEach((g) => g.dispose());
  return merged;
}

/** Escala pela largura, mas sem passar da altura máxima (nome de 1 letra não vira gigante). */
function placeLine(font: Font, text: string, targetWidth: number, maxHeight = Infinity) {
  const raw = textToShapes(font, text, 100);
  const b = shapesBounds(raw);
  const w = Math.max(1e-6, b.max.x - b.min.x);
  const h = Math.max(1e-6, b.max.y - b.min.y);
  const scale = Math.min(targetWidth / w, maxHeight / h);
  return { raw, b, scale, w: w * scale, h: h * scale };
}

function finish(baseShapes: THREE.Shape[], textShapes: THREE.Shape[], baseT: number, relief: number): SilhouetteResult {
  const base = extrude(baseShapes, baseT);
  const text = extrude(textShapes, relief, baseT);
  // origem no canto inferior esquerdo
  base.computeBoundingBox();
  const bb = base.boundingBox!.clone();
  base.translate(-bb.min.x, -bb.min.y, 0);
  text.translate(-bb.min.x, -bb.min.y, 0);
  return { base, text, widthMm: bb.max.x - bb.min.x, heightMm: bb.max.y - bb.min.y, totalThicknessMm: baseT + relief };
}

// ------------------------------------------------------------------ CHAVEIRO
export interface KeychainOptions {
  text: string;
  font: Font;
  /** Largura só das letras, em mm */
  textWidthMm: number;
  baseThicknessMm?: number;
  reliefMm?: number;
  /** Margem em volta das letras */
  outlineMm?: number;
  /** Engrossar o traço das letras (mm por lado) — usado na cursiva */
  boldenMm?: number;
}

export function buildKeychain(o: KeychainOptions): SilhouetteResult {
  const baseT = o.baseThicknessMm ?? 3;
  const relief = o.reliefMm ?? 1.2;
  const outline = o.outlineMm ?? 2.5;
  const L = placeLine(o.font, o.text.trim() || 'Nome', o.textWidthMm, Math.max(14, o.textWidthMm * 0.45));
  const text = thickenShapes(transformShapes(L.raw, L.scale, -L.b.min.x * L.scale, -L.b.min.y * L.scale), o.boldenMm || 0);
  const H = L.h;

  // barra interna para manter as letras ligadas
  const bar = pathFromPoints(rect(0, H * 0.3, L.w, Math.max(1.5, H * 0.3)));
  // argola à esquerda
  const ringR = 4.6;
  const ringCx = -ringR + 0.5;
  const ringCy = H * 0.5;
  const ring = pathFromPoints(circlePts(ringCx, ringCy, ringR - outline));
  const link = pathFromPoints(rect(ringCx, ringCy - 1.8, -ringCx + 2, 3.6));
  const sil = solidSilhouette(text, [bar, ring, link], outline);
  const hole = pathFromPoints(circlePts(ringCx - 0.3, ringCy, 2.3).reverse());
  return finish(difference(sil, [hole]), text, baseT, relief);
}

// ------------------------------------------------------------------ TOPO DE BOLO
export interface TopperOptions {
  main: string;
  top?: string;
  font: Font;
  topFont?: Font;
  /** Largura do texto principal em mm */
  widthMm: number;
  stickLengthMm?: number;
  thicknessMm?: number;
  reliefMm?: number;
  boldenMm?: number;
}

export function buildTopper(o: TopperOptions): SilhouetteResult {
  const thick = o.thicknessMm ?? 3;
  const relief = o.reliefMm ?? 1;
  const outline = Math.max(2.5, o.widthMm * 0.03);
  const stick = o.stickLengthMm ?? 45;

  const M = placeLine(o.font, o.main.trim() || 'Ana', o.widthMm, o.widthMm * 0.55);
  const topText = (o.top || '').trim();
  let T: ReturnType<typeof placeLine> | null = null;
  let topScale = 0;
  let topW = 0;
  let topH = 0;
  if (topText) {
    T = placeLine(o.topFont || o.font, topText, o.widthMm);
    const rawH = (T.b.max.y - T.b.min.y) || 1;
    topScale = Math.min(T.scale, (M.h * 0.38) / rawH);
    topW = (T.b.max.x - T.b.min.x) * topScale;
    topH = rawH * topScale;
  }
  const W = Math.max(M.w, topW);
  const mx = (W - M.w) / 2;
  const all = transformShapes(M.raw, M.scale, mx - M.b.min.x * M.scale, -M.b.min.y * M.scale);
  if (T) {
    const gap = Math.max(1.5, M.h * 0.08);
    all.push(...transformShapes(T.raw, topScale, (W - topW) / 2 - T.b.min.x * topScale, M.h + gap - T.b.min.y * topScale));
  }
  const textShapes = thickenShapes(all, o.boldenMm || 0);

  // barra que liga tudo + palitos
  const grow: Path[] = [pathFromPoints(rect(mx + M.w * 0.05, M.h * 0.15, M.w * 0.9, Math.max(2, M.h * 0.3)))];
  if (T) grow.push(pathFromPoints(rect(W / 2 - Math.max(3, W * 0.08), M.h * 0.5, Math.max(6, W * 0.16), M.h * 0.6 + topH * 0.4)));
  const sw = 4;
  const stickXs = M.w < 30 ? [W / 2] : [mx + M.w * 0.25, mx + M.w * 0.75];
  const sticks: Path[] = stickXs.map((x) =>
    pathFromPoints([
      { x: x - sw / 2, y: M.h * 0.3 },
      { x: x - sw / 2, y: -stick + sw },
      { x, y: -stick },
      { x: x + sw / 2, y: -stick + sw },
      { x: x + sw / 2, y: M.h * 0.3 },
    ])
  );
  // palitos não podem ser engordados junto (ficariam grossos): une depois do offset
  const sil = solidSilhouette(textShapes, grow, outline);
  const withSticks = outersOnly(union([...sil, ...sticks]));
  return finish(difference(withSticks, []), textShapes, thick, relief);
}
