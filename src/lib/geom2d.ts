import * as THREE from 'three';
import ClipperLib from 'clipper-lib';

/** Operações 2D (união, engrossar) sobre formas do three.js, em mm. */
const SCALE = 1000;
const SEG = 6;
type Path = Array<{ X: number; Y: number }>;

const toPath = (pts: THREE.Vector2[]): Path => pts.map((p) => ({ X: Math.round(p.x * SCALE), Y: Math.round(p.y * SCALE) }));
const toVec = (p: Path) => p.map((q) => new THREE.Vector2(q.X / SCALE, q.Y / SCALE));

function exec(clipType: number, subject: Path[], clip: Path[] = []) {
  const c = new ClipperLib.Clipper();
  c.AddPaths(subject, ClipperLib.PolyType.ptSubject, true);
  if (clip.length) c.AddPaths(clip, ClipperLib.PolyType.ptClip, true);
  const out: Path[] = [];
  c.Execute(clipType, out, ClipperLib.PolyFillType.pftNonZero, ClipperLib.PolyFillType.pftNonZero);
  return out;
}

/** Formas (com furos) -> polígonos unidos e com orientação consistente. */
export function shapesToPaths(shapes: THREE.Shape[]): Path[] {
  const solids: Path[] = [];
  for (const s of shapes) {
    const pts = s.extractPoints(SEG);
    let outer = toPath(pts.shape);
    if (!ClipperLib.Clipper.Orientation(outer)) outer = outer.reverse();
    const holes = pts.holes.map((h) => {
      const p = toPath(h);
      return ClipperLib.Clipper.Orientation(p) ? p : p.reverse();
    });
    solids.push(...(holes.length ? exec(ClipperLib.ClipType.ctDifference, [outer], holes) : [outer]));
  }
  return exec(ClipperLib.ClipType.ctUnion, solids);
}

export function pathsToShapes(paths: Path[]): THREE.Shape[] {
  const c = new ClipperLib.Clipper();
  c.AddPaths(paths, ClipperLib.PolyType.ptSubject, true);
  const tree = new ClipperLib.PolyTree();
  c.Execute(ClipperLib.ClipType.ctUnion, tree, ClipperLib.PolyFillType.pftNonZero, ClipperLib.PolyFillType.pftNonZero);
  const ex = ClipperLib.JS.PolyTreeToExPolygons(tree) as Array<{ outer: Path; holes: Path[] }>;
  return ex.map((e) => {
    const s = new THREE.Shape(toVec(e.outer));
    s.holes = e.holes.map((h) => new THREE.Path(toVec(h)));
    return s;
  });
}

/**
 * Engrossa o traço das letras (mm por lado). Letra cursiva fina demais some na
 * impressão: com 0,3 mm de cada lado o traço passa da largura do bico (0,4 mm).
 */
export function thickenShapes(shapes: THREE.Shape[], mm: number): THREE.Shape[] {
  if (!mm) return shapes;
  const co = new ClipperLib.ClipperOffset(2, 0.02 * SCALE);
  co.AddPaths(shapesToPaths(shapes), ClipperLib.JoinType.jtRound, ClipperLib.EndType.etClosedPolygon);
  const out: Path[] = [];
  co.Execute(out, mm * SCALE);
  return pathsToShapes(out);
}
