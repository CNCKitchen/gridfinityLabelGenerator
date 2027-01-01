import type { CustomIcon } from "../types/label";
import { readStored, writeStored } from "./host";
import { BUILTIN_IMAGES } from "./imageRegistry";

const STORAGE_KEY = "gflg.customIcons";

export function loadCustomIcons(): CustomIcon[] {
  const stored = readStored(STORAGE_KEY);
  if (!Array.isArray(stored)) return [];
  return stored.filter((e) => [e?.id, e?.name, e?.svg, e?.viewBox].every((v) => typeof v === "string"));
}

/** Returns false when the browser refuses to store the icons. */
export const saveCustomIcons = (icons: CustomIcon[]): boolean => writeStored(STORAGE_KEY, icons);

/** A readable name from the file name that no other icon uses yet. */
export function iconNameFromFile(fileName: string, existing: CustomIcon[]): string {
  const base = fileName.replace(/\.svg$/i, "").replace(/[_\-${}\s]+/g, " ").trim() || "Icon";
  const taken = new Set([...existing, ...BUILTIN_IMAGES].map((i) => i.name.toLowerCase()));
  let name = base;
  for (let n = 2; taken.has(name.toLowerCase()); n++) name = `${base} ${n}`;
  return name;
}
