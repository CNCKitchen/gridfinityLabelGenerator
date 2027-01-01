import type { CustomIcon } from "../types/label";
import { readStored, removeStored, writeStored } from "./host";
import { BUILTIN_IMAGES } from "./imageRegistry";

const STORAGE_KEY = "gflg.customIcons";

export function loadCustomIcons(): CustomIcon[] {
  const stored = readStored(STORAGE_KEY);
  if (!Array.isArray(stored)) return [];
  return stored.filter((e) => [e?.id, e?.name, e?.svg, e?.viewBox].every((v) => typeof v === "string"));
}

/** Returns false when the browser refuses to store the icons. */
export function saveCustomIcons(icons: CustomIcon[]): boolean {
  if (icons.length > 0) return writeStored(STORAGE_KEY, icons);
  removeStored(STORAGE_KEY);
  return true;
}

/** A readable name from the file name that no other icon uses yet. */
export function iconNameFromFile(fileName: string, existing: CustomIcon[]): string {
  const base = fileName.replace(/\.svg$/i, "").replace(/[_\-${}\s]+/g, " ").trim() || "Icon";
  const taken = new Set([...existing, ...BUILTIN_IMAGES].map((i) => i.name.toLowerCase()));
  let name = base;
  for (let n = 2; taken.has(name.toLowerCase()); n++) name = `${base} ${n}`;
  return name;
}
