"""Builds public/label_font_ext.typeface.json: glyphs helvetiker_bold lacks.

  pip install fonttools
  python build-font-ext.py path/to/Arimo-Bold.ttf

- Vulgar fractions are composed from helvetiker's own digits and its 1/2 slash.
- Accented letters are the helvetiker letter plus the accent from Arimo Bold.
- Everything else (ß, ø, ×, €, ...) is Arimo Bold scaled to helvetiker's cap height.

Arimo is licensed under the SIL OFL 1.1 (public/ARIMO-OFL.txt).
"""
import json
import sys
import unicodedata
from pathlib import Path

from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.ttLib import TTFont

PUBLIC = Path(__file__).resolve().parent.parent / "public"
base = json.loads((PUBLIC / "helvetiker_bold.typeface.json").read_text())["glyphs"]
font = TTFont(sys.argv[1])
cmap, glyphset, glyf = font.getBestCmap(), font.getGlyphSet(), font["glyf"]

# --- outlines are lists of [command, (x, y), ...] with the end point first -----


def parse(o):
    """typeface.json outline string -> commands."""
    t, i, out = o.split(), 0, []
    while i < len(t):
        n = {"m": 1, "l": 1, "q": 2, "b": 3}[t[i]]
        nums = [float(v) for v in t[i + 1 : i + 1 + 2 * n]]
        out.append([t[i], *zip(nums[::2], nums[1::2])])
        i += 1 + 2 * n
    return out


def move(cmds, sx=1.0, sy=1.0, dx=0.0, dy=0.0):
    return [[c[0], *((x * sx + dx, y * sy + dy) for x, y in c[1:])] for c in cmds]


def bounds(cmds):
    pts = [c[1] for c in cmds]
    xs, ys = [p[0] for p in pts], [p[1] for p in pts]
    return min(xs), min(ys), max(xs), max(ys)


def contours(cmds):
    out = []
    for c in cmds:
        if c[0] == "m":
            out.append([])
        out[-1].append(c)
    return out


def glyph(cmds, ha):
    o = " ".join(
        f"{c[0]} " + " ".join(f"{round(x)} {round(y)}" for x, y in c[1:]) for c in cmds
    )
    x0, _, x1, _ = bounds(cmds) if cmds else (0, 0, 0, 0)
    return {"ha": round(ha), "x_min": round(x0), "x_max": round(x1), "o": o + " "}


def arimo(name):
    pen, out = DecomposingRecordingPen(glyphset), []
    glyphset[name].draw(pen)
    for op, pts in pen.value:
        if op == "moveTo":
            out.append(["m", pts[0]])
        elif op == "lineTo":
            out.append(["l", pts[0]])
        elif op == "qCurveTo":
            off, end = list(pts[:-1]), pts[-1]
            for a, b in zip(off, off[1:]):
                out.append(["q", ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), a])
            out.append(["q", end, off[-1]])
    return out


H_HELV = bounds(parse(base["H"]["o"]))[3]
SCALE = H_HELV / bounds(arimo(cmap[ord("H")]))[3]

ext = {}

# --- fractions -----------------------------------------------------------------
half = contours(parse(base["½"]["o"]))
slash = next(c for c in half if bounds(c)[1] < 0)
sx0, _, sx1, _ = bounds(slash)
NUM_TOP = 973
DIGIT = 560 / bounds(parse(base["8"]["o"]))[3]
FRACTIONS = {
    "¼": "14", "¾": "34", "⅓": "13", "⅔": "23", "⅕": "15", "⅖": "25", "⅗": "35", "⅘": "45",
    "⅙": "16", "⅚": "56", "⅐": "17", "⅛": "18", "⅜": "38", "⅝": "58", "⅞": "78", "⅑": "19",
}
for ch, (n, d) in FRACTIONS.items():
    num, den = (move(parse(base[c]["o"]), DIGIT, DIGIT) for c in (n, d))
    nx0, _, nx1, ny1 = bounds(num)
    dx0, _, dx1, _ = bounds(den)
    num = move(num, dx=-nx0, dy=NUM_TOP - ny1)
    # Slash keeps the distances it has in the 1/2 glyph (numerator right edge 272).
    shift = (nx1 - nx0) - 290
    bar = move(slash, dx=shift)
    den = move(den, dx=shift + 660 - dx0)
    cmds = num + bar + den
    ext[ch] = glyph(cmds, bounds(cmds)[2] + 98)

# --- letters and symbols ---------------------------------------------------------
wanted = [chr(c) for c in (*range(0xA1, 0x180), 0x218, 0x219, 0x21A, 0x21B, 0x1E9E)]
wanted += list("×÷−≤≥≠≈∞√′″€⁄←↑→↓↔")
for ch in wanted:
    if ch in base or ch in ext or ord(ch) not in cmap:
        continue
    name = cmap[ord(ch)]
    nfd = unicodedata.normalize("NFD", ch)
    comps = glyf[name].components if glyf[name].isComposite() else []
    if len(nfd) == 2 and nfd[0] in base and nfd[0] not in "ij" and len(comps) == 2:
        letter = parse(base[nfd[0]]["o"])
        ref = move(arimo(comps[0].glyphName), SCALE, SCALE)
        full = move(arimo(name), SCALE, SCALE)
        accent = full[len(ref):]
        lb, rb, ab = bounds(letter), bounds(ref), bounds(accent)
        above = ab[1] > rb[3] * 0.6
        accent = move(accent, dx=(lb[0] + lb[2] - rb[0] - rb[2]) / 2, dy=lb[3] - rb[3] if above else 0)
        ext[ch] = glyph(letter + accent, base[nfd[0]]["ha"])
    else:
        ext[ch] = glyph(move(arimo(name), SCALE, SCALE), glyphset[name].width * SCALE)

# --- lookalike code points ---------------------------------------------------------
for ch, same in {"⌀": "Ø", "∅": "Ø", "Ω": "Ω", "μ": "µ", "‐": "-", "‑": "-", "\u202f": " ", "\u2009": " "}.items():
    if ch not in base:
        ext[ch] = ext.get(same) or base[same]

out = {
    "familyName": "Label Font Extension",
    "resolution": 1000,
    "license": "SIL OFL 1.1, see ARIMO-OFL.txt. Contains outlines from Arimo Bold and Helvetiker Bold (Copyright (c) Magenta ltd, 2004).",
    "glyphs": ext,
}
path = PUBLIC / "label_font_ext.typeface.json"
path.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")) + "\n")
print(f"{len(ext)} glyphs, {path.stat().st_size / 1024:.0f} kB:", "".join(ext))
