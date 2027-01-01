// What the page the generator runs in decides: where its files are, and
// whether it may keep anything in the visitor's browser.

let assetBase = new URL(import.meta.env.BASE_URL, document.baseURI).href;
let persistent = true;
const memory = new Map<string, string>();

const KEEP_DAYS = 90;

export function configureHost(options: { assetBase: string; remember: boolean }): void {
  assetBase = options.assetBase;
  persistent = options.remember;
}

export const assetUrl = (file: string): string => new URL(file, assetBase).href;

/** How long the print sheet and imported icons last, for the visitor to read. */
export const storageNote = (): string =>
  persistent ? `Kept in this browser for ${KEEP_DAYS} days.` : "Kept until you reload the page.";

// Storing without a consent banner is fine as long as it only holds what the
// visitor asked to keep (§ 25 (2) 2 TDDDG). So: write only after the visitor
// changed something, no identifiers, and everything expires.

export function readStored(key: string): unknown {
  try {
    const entry = JSON.parse((persistent ? localStorage.getItem(key) : memory.get(key)) ?? "null");
    if (entry === null) return null;
    if (Date.now() - entry.savedAt < KEEP_DAYS * 86_400_000) return entry.value;
    removeStored(key);
  } catch {
    // Blocked or unreadable: same as nothing stored
  }
  return null;
}

export function removeStored(key: string): void {
  memory.delete(key);
  try {
    if (persistent) localStorage.removeItem(key);
  } catch {
    // Blocked: nothing was stored either
  }
}

/** Returns false when the browser refuses to store the value. */
export function writeStored(key: string, value: unknown): boolean {
  const json = JSON.stringify({ savedAt: Date.now(), value });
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
