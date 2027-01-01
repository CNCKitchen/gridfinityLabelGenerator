import type { ImageAsset } from "../types/label";
import hexSvg from "../assets/hex.svg?raw";
import insertSvg from "../assets/insert.svg?raw";
import lockwasherSvg from "../assets/lockwasher.svg?raw";
import nutSvg from "../assets/nut.svg?raw";
import squareNutSvg from "../assets/square_nut.svg?raw";
import nylockSvg from "../assets/nylock.svg?raw";
import phillipsSvg from "../assets/phillips.svg?raw";
import pozidrivSvg from "../assets/pozidriv.svg?raw";
import slotSvg from "../assets/slot.svg?raw";
import torxSvg from "../assets/torx.svg?raw";
import washerSvg from "../assets/washer.svg?raw";
import washerLargeSvg from "../assets/washer_large.svg?raw";
import tNutSvg from "../assets/tnut.svg?raw";
import rollInTNutSvg from "../assets/roll-in-tnut.svg?raw";
import robertsonSvg from "../assets/robertson.svg?raw";
import wingnutSvg from "../assets/wingnut.svg?raw";
import hexBoltSvg from "../assets/hexbolt.svg?raw";

import trpButtonHeadSvg from "../assets/TRP_ButtonHead.svg?raw";
import trpCountersunkSvg from "../assets/TRP_countersunkHead.svg?raw";
import trpCskSelfTapSvg from "../assets/TRP_countersunk_selfTapping.svg?raw";
import trpCylinderSvg from "../assets/TRP_cylinderHeadScrew.svg?raw";
import trpCylSelfTapSvg from "../assets/TRP_cylinderHead_selfTapping.svg?raw";
import trpGrubSvg from "../assets/TRP_grubscrew.svg?raw";
import trpHexagonSvg from "../assets/TRP_hexagonHead.svg?raw";
import trpLowHeadSvg from "../assets/TRP_lowHeadScrew.svg?raw";
import trpPanHeadSvg from "../assets/TRP_PanHead.svg?raw";
import trpPanSelfTapSvg from "../assets/TRP_panHead_selfTapping.svg?raw";
import buttonShankSvg from "../assets/TRP_ButtonHead_shank.svg?raw";
import countersunkShankSvg from "../assets/TRP_countersunkHead_shank.svg?raw";
import cylinderShankSvg from "../assets/TRP_cylinderHeadScrew_shank.svg?raw";
import hexagonShankSvg from "../assets/TRP_hexagonHead_shank.svg?raw";
import lowHeadShankSvg from "../assets/TRP_lowHeadScrew_shank.svg?raw";
import panHeadShankSvg from "../assets/TRP_PanHead_shank.svg?raw";
import standoffSvg from "../assets/standoff.svg?raw";
import standoffMfSvg from "../assets/standoff_mf.svg?raw";

/** Top views and drives, mostly used as the symbol left of the text. */
export const CLIPART_IMAGES: ImageAsset[] = [
  { id: "hex",          name: "Hex",         svg: hexSvg,         viewBox: "299 276 111 111" },
  { id: "insert",       name: "Insert",      svg: insertSvg,      viewBox: "537 346 75 98"  },
  { id: "lockwasher",   name: "Lock Washer", svg: lockwasherSvg,  viewBox: "38 564 111 111" },
  { id: "hex_bolt",     name: "Hex Bolt",    svg: hexBoltSvg,     viewBox: "0 0 134 117" },
  { id: "nut",          name: "Nut",         svg: nutSvg,         viewBox: "307 549 137 120" },
  { id: "square_nut",   name: "Square nut",  svg: squareNutSvg,   viewBox: "-11 -11 130 130" },
  { id: "nylock",       name: "Nylock",      svg: nylockSvg,      viewBox: "477 549 137 120" },
  { id: "wingnut",      name: "Wingnut",     svg: wingnutSvg,     viewBox: "16 16 168 102" },
  { id: "phillips",     name: "Phillips",    svg: phillipsSvg,    viewBox: "81 51 112 112" },
  { id: "pozidriv",     name: "Pozidriv",    svg: pozidrivSvg,    viewBox: "81 51 112 112" },
  { id: "robertson",    name: "Robertson",   svg: robertsonSvg,   viewBox: "47 47 120 120" },
  { id: "slot",         name: "Slot",        svg: slotSvg,        viewBox: "35 125 125 113" },
  { id: "torx",         name: "Torx",        svg: torxSvg,        viewBox: "541 127 112 112" },
  { id: "washer",       name: "Washer",      svg: washerSvg,      viewBox: "38 280 112 112" },
  { id: "washer_large", name: "Washer L",    svg: washerLargeSvg, viewBox: "48 421 112 112" },
  { id: "t_nut",        name: "T-Nut",       svg: tNutSvg,        viewBox: "15 -35 80 120" },
  { id: "roll-in_t_nut",name: "Roll Nut",    svg: rollInTNutSvg,  viewBox: "-10 -10 100 170" },
];

/** Side views, mostly used in a text line. */
export const SCREW_IMAGES: ImageAsset[] = [
  { id: "btn",    name: "Button Head",   svg: trpButtonHeadSvg,  viewBox: "25 1070 93 29"  },
  { id: "csk",    name: "Countersunk",   svg: trpCountersunkSvg, viewBox: "82 924 91 37"  },
  { id: "csk-st", name: "Csk Self-Tap",  svg: trpCskSelfTapSvg,  viewBox: "136 255 98 38"  },
  { id: "cyl",    name: "Cylinder Head", svg: trpCylinderSvg,    viewBox: "19 1080 96 31"  },
  { id: "cyl-st", name: "Cyl Self-Tap",  svg: trpCylSelfTapSvg,  viewBox: "133 400 103 35" },
  { id: "grub",   name: "Grub Screw",    svg: trpGrubSvg,        viewBox: "0 0 78 40"},
  { id: "hex-head", name: "Hex Head",      svg: trpHexagonSvg,     viewBox: "12 1000 93 33"  },
  { id: "low",    name: "Low Head",      svg: trpLowHeadSvg,     viewBox: "28 1042 93 32"  },
  { id: "pan",    name: "Pan Head",      svg: trpPanHeadSvg,     viewBox: "72 977 107 31"  },
  { id: "pan-st", name: "Pan Self-Tap",  svg: trpPanSelfTapSvg,  viewBox: "134 329 97 33" },
  { id: "standoff",    name: "Standoff",     svg: standoffSvg,   viewBox: "0 0 82 31" },
  { id: "standoff-mf", name: "Standoff M-F", svg: standoffMfSvg, viewBox: "0 0 89 31" },
];

/** The metric screws above with a partially unthreaded shank. */
export const SHANK_IMAGES: ImageAsset[] = [
  { id: "btn-shank", name: "Button Head Shank",   svg: buttonShankSvg,      viewBox: "0 0 91.3 30.58" },
  { id: "csk-shank", name: "Countersunk Shank",   svg: countersunkShankSvg, viewBox: "0 -1.5 88.9 33.58" },
  { id: "cyl-shank", name: "Cylinder Head Shank", svg: cylinderShankSvg,    viewBox: "0 0 94.7 30.58" },
  { id: "hex-head-shank",name: "Hex Head Shank",      svg: hexagonShankSvg,     viewBox: "0 0 90.3 30.58" },
  { id: "low-shank", name: "Low Head Shank",      svg: lowHeadShankSvg,     viewBox: "0 0 90.9 30.58" },
  { id: "pan-shank", name: "Pan Head Shank",      svg: panHeadShankSvg,     viewBox: "0 0 91.7 30.58" },
];

export const BUILTIN_IMAGES: ImageAsset[] = [...CLIPART_IMAGES, ...SCREW_IMAGES, ...SHANK_IMAGES];

/** Finds an image by the name used in `${Name}`; case does not matter. */
export function resolveImage(name: string, registry: ImageAsset[]): ImageAsset | undefined {
  const key = name.trim().toLowerCase();
  return registry.find((a) => a.name.toLowerCase() === key);
}
