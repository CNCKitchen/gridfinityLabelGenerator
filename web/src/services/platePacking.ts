import { LABEL_HEIGHT, labelWidthMm } from "./labelLayout";

const SPACING = 3; // mm between labels
const BED_MARGIN = 5; // mm kept free around the edge of the bed

export interface Placement<T> {
  item: T;
  x: number;
  y: number;
}

/**
 * Arranges labels in rows, widest first, on as few plates as needed. Returns
 * null when the bed is too small for one of the labels.
 */
export function packPlates<T extends { labelWidth?: number }>(
  items: T[],
  bed: { width: number; depth: number }
): Placement<T>[][] | null {
  const maxX = bed.width - BED_MARGIN;
  const rowsPerPlate = Math.floor((bed.depth - 2 * BED_MARGIN + SPACING) / (LABEL_HEIGHT + SPACING));
  const rows: { nextX: number; items: Placement<T>[] }[] = [];

  const sorted = [...items].sort((a, b) => (b.labelWidth ?? 1) - (a.labelWidth ?? 1));
  for (const item of sorted) {
    const width = labelWidthMm(item.labelWidth ?? 1);
    if (rowsPerPlate < 1 || BED_MARGIN + width > maxX) return null;
    let row = rows.find((r) => r.nextX + width <= maxX);
    if (!row) rows.push((row = { nextX: BED_MARGIN, items: [] }));
    const rowOnPlate = rows.indexOf(row) % rowsPerPlate;
    row.items.push({
      item,
      x: row.nextX,
      y: bed.depth - BED_MARGIN - LABEL_HEIGHT - rowOnPlate * (LABEL_HEIGHT + SPACING),
    });
    row.nextX += width + SPACING;
  }

  const plates: Placement<T>[][] = [];
  rows.forEach((row, i) => (plates[Math.floor(i / rowsPerPlate)] ??= []).push(...row.items));
  return plates;
}
