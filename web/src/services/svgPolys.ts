import { SVGLoader } from "three/examples/jsm/loaders/SVGLoader.js";
import { polysBounds, shapeToPoly, transformPolys, type Poly } from "./polys";

/** An SVG drawing with its lower-left corner at the origin, Y up. */
export interface SvgDrawing {
  polys: Poly[];
  width: number;
  height: number;
}

const cache = new Map<string, SvgDrawing | null>();

/** Filled areas of an SVG, cropped to the drawing. Null when nothing is filled. */
export function loadSvgDrawing(svg: string): SvgDrawing | null {
  const cached = cache.get(svg);
  if (cached !== undefined) return cached;

  const polys = new SVGLoader()
    .parse(svg)
    .paths.flatMap((p) => SVGLoader.createShapes(p))
    .map((shape) => shapeToPoly(shape, 16));
  const b = polysBounds(polys);
  const drawing = b && {
    polys: transformPolys(polys, 1, -1, -b.x1, b.y2), // SVG Y grows downward
    width: b.x2 - b.x1,
    height: b.y2 - b.y1,
  };
  cache.set(svg, drawing);
  return drawing;
}
