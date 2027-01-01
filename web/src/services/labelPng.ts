import type { LabelInput } from "../types/label";
import { composeLabel, LABEL_HEIGHT } from "./labelLayout";
import { polyToSvgPath } from "./polys";

const DPI = 720; // a multiple of the 180/360 dpi of Brother P-touch printers

/** Black-on-white label artwork at true size (the 11.5 mm height suits 12 mm tape). */
export async function generateLabelPng(label: LabelInput): Promise<Uint8Array<ArrayBuffer>> {
  const { polys, width } = await composeLabel(label);
  const pxPerMm = DPI / 25.4;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * pxPerMm);
  canvas.height = Math.round(LABEL_HEIGHT * pxPerMm);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("This browser cannot create images.");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.scale(pxPerMm, pxPerMm);
  ctx.fillStyle = "#000";
  for (const poly of polys) ctx.fill(new Path2D(polyToSvgPath(poly, LABEL_HEIGHT)), "evenodd");

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("This browser cannot create images.");
  return withDpi(new Uint8Array(await blob.arrayBuffer()));
}

/** Adds a pHYs chunk so that label software imports the image at its real size. */
function withDpi(png: Uint8Array): Uint8Array<ArrayBuffer> {
  const chunk = new Uint8Array(21);
  const view = new DataView(chunk.buffer);
  const pxPerMeter = Math.round(DPI / 0.0254);
  view.setUint32(0, 9); // data length
  chunk.set([0x70, 0x48, 0x59, 0x73], 4); // "pHYs"
  view.setUint32(8, pxPerMeter);
  view.setUint32(12, pxPerMeter);
  chunk[16] = 1; // unit: metre
  view.setUint32(17, crc32(chunk.subarray(4, 17)));

  const headerEnd = 8 + 25; // signature + IHDR, which always comes first
  const out = new Uint8Array(png.length + chunk.length);
  out.set(png.subarray(0, headerEnd));
  out.set(chunk, headerEnd);
  out.set(png.subarray(headerEnd), headerEnd + chunk.length);
  return out;
}

function crc32(bytes: Uint8Array): number {
  let crc = ~0;
  for (const byte of bytes) {
    crc ^= byte;
    for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return ~crc >>> 0;
}
