import { zipSync, type Zippable } from "fflate";
import type { LabelInput } from "../types/label";
import { generateLabelStl, generatePlateStl } from "./labelGenerator";
import { generateLabelPng } from "./labelPng";
import { packPlates } from "./platePacking";

export type LabelFormat = "stl" | "png";

export interface ExportFile {
  name: string;
  blob: Blob;
}

type Entry = { name: string; data: Uint8Array<ArrayBuffer> };

const MIME = { stl: "model/stl", png: "image/png" };

function slugify(title: string): string {
  return (
    title
      .replace(/ß/g, "ss")
      .normalize("NFKD") // "ö" → "o" + accent, "¾" → "3⁄4"
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "label"
  );
}

function timestamp(date = new Date()): string {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 19).replace(/[-:]/g, "").replace("T", "-");
}

/** A single file as it is, several as a ZIP. */
function bundle(entries: Entry[], format: LabelFormat, zipName: string): ExportFile {
  if (entries.length === 1) {
    return { name: `${entries[0].name}.${format}`, blob: new Blob([entries[0].data], { type: MIME[format] }) };
  }
  const files: Zippable = {};
  for (const { name, data } of entries) {
    let unique = name;
    for (let n = 2; `${unique}.${format}` in files; n++) unique = `${name}-${n}`;
    files[`${unique}.${format}`] = [data, { level: format === "png" ? 0 : 6 }];
  }
  return { name: zipName, blob: new Blob([zipSync(files) as Uint8Array<ArrayBuffer>], { type: "application/zip" }) };
}

/** One file per label. */
export async function exportLabels(labels: LabelInput[], format: LabelFormat): Promise<ExportFile> {
  const generate = format === "png" ? generateLabelPng : generateLabelStl;
  const entries: Entry[] = [];
  for (const label of labels) entries.push({ name: slugify(label.title), data: await generate(label) });
  return bundle(entries, format, `${timestamp()}_batchExport.zip`);
}

/** All labels arranged on as few print beds as needed, one STL per bed. */
export async function exportPlates(labels: LabelInput[], bed: { width: number; depth: number }): Promise<ExportFile> {
  const plates = packPlates(labels, bed);
  if (!plates) throw new Error("This bed is too small for the widest label.");
  const entries: Entry[] = [];
  for (const [i, plate] of plates.entries()) {
    entries.push({ name: `labels-plate-${i + 1}`, data: await generatePlateStl(plate) });
  }
  return bundle(entries, "stl", `${timestamp()}_plates.zip`);
}
