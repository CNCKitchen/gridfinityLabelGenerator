// What the page the generator runs in decides: where its files are, and
// whether it may keep anything in the visitor's browser.

let assetBase = new URL(import.meta.env.BASE_URL, document.baseURI).href;
let persistent = true;
const memory = new Map<string, string>();

export function configureHost(options: { assetBase: string; remember: boolean }): void {
  assetBase = options.assetBase;
  persistent = options.remember;
}

export const assetUrl = (file: string): string => new URL(file, assetBase).href;

/** False when the print sheet and imported icons only last until a reload. */
export const isPersistent = (): boolean => persistent;

export function readStored(key: string): unknown {
  try {
    return JSON.parse((persistent ? localStorage.getItem(key) : memory.get(key)) ?? "null");
  } catch {
    return null;
  }
}

/** Returns false when the browser refuses to store the value. */
export function writeStored(key: string, value: unknown): boolean {
  const json = JSON.stringify(value);
  if (!persistent) {
    memory.set(key, json);
    return true;
  }
  try {
    localStorage.setItem(key, json);
    return true;
  } catch {
    return false;
  }
}
