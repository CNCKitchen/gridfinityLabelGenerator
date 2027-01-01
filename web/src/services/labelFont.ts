import { ShapePath } from "three";
import { assetUrl } from "./host";
import { polysBounds, shapeToPoly, transformPolys, type Bounds, type Poly } from "./polys";

// Tighter letter spacing: each glyph's horizontal advance is reduced by this
// factor. Glyphs themselves are unchanged (no squishing), only the gaps between
// them shrink. The smaller total width lets the auto-sizer pick a larger font
// size, making strokes proportionally thicker — important for sliceability.
const TRACKING = 0.95;

interface Glyph {
  ha: number;
  o?: string;
}

interface Typeface {
  resolution: number;
  glyphs: Record<string, Glyph>;
}

let glyphs: Record<string, Glyph> = {};
let resolution = 1000;
let loading: Promise<void> | null = null;
const glyphPolys = new Map<string, Poly[]>();

async function fetchTypeface(file: string): Promise<Typeface> {
  const resp = await fetch(assetUrl(file));
  if (!resp.ok) throw new Error("Failed to load the label font");
  return resp.json();
}

/** Loads the label font once; a failed load can be retried. */
export function ensureLabelFont(): Promise<void> {
  loading ??= Promise.all([
    fetchTypeface("helvetiker_bold.typeface.json"),
    // Accents, fractions and symbols that helvetiker lacks (scripts/build-font-ext.py)
    fetchTypeface("label_font_ext.typeface.json"),
  ]).then(
    ([base, ext]) => {
      resolution = base.resolution;
      glyphs = { ...ext.glyphs, ...base.glyphs };
    },
    (err) => {
      loading = null;
      throw err;
    }
  );
  return loading;
}

export function missingGlyphs(text: string): string[] {
  return [...new Set(text)].filter((c) => !glyphs[c]);
}

// Replicates Three.js FontLoader's createPath for a single glyph at size 1.
function getGlyphPolys(char: string, glyph: Glyph): Poly[] {
  const cached = glyphPolys.get(char);
  if (cached) return cached;
  const path = new ShapePath();
  const t = (glyph.o ?? "").split(" ");
  const s = 1 / resolution;
  let i = 0;
  const num = () => +t[i++] * s;
  while (i < t.length) {
    const action = t[i++];
    if (action === "m") {
      path.moveTo(num(), num());
    } else if (action === "l") {
      path.lineTo(num(), num());
    } else if (action === "q") {
      // typeface.json order: end x/y then control x/y
      const ex = num(), ey = num(), cx = num(), cy = num();
      path.quadraticCurveTo(cx, cy, ex, ey);
    } else if (action === "b") {
      const ex = num(), ey = num(), c1x = num(), c1y = num(), c2x = num(), c2y = num();
      path.bezierCurveTo(c1x, c1y, c2x, c2y, ex, ey);
    }
  }
  const polys = path.toShapes(false).map((shape) => shapeToPoly(shape, 10));
  glyphPolys.set(char, polys);
  return polys;
}

export interface TextRun {
  polys: Poly[];
  bounds: Bounds | null;
  /** Total horizontal advance, spaces included. */
  advance: number;
}

/** Lays out `text` at font size 1 with the baseline at y = 0. */
export function layoutText(text: string): TextRun {
  const polys: Poly[] = [];
  let x = 0;
  for (const char of text) {
    const glyph = glyphs[char] ?? glyphs["?"];
    if (!glyph) continue;
    polys.push(...transformPolys(getGlyphPolys(char in glyphs ? char : "?", glyph), 1, 1, x, 0));
    x += (glyph.ha / resolution) * TRACKING;
  }
  return { polys, bounds: polysBounds(polys), advance: x };
}
