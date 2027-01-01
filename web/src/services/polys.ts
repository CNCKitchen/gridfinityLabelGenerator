import { Path, Shape, Vector2 } from "three";

/** A filled polygon with holes. Y grows upward. */
export interface Poly {
  outer: Vector2[];
  holes: Vector2[][];
}

export interface Bounds {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

/**
 * Drops points that (almost) coincide with the one before, the start point
 * included. Arcs often end a rounding error away from where the outline began,
 * and such slivers make the triangulation fill holes.
 */
function withoutDuplicates(points: Vector2[], tolerance: number): Vector2[] {
  const out: Vector2[] = [];
  for (const p of points) {
    if (!out.length || p.distanceTo(out[out.length - 1]) > tolerance) out.push(p);
  }
  while (out.length > 1 && out[0].distanceTo(out[out.length - 1]) <= tolerance) out.pop();
  return out;
}

export function shapeToPoly(shape: Shape, curveSegments: number): Poly {
  const { shape: outer, holes } = shape.extractPoints(curveSegments);
  const b = polysBounds([{ outer, holes }]);
  const tolerance = b ? Math.hypot(b.x2 - b.x1, b.y2 - b.y1) * 1e-5 : 0;
  return {
    outer: withoutDuplicates(outer, tolerance),
    holes: holes.map((h) => withoutDuplicates(h, tolerance)).filter((h) => h.length > 2),
  };
}

export function polyToShape(poly: Poly): Shape {
  const shape = new Shape(poly.outer);
  shape.holes = poly.holes.map((h) => new Path(h));
  return shape;
}

export function transformPolys(polys: Poly[], scaleX: number, scaleY: number, tx: number, ty: number): Poly[] {
  const map = (pts: Vector2[]) => pts.map((p) => new Vector2(p.x * scaleX + tx, p.y * scaleY + ty));
  return polys.map((p) => ({ outer: map(p.outer), holes: p.holes.map(map) }));
}

export function polysBounds(polys: Poly[]): Bounds | null {
  const b: Bounds = { x1: Infinity, y1: Infinity, x2: -Infinity, y2: -Infinity };
  for (const { outer } of polys) {
    for (const p of outer) {
      b.x1 = Math.min(b.x1, p.x);
      b.y1 = Math.min(b.y1, p.y);
      b.x2 = Math.max(b.x2, p.x);
      b.y2 = Math.max(b.y2, p.y);
    }
  }
  return b.x2 > b.x1 && b.y2 > b.y1 ? b : null;
}

/** SVG path data for one polygon (fill with evenodd). Y is flipped inside `height`. */
export function polyToSvgPath(poly: Poly, height: number): string {
  return [poly.outer, ...poly.holes]
    .map((pts) => "M" + pts.map((p) => `${p.x.toFixed(3)} ${(height - p.y).toFixed(3)}`).join("L") + "Z")
    .join("");
}
