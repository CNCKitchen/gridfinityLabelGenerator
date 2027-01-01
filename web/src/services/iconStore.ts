import type { CustomIcon } from "../types/label";
import { BUILTIN_IMAGES } from "./imageRegistry";

const STORAGE_KEY = "gflg.customIcons";

export function loadCustomIcons(): CustomIcon[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((e) => [e?.id, e?.name, e?.svg, e?.viewBox].every((v) => typeof v === "string"));
  } catch {
    return [];
  }
}

/** Returns false when the browser refuses to store the icons. */
export function saveCustomIcons(icons: CustomIcon[]): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(icons));
    return true;
  } catch {
    return false;
  }
}

/** A readable name from the file name that no other icon uses yet. */
export function iconNameFromFile(fileName: string, existing: CustomIcon[]): string {
  const base = fileName.replace(/\.svg$/i, "").replace(/[_\-${}\s]+/g, " ").trim() || "Icon";
  const taken = new Set([...existing, ...BUILTIN_IMAGES].map((i) => i.name.toLowerCase()));
  let name = base;
  for (let n = 2; taken.has(name.toLowerCase()); n++) name = `${base} ${n}`;
  return name;
}
