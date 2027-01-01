import ClipperLib from "clipper-lib";
import { Color, type Vector2 } from "three";
import { SVGLoader, type SVGResultPaths } from "three/examples/jsm/loaders/SVGLoader.js";

// Loaded on demand (see LabelForm) — Clipper is only needed while importing.

const PRECISION = 1000; // Clipper works on integers
const OUTPUT_SIZE = 100; // longest side of the stored icon

type Paths = ClipperLib.Paths;

const toPath = (points: Vector2[], scale: number) =>
  points.map((p) => ({ X: Math.round(p.x * scale), Y: Math.round(p.y * scale) }));

function combine(a: Paths, b: Paths, op: ClipperLib.ClipType): Paths {
  const clipper = new ClipperLib.Clipper();
  const out: Paths = [];
  clipper.AddPaths(a, ClipperLib.PolyType.ptSubject, true);
  clipper.AddPaths(b, ClipperLib.PolyType.ptClip, true);
  clipper.Execute(op, out, ClipperLib.PolyFillType.pftNonZero, ClipperLib.PolyFillType.pftNonZero);
  return out;
}

/** SVGLoader applies transforms to the points but not to the stroke width. */
function strokeScale(node: Element | undefined): number {
  let scale = 1;
  for (let el: Element | null | undefined = node; el; el = el.parentElement) {
    const m = (el as Partial<SVGGraphicsElement>).transform?.baseVal?.consolidate()?.matrix;
    if (m) scale *= Math.sqrt(Math.abs(m.a * m.d - m.b * m.c));
  }
  return scale;
}

function isWhite(color: string | undefined): boolean {
  if (!color || /^(none|currentcolor|url)/i.test(color)) return false;
  const { r, g, b } = new Color(color);
  return Math.min(r, g, b) > 0.9;
}

const isPainted = (paint: string | undefined, opacity: number | undefined) =>
  paint !== undefined && paint !== "none" && paint !== "transparent" && opacity !== 0;

function fillArea(path: SVGResultPaths, scale: number): Paths {
  let area: Paths = [];
  for (const shape of SVGLoader.createShapes(path)) {
    const { shape: outer, holes } = shape.extractPoints(16);
    const solid = combine([toPath(outer, scale)], holes.map((h) => toPath(h, scale)), ClipperLib.ClipType.ctDifference);
    area = combine(area, solid, ClipperLib.ClipType.ctUnion);
  }
  return area;
}

function strokeArea(path: SVGResultPaths, scale: number): Paths {
  const style = path.userData?.style ?? {};
  const offset = new ClipperLib.ClipperOffset(4, 0.002 * OUTPUT_SIZE * PRECISION);
  const join = style.strokeLineJoin === "miter" ? ClipperLib.JoinType.jtMiter : ClipperLib.JoinType.jtRound;
  const cap =
    style.strokeLineCap === "round"
      ? ClipperLib.EndType.etOpenRound
      : style.strokeLineCap === "square"
        ? ClipperLib.EndType.etOpenSquare
        : ClipperLib.EndType.etOpenButt;
  for (const sub of path.subPaths) {
    const points = sub.getPoints(16);
    const closed = sub.autoClose || (points.length > 2 && points[0].distanceTo(points[points.length - 1]) < 1e-6);
    offset.AddPath(toPath(points, scale), join, closed ? ClipperLib.EndType.etClosedLine : cap);
  }
  const out: Paths = [];
  offset.Execute(out, ((style.strokeWidth ?? 1) * strokeScale(path.userData?.node) * scale) / 2);
  return out;
}

/** Paints all elements in order; white areas cut into what lies below them. */
function paint(paths: SVGResultPaths[], scale: number, whiteCuts: boolean): Paths {
  const { ctUnion, ctDifference } = ClipperLib.ClipType;
  let area: Paths = [];
  for (const path of paths) {
    const style = path.userData?.style ?? {};
    if (style.visibility === false || style.opacity === 0) continue;
    if (isPainted(style.fill, style.fillOpacity)) {
      area = combine(area, fillArea(path, scale), whiteCuts && isWhite(style.fill) ? ctDifference : ctUnion);
    }
    if (isPainted(style.stroke, style.strokeOpacity)) {
      area = combine(area, strokeArea(path, scale), whiteCuts && isWhite(style.stroke) ? ctDifference : ctUnion);
    }
  }
  return area;
}

/**
 * Reduces an arbitrary SVG to one filled path: outlines are expanded to their
 * stroke width and overlapping areas merged. Only the resulting coordinates are
 * kept, so nothing else from the file (scripts, links, styles) is ever stored.
 */
export function convertSvg(source: string): { svg: string; viewBox: string } {
  const doc = new DOMParser().parseFromString(source, "image/svg+xml");
  if (doc.querySelector("parsererror") || doc.documentElement.localName !== "svg") {
    throw new Error("This is not a valid SVG file.");
  }

  const { paths } = new SVGLoader().parse(source);
  const points = paths.flatMap((p) => p.subPaths.flatMap((s) => s.getPoints(4)));
  const size = (v: number[]) => v.reduce((a, b) => Math.max(a, b), -Infinity) - v.reduce((a, b) => Math.min(a, b), Infinity);
  const extent = Math.max(size(points.map((p) => p.x)), size(points.map((p) => p.y)));
  let area: Paths = [];
  if (extent > 0) {
    const scale = (OUTPUT_SIZE * PRECISION) / extent;
    area = paint(paths, scale, true);
    if (area.length === 0) area = paint(paths, scale, false); // an all-white icon
  }
  if (area.length === 0) {
    throw new Error("No shapes found in this SVG. Convert text to paths and embed no bitmap images.");
  }

  const { left, top, right, bottom } = ClipperLib.JS.BoundsOfPaths(area);
  const f = (v: number) => String(Math.round(v / 10) / (PRECISION / 10));
  const d = area.map((path) => "M" + path.map((p) => `${f(p.X - left)} ${f(p.Y - top)}`).join("L") + "Z").join("");
  const viewBox = `0 0 ${f(right - left)} ${f(bottom - top)}`;
  return {
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}"><path fill-rule="evenodd" d="${d}"/></svg>`,
    viewBox,
  };
}
