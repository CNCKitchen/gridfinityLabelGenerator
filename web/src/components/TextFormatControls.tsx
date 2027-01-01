import { useEffect, useState } from "react";
import type { TextFormat } from "../types/label";

const H_OPTIONS = [
  { value: "left", label: "Left" },
  { value: "center", label: "Center" },
  { value: "right", label: "Right" },
] as const;

const V_OPTIONS = [
  { value: "top", label: "Top" },
  { value: "center", label: "Middle" },
  { value: "bottom", label: "Bottom" },
] as const;

const MIN_SIZE = 1.2;

interface AlignToggleProps<T extends string> {
  name: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}

function AlignToggle<T extends string>({ name, options, value, onChange }: AlignToggleProps<T>) {
  return (
    <div className="mode-toggle" role="group" aria-label={name}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          className={value === o.value ? "active" : ""}
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

interface TextFormatControlsProps {
  label: string;
  format: TextFormat;
  onChange: (format: TextFormat) => void;
  /** Largest size (mm) that fits the line. */
  maxSize?: number | null;
}

export function TextFormatControls({ label, format, onChange, maxSize }: TextFormatControlsProps) {
  // While typing, the field may hold something that isn't a usable size yet
  const [draft, setDraft] = useState("");
  useEffect(() => setDraft(format.fontSize?.toFixed(1) ?? ""), [format.fontSize]);

  const commit = () => {
    const size = Number(draft);
    if (!draft || !Number.isFinite(size)) {
      setDraft(format.fontSize?.toFixed(1) ?? "");
      return;
    }
    const fontSize = Math.round(Math.max(MIN_SIZE, Math.min(maxSize ?? size, size)) * 10) / 10;
    setDraft(fontSize.toFixed(1));
    onChange({ ...format, fontSize });
  };

  return (
    <details className="format-controls">
      <summary>{label}</summary>
      <div className="field-row">
        <label className="list-item">
          <input
            type="checkbox"
            checked={format.autoSize}
            onChange={(e) =>
              onChange({ ...format, autoSize: e.target.checked, fontSize: e.target.checked ? undefined : (maxSize ?? undefined) })
            }
          />
          <span>Automatic size</span>
        </label>
        {format.autoSize ? null : (
          <label className="list-item">
            <input
              className="size-input"
              type="number"
              min={MIN_SIZE}
              max={maxSize ?? undefined}
              step="any"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onBlur={commit}
              onKeyDown={(e) => {
                if (e.key !== "Enter") return;
                e.preventDefault();
                commit();
              }}
              aria-label="Font size in mm"
            />
            <span>mm{maxSize ? ` (max. ${maxSize.toFixed(1)})` : ""}</span>
          </label>
        )}
      </div>
      <div className="field-row">
        <AlignToggle
          name="Horizontal alignment"
          options={H_OPTIONS}
          value={format.hAlign}
          onChange={(hAlign) => onChange({ ...format, hAlign })}
        />
        <AlignToggle
          name="Vertical alignment"
          options={V_OPTIONS}
          value={format.vAlign}
          onChange={(vAlign) => onChange({ ...format, vAlign })}
        />
      </div>
    </details>
  );
}
