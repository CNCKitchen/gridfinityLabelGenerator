# Gridfinity Label Generator

**Web generator: https://cnckitchen.github.io/gridfinityLabelGenerator/**

A browser-based tool that generates custom STL labels for [Gridfinity bins](https://www.printables.com/model/592545-gridfinity-bin-with-printable-label-by-pred-parame). Everything runs entirely in the browser — no server or install required for the deployed version.

## What it does

The generator composites a base label STL with embossed text and clipart icons, then exports the result as a ready-to-slice `.stl` file. Labels are designed for a single 1× Gridfinity tile but can be scaled to 2× or 3× width.

Each label consists of:

- **Symbol** (left side): one or more icons — drives, nuts, washers, bolts, or your own imported SVG
- **Line 1** and **Line 2**: text, auto-sized to fill the available space or set to a fixed size and alignment. Icons such as screw side views can be placed anywhere in the text; they appear there as `${Name}`
- **Emboss depth**: 0.4 mm — matches a single layer at 0.4 mm layer height, ideal for colour-change printing

## Modes

### Custom label
Enter your own text and pick icons. Exports an `.stl` for printing, or a true-size black-on-white `.png` for label printers (the 11.5 mm height suits 12 mm tape).

Your own SVG icons can be imported. Outlines are converted to solid shapes, white areas become cut-outs, and the icons are stored only in your browser.

### Predefined labels
Select from a curated catalogue of CNC Kitchen fasteners and inserts. Exporting one label gives an `.stl`; exporting multiple gives a `.zip` with one file per label.

### Print sheet
Collect custom and predefined labels with "Add to print sheet", set the number of copies and your print bed, and download them arranged on as few plates as needed. The sheet can also be exported as separate STL or PNG files.

**Predefined categories:**

- **Heat inserts** — metric (M2–M10) and imperial (#2-56–3/8″-16), various lengths
- **Socket head cap screws** — M1.6–M5, lengths from 3–45 mm, each labelled with its Torx drive size (TX5–TX25)
- **Hex nuts** — M2–M8
- **Nylock nuts** — M2–M8
- **Standard washers** — M2–M8
- **Large washers** — M2–M8

## Printing tips

- **Layer height**: 0.2 mm
- **Colour change**: in layer 3 (so the embossed text prints in a contrasting colour)
- **Wall generator**: Arachne recommended for sharper detail on thin strokes

## How it works

STL generation runs entirely in the browser using [Three.js](https://threejs.org/):

1. `labelLayout.ts` turns a label into polygons: glyph outlines and SVG icons, sized and placed in mm. The preview, the STL and the PNG all draw these same polygons, so what you see is what you print
2. Text uses `helvetiker_bold.typeface.json` with tighter letter spacing, so the auto-sizer chooses a larger font size and strokes stay thicker and more slicer-friendly. `label_font_ext.typeface.json` adds accents, fractions and symbols; `scripts/build-font-ext.py` generates it
3. `labelGenerator.ts` extrudes the polygons to 0.4 mm and adds them to the base geometry from `GridfinityBinLabel.stl`, which it widens for 2× and 3× labels
4. `platePacking.ts` arranges batches on the print bed

## Project structure

```
web/      React + Vite front-end — this is what gets deployed
server/   Express API with equivalent server-side STL generation (not used by the deployed site)
```

## Run locally

```powershell
cd web
npm install
npm run dev
```

Opens at `http://localhost:5173`. No backend needed — all generation happens in-browser.

## Build

```powershell
cd web
npm run build
```

Output goes to `web/dist/`. The `base: "./"` setting in `vite.config.ts` ensures assets use relative paths, so the build works on GitHub Pages and any subdirectory host.

The build has two parts:

- `dist/` is the standalone page on GitHub Pages: the generator (`src/Generator.tsx`) with a header and footer around it (`src/App.tsx`, `src/shell.css`)
- `dist/embed/` is the generator alone, for use inside another page. [cnckitchen.com](https://www.cnckitchen.com) loads `app.js` and `app.css` from there, so these two names must not change

```js
import { mount } from "/path/to/embed/app.js";
const unmount = mount(element, { base: "/path/to/embed/", remember: false });
```

With `remember: true` the print sheet and imported icons are kept in `localStorage` for 90 days, written only after the visitor adds or changes something. The embedded generator takes its colours and fonts from CSS variables of the page (see the top of `src/shell.css`).

## License

This project is licensed under the [MIT License](LICENSE).

The base label geometry (`GridfinityBinLabel.stl`) is derived from [pred's parametric Gridfinity bin](https://www.printables.com/model/592545-gridfinity-bin-with-printable-label-by-pred-parame) on Printables, which carries its own license terms.

The label font is Helvetiker Bold (Copyright (c) Magenta ltd, 2004). Additional glyphs come from [Arimo](https://github.com/googlefonts/Arimo), licensed under the [SIL Open Font License 1.1](web/public/ARIMO-OFL.txt).
