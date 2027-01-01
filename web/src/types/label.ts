export type HAlign = "left" | "center" | "right";
export type VAlign = "top" | "center" | "bottom";

/** Per-line formatting. A manual `fontSize` (mm) never exceeds what fits. */
export interface TextFormat {
  autoSize: boolean;
  fontSize?: number;
  hAlign: HAlign;
  vAlign: VAlign;
}

/** An image that a label can use as symbol or inline in its text as `${Name}`. */
export interface ImageAsset {
  id: string;
  name: string;
  svg: string;
  /** Crops the SVG canvas to the drawing, for thumbnails. */
  viewBox: string;
}

/** An icon imported by the user and stored in the browser. */
export type CustomIcon = ImageAsset;

export interface LabelInput {
  id?: string;
  title: string;
  /** Text lines; `${Name}` embeds an image. */
  line1: string;
  line2: string;
  line1Format?: TextFormat;
  line2Format?: TextFormat;
  /** Names of the images left of the text. */
  symbols?: string[];
  iconSvg?: string;     // catalog labels: symbol given directly as SVG
  iconText?: string;    // catalog labels: text in place of the symbol
  line2Svg?: string;    // catalog labels: image instead of the line-2 text
  labelWidth?: 1 | 2 | 3; // number of gridfinity units wide (37.8 + (n-1)*42 mm)
  /** Custom icons this label refers to; built-in images are always available. */
  icons?: ImageAsset[];
}

export type LabelCategory = "fasteners" | "inserts";
export type IconKey = "tx" | "washer" | "washer_large" | "screwLowHead" | "insert" | "nut" | "nylock";

export interface PredefinedLabel extends LabelInput {
  icon: IconKey;
  category: LabelCategory;
  size: string;
  wrenchSize?: string;
}
