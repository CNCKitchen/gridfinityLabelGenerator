import { useEffect, useState } from "react";
import type { HAlign, TextFormat, VAlign } from "../types/label";
import { Segmented } from "./Segmented";

const MIN_SIZE = 1.2;

const Glyph = ({ d }: { d: string }) => (
  <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
    <path d={d} fill="none" stroke="currentColor" strokeWidth="1.5" />
  </svg>
);

const H_OPTIONS: { value: HAlign; label: React.ReactNode; title: string }[] = [
  { value: "left", label: <Glyph d="M2 4h12M2 8h7M2 12h10" />, title: "Align left" },
  { value: "center", label: <Glyph d="M2 4h12M4.5 8h7M3 12h10" />, title: "Centre horizontally" },
  { value: "right", label: <Glyph d="M2 4h12M7 8h7M4 12h10" />, title: "Align right" },
];

const V_OPTIONS: { value: VAlign; label: React.ReactNode; title: string }[] = [
  { value: "top", label: <Glyph d="M2 2.5h12M5 6h6v4H5z" />, title: "Align top" },
  { value: "center", label: <Glyph d="M2 8h3M11 8h3M5 5.5h6v5H5z" />, title: "Centre vertically" },
  { value: "bottom", label: <Glyph d="M2 13.5h12M5 6h6v4H5z" />, title: "Align bottom" },
];

interface TextFormatControlsProps {
  /** Which line this belongs to, for screen readers. */
  name: string;
  format: TextFormat;
  onChange: (format: TextFormat) => void;
  /** Largest size (mm) that fits the line. */
  maxSize?: number | null;
}

export function TextFormatControls({ name, format, onChange, maxSize }: TextFormatControlsProps) {
  // While typing, the field may hold something that isn't a usable size yet
  const [draft, setDraft] = useState("");
  const shown = (format.autoSize ? maxSize : format.fontSize)?.toFixed(1) ?? "";
  useEffect(() => setDraft(shown), [shown]);

  const commit = () => {
    const size = Number(draft);
    if (format.autoSize || !draft || !Number.isFinite(size)) {
      setDraft(shown);
      return;
    }
    const fontSize = Math.round(Math.max(MIN_SIZE, Math.min(maxSize ?? size, size)) * 10) / 10;
    setDraft(fontSize.toFixed(1));
    onChange({ ...format, fontSize });
  };

  return (
    <div className="format-row" role="group" aria-label={`${name} size and alignment`}>
      <label className="check">
        <input
          type="checkbox"
          checked={format.autoSize}
          onChange={(e) =>
            onChange({ ...format, autoSize: e.target.checked, fontSize: e.target.checked ? undefined : (maxSize ?? undefined) })
          }
        />
        Auto size
      </label>
      <label className="size-field">
        <input
          inputMode="decimal"
          value={draft}
          disabled={format.autoSize}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key !== "Enter") return;
            e.preventDefault();
            commit();
          }}
          aria-label={`${name} font size in mm`}
          title={maxSize ? `At most ${maxSize.toFixed(1)} mm fits` : undefined}
        />
        mm
      </label>
      <div className="align-group">
        <Segmented label="Horizontal alignment" options={H_OPTIONS} value={format.hAlign} onChange={(hAlign) => onChange({ ...format, hAlign })} />
        <Segmented label="Vertical alignment" options={V_OPTIONS} value={format.vAlign} onChange={(vAlign) => onChange({ ...format, vAlign })} />
      </div>
    </div>
  );
}
