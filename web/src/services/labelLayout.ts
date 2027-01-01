import type { HAlign, ImageAsset, LabelInput, TextFormat, VAlign } from "../types/label";
import { BUILTIN_IMAGES, resolveImage } from "./imageRegistry";
import { ensureLabelFont, layoutText, missingGlyphs } from "./labelFont";
import { polysBounds, transformPolys, type Poly } from "./polys";
import { loadSvgDrawing } from "./svgPolys";

// Single source of truth for what is on a label. The preview, the STL and the
// PNG all draw the polygons returned by composeLabel(), so they cannot diverge.
// Coordinates are mm with the origin at the label's lower-left corner, Y up.

export const LABEL_HEIGHT = 11.5;
const TILE_WIDTH = 37.8;
const TILE_STEP = 42;

const CONTENT_X1 = 3.0;
const CONTENT_X2 = 34.8; // on a 1× label; wider labels move this right
const CONTENT_Y1 = 1.0;
const CONTENT_Y2 = 10.5;
const LINE_HEIGHT = 4.25; // each line when both are used

const SYMBOL_SIZE = 9.5;
const SYMBOL_GAP = 1.0;
const SYMBOL_TEXT_GAP = 0.8;
const MIN_TEXT_WIDTH = 11; // symbols shrink rather than leave less than this

const MIN_FONT_SIZE = 1.2;

export const DEFAULT_TEXT_FORMAT: TextFormat = { autoSize: true, hAlign: "center", vAlign: "center" };

export interface LabelGraphics {
  width: number;
  polys: Poly[];
  /** Largest font size (mm) that fits each line; null for an empty line. */
  maxFontSize: { line1: number | null; line2: number | null };
  /** Problems the user should know about before printing. */
  warnings: string[];
}

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Content at size 1 with its lower-left corner at the origin. */
interface Block {
  polys: Poly[];
  w: number;
  h: number;
}

export function labelWidthMm(tiles: number): number {
  return TILE_WIDTH + (tiles - 1) * TILE_STEP;
}

const alignX = (a: HAlign, free: number) => (a === "left" ? 0 : a === "right" ? free : free / 2);
const alignY = (a: VAlign, free: number) => (a === "bottom" ? 0 : a === "top" ? free : free / 2);

function place(block: Block, size: number, box: Box, h: HAlign = "center", v: VAlign = "center"): Poly[] {
  const x = box.x + alignX(h, box.w - block.w * size);
  const y = box.y + alignY(v, box.h - block.h * size);
  return transformPolys(block.polys, size, size, x, y);
}

/** Splits "M3 ${Button Head}" into text and resolved images. */
function parseLine(line: string, registry: ImageAsset[], warnings: Set<string>): (string | ImageAsset)[] {
  return line
    .normalize("NFC")
    .trim()
    .split(/(\$\{[^}]*\})/)
    .filter(Boolean)
    .map((part) => {
      const name = part.match(/^\$\{([^}]*)\}$/)?.[1];
      if (name === undefined) return part;
      const asset = resolveImage(name, registry);
      if (!asset) warnings.add(`There is no icon called “${name.trim()}”.`);
      return asset ?? part;
    });
}

/**
 * Lays out a line at font size 1. Images are as tall as the font size and keep
 * their aspect ratio; all text shares one baseline and is centred on the images.
 */
function layoutLine(parts: (string | Pick<ImageAsset, "svg">)[], warnings: Set<string>): Block | null {
  const text: Poly[] = [];
  const images: Poly[] = [];
  let x = 0;
  for (const part of parts) {
    if (typeof part === "string") {
      const missing = missingGlyphs(part);
      if (missing.length) warnings.add(`The label font has no ${missing.join(" ")} and will print “?” instead.`);
      const run = layoutText(part);
      text.push(...transformPolys(run.polys, 1, 1, x, 0));
      x += run.advance;
    } else {
      const drawing = loadSvgDrawing(part.svg);
      if (!drawing) continue;
      const s = 1 / drawing.height;
      images.push(...transformPolys(drawing.polys, s, s, x, 0));
      x += drawing.width * s;
    }
  }
  const textBounds = polysBounds(text);
  const middle = textBounds ? (textBounds.y1 + textBounds.y2) / 2 : 0.5;
  return toBlock([...text, ...transformPolys(images, 1, 1, 0, middle - 0.5)]);
}

function toBlock(polys: Poly[]): Block | null {
  const b = polysBounds(polys);
  return b && { polys: transformPolys(polys, 1, 1, -b.x1, -b.y1), w: b.x2 - b.x1, h: b.y2 - b.y1 };
}

/** Largest size that fits, in 0.1 mm steps. Short text is capped so "x" stays sane. */
function fitSize(block: Block, w: number, h: number): number {
  const size = Math.min(w / block.w, h / block.h, Math.max(6, h * 1.4));
  return size > MIN_FONT_SIZE ? Math.floor(size * 10 + 1e-6) / 10 : size;
}

/** The symbols left of the text. A single symbol gets a square cell. */
function layoutSymbols(label: LabelInput, registry: ImageAsset[], maxWidth: number, warnings: Set<string>) {
  const cell = (x: number): Box => ({ x, y: CONTENT_Y1, w: SYMBOL_SIZE, h: SYMBOL_SIZE });

  if (label.iconText) {
    // Split e.g. "TX10" → "TX" over "10" so each part renders larger
    const match = label.iconText.match(/^([A-Za-z]+)(\d+.*)$/);
    const rows = match ? [match[2], match[1]] : [label.iconText]; // bottom to top
    const h = (SYMBOL_SIZE - (rows.length - 1)) / rows.length;
    const polys = rows.flatMap((row, i) => {
      const block = layoutLine([row], warnings);
      const box = { x: 0, y: CONTENT_Y1 + i * (h + 1), w: SYMBOL_SIZE, h };
      return block ? place(block, fitSize(block, box.w, box.h), box) : [];
    });
    return { polys, width: SYMBOL_SIZE };
  }

  const svgs = label.symbols?.length
    ? label.symbols.flatMap((name) => resolveImage(name, registry)?.svg ?? [])
    : label.iconSvg
      ? [label.iconSvg]
      : [];
  const blocks = svgs.flatMap((svg): Block[] => {
    const d = loadSvgDrawing(svg);
    return d ? [{ polys: d.polys, w: d.width, h: d.height }] : [];
  });
  const scaleOf = (b: Block) => Math.min(SYMBOL_SIZE / b.w, SYMBOL_SIZE / b.h);

  if (blocks.length === 0) return { polys: [], width: 0 };
  if (blocks.length === 1) return { polys: place(blocks[0], scaleOf(blocks[0]), cell(0)), width: SYMBOL_SIZE };

  const polys: Poly[] = [];
  let x = 0;
  for (const b of blocks) {
    const w = b.w * scaleOf(b);
    polys.push(...place(b, scaleOf(b), { ...cell(x), w }));
    x += w + SYMBOL_GAP;
  }
  const width = x - SYMBOL_GAP;
  const shrink = Math.min(1, maxWidth / width);
  const midY = LABEL_HEIGHT / 2;
  return { polys: transformPolys(polys, shrink, shrink, 0, midY * (1 - shrink)), width: width * shrink };
}

export async function composeLabel(label: LabelInput): Promise<LabelGraphics> {
  await ensureLabelFont();

  const warnings = new Set<string>();
  const registry = [...(label.icons ?? []), ...BUILTIN_IMAGES];
  const extra = labelWidthMm(label.labelWidth ?? 1) - TILE_WIDTH;
  const contentWidth = CONTENT_X2 - CONTENT_X1 + extra;

  const line = (text: string, format: TextFormat = DEFAULT_TEXT_FORMAT) => ({
    block: layoutLine(parseLine(text, registry, warnings), warnings),
    format,
    max: 0,
    size: 0,
  });
  const line1 = line(label.line1, label.line1Format);
  const line2 = line(label.line2, label.line2Format);
  if (label.line2Svg) line2.block = layoutLine([{ svg: label.line2Svg }], warnings);
  const lines = [line1, line2].filter((l) => l.block);

  const reserved = lines.length ? MIN_TEXT_WIDTH + SYMBOL_TEXT_GAP : 0;
  const symbols = layoutSymbols(label, registry, contentWidth - reserved, warnings);
  const textX = symbols.width ? symbols.width + SYMBOL_TEXT_GAP : 0;
  const fullWidth = contentWidth - textX;
  // The only line present gets the label's full height
  const lineHeight = lines.length === 2 ? LINE_HEIGHT : CONTENT_Y2 - CONTENT_Y1;

  for (const l of lines) {
    l.max = fitSize(l.block!, fullWidth, lineHeight);
    l.size = l.format.autoSize ? l.max : Math.min(l.max, Math.max(MIN_FONT_SIZE, l.format.fontSize ?? l.max));
  }

  // On wide labels centred text takes only the room it needs, and the symbol
  // stays next to it: the whole group is centred. Explicit left/right alignment
  // uses the full label instead.
  const centred = lines.every((l) => l.format.hAlign === "center");
  const needed = Math.max(fullWidth - extra, ...lines.map((l) => l.block!.w * l.size));
  const textWidth = centred ? Math.min(fullWidth, needed) : fullWidth;
  const groupX = CONTENT_X1 + (fullWidth - textWidth) / 2;

  const polys = transformPolys(symbols.polys, 1, 1, groupX, 0);
  for (const l of lines) {
    const y = lines.length === 2 && l === line1 ? CONTENT_Y2 - LINE_HEIGHT : CONTENT_Y1;
    const box = { x: groupX + textX, y, w: textWidth, h: lineHeight };
    polys.push(...place(l.block!, l.size, box, l.format.hAlign, l.format.vAlign));
  }

  return {
    width: TILE_WIDTH + extra,
    polys,
    maxFontSize: { line1: line1.block && line1.max, line2: line2.block && line2.max },
    warnings: [...warnings],
  };
}
