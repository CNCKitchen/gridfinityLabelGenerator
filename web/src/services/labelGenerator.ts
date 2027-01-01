import { Box3, BufferGeometry, ExtrudeGeometry, Group, Mesh, MeshNormalMaterial } from "three";
import { STLExporter } from "three/examples/jsm/exporters/STLExporter.js";
import { STLLoader } from "three/examples/jsm/loaders/STLLoader.js";
import type { LabelInput } from "../types/label";
import { assetUrl } from "./host";
import { composeLabel, labelWidthMm } from "./labelLayout";
import type { Placement } from "./platePacking";
import { polyToShape } from "./polys";

const EMBOSS_HEIGHT = 0.4;

const material = new MeshNormalMaterial();
const exporter = new STLExporter();

let loading: Promise<BufferGeometry> | null = null;

function loadBase(): Promise<BufferGeometry> {
  loading ??= (async () => {
    const resp = await fetch(assetUrl("GridfinityBinLabel.stl"));
    if (!resp.ok) throw new Error("Failed to load label assets");
    return new STLLoader().parse(await resp.arrayBuffer());
  })().catch((err) => {
    loading = null;
    throw err;
  });
  return loading;
}

/**
 * Widens a cloned base geometry by shifting all vertices whose X coordinate
 * is right of the geometric midpoint. This extends the flat centre area while
 * keeping both snap-edge profiles intact.
 */
function widenGeometry(geometry: BufferGeometry, extraWidth: number): void {
  geometry.computeBoundingBox();
  const bounds = geometry.boundingBox!;
  const threshold = (bounds.min.x + bounds.max.x) / 2;
  const pos = geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    if (pos.getX(i) > threshold) pos.setX(i, pos.getX(i) + extraWidth);
  }
  pos.needsUpdate = true;
  geometry.computeVertexNormals();
}

/** One label with its lower-left corner at the origin. */
async function buildLabel(label: LabelInput): Promise<Group> {
  if (!label.line1.trim() && !label.line2.trim() && !label.line2Svg) {
    throw new Error("At least one text line is required.");
  }
  const [graphics, sharedBase] = await Promise.all([composeLabel(label), loadBase()]);

  const base = sharedBase.clone();
  const extraWidth = graphics.width - labelWidthMm(1);
  if (extraWidth > 0) widenGeometry(base, extraWidth);
  const { min, max } = new Box3().setFromBufferAttribute(base.attributes.position as never);
  base.translate(-min.x, -min.y, 0);

  const group = new Group();
  group.add(new Mesh(base, material));
  if (graphics.polys.length > 0) {
    const content = new ExtrudeGeometry(graphics.polys.map(polyToShape), { depth: EMBOSS_HEIGHT, bevelEnabled: false });
    content.translate(0, 0, max.z - EMBOSS_HEIGHT);
    group.add(new Mesh(content, material));
  }
  return group;
}

function exportStl(root: Group): Uint8Array<ArrayBuffer> {
  root.updateMatrixWorld(true);
  const view = exporter.parse(root, { binary: true });
  return new Uint8Array(view.buffer as ArrayBuffer, view.byteOffset, view.byteLength);
}

export async function generateLabelStl(label: LabelInput): Promise<Uint8Array<ArrayBuffer>> {
  return exportStl(await buildLabel(label));
}

/** A single STL with every label at its place on the print bed. */
export async function generatePlateStl(items: Placement<LabelInput>[]): Promise<Uint8Array<ArrayBuffer>> {
  const root = new Group();
  for (const { item, x, y } of items) {
    const label = await buildLabel(item);
    label.position.set(x, y, 0);
    root.add(label);
  }
  return exportStl(root);
}
