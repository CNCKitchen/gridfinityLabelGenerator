import type { LabelInput } from "../types/label";

export interface BatchItem {
  key: string;
  label: LabelInput;
  count: number;
}

export interface Bed {
  width: number;
  depth: number;
}

const ITEMS_KEY = "gflg.batch";
const BED_KEY = "gflg.bed";

function load<T>(key: string, isValid: (value: any) => boolean, fallback: T): T {
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? "null");
    return isValid(value) ? value : fallback;
  } catch {
    return fallback;
  }
}

function save(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage full or blocked: the batch still works until the page is closed.
  }
}

export const loadBatch = (): BatchItem[] =>
  load<BatchItem[]>(
    ITEMS_KEY,
    (v) =>
      Array.isArray(v) &&
      v.every((i) => typeof i?.key === "string" && i.count > 0 && typeof i.label?.line1 === "string" && typeof i.label?.line2 === "string"),
    []
  );
export const saveBatch = (items: BatchItem[]) => save(ITEMS_KEY, items);

export const loadBed = (): Bed => load<Bed>(BED_KEY, (v) => v?.width > 0 && v?.depth > 0, { width: 256, depth: 256 });
export const saveBed = (bed: Bed) => save(BED_KEY, bed);

/** Adds labels; a label that is already in the batch gets a higher count. */
export function addToBatch(items: BatchItem[], labels: LabelInput[]): BatchItem[] {
  const next = new Map(items.map((i) => [i.key, i]));
  for (const label of labels) {
    const key = JSON.stringify(label);
    next.set(key, { key, label, count: (next.get(key)?.count ?? 0) + 1 });
  }
  return [...next.values()];
}
