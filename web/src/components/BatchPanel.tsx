import { useState } from "react";
import type { BatchItem, Bed } from "../services/batchStore";
import type { LabelFormat } from "../services/export";
import { packPlates } from "../services/platePacking";

const BEDS: (Bed & { name: string })[] = [
  { name: "Bambu Lab X1 / P1 / A1", width: 256, depth: 256 },
  { name: "Bambu Lab A1 mini / Prusa MINI", width: 180, depth: 180 },
  { name: "Prusa MK3 / MK4", width: 250, depth: 210 },
  { name: "Prusa CORE One", width: 250, depth: 220 },
  { name: "Prusa XL", width: 360, depth: 360 },
  { name: "Creality Ender 3 / K1", width: 220, depth: 220 },
  { name: "Voron / RatRig 300", width: 300, depth: 300 },
  { name: "Voron 350", width: 350, depth: 350 },
];

interface BatchPanelProps {
  items: BatchItem[];
  onChange: (items: BatchItem[]) => void;
  bed: Bed;
  onBedChange: (bed: Bed) => void;
  onExportPlates: () => Promise<void>;
  onExportLabels: (format: LabelFormat) => Promise<void>;
}

export function BatchPanel({ items, onChange, bed, onBedChange, onExportPlates, onExportLabels }: BatchPanelProps) {
  const [loading, setLoading] = useState(false);
  const preset = BEDS.find((b) => b.width === bed.width && b.depth === bed.depth);
  const [customBed, setCustomBed] = useState(!preset);

  const labels = items.flatMap((i) => Array<BatchItem["label"]>(i.count).fill(i.label));
  const plates = packPlates(labels, bed);

  const run = async (action: () => Promise<void>) => {
    setLoading(true);
    try {
      await action();
    } finally {
      setLoading(false);
    }
  };
  const setCount = (key: string, count: number) =>
    onChange(items.map((i) => (i.key === key ? { ...i, count: Math.max(1, Math.min(99, Math.round(count) || 1)) } : i)));

  return (
    <section className="panel batch-panel">
      <div className="field-row">
        <h2>Batch</h2>
        {items.length > 0 ? (
          <button type="button" className="secondary" onClick={() => onChange([])}>
            Clear all
          </button>
        ) : null}
      </div>
      {items.length === 0 ? (
        <p className="hint">Use “Add to batch” to collect labels here and print them all at once.</p>
      ) : (
        <>
          <ul className="batch-list">
            {items.map((i) => (
              <li key={i.key}>
                <span className="batch-title">
                  {i.label.title}
                  {(i.label.labelWidth ?? 1) > 1 ? <span className="batch-width">{i.label.labelWidth}×</span> : null}
                </span>
                <input
                  type="number"
                  min={1}
                  max={99}
                  value={i.count}
                  onChange={(e) => setCount(i.key, e.target.valueAsNumber)}
                  aria-label={`Copies of ${i.label.title}`}
                />
                <button
                  type="button"
                  className="symbol-remove"
                  onClick={() => onChange(items.filter((other) => other.key !== i.key))}
                  aria-label={`Remove ${i.label.title}`}
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
          <div className="bed-row">
            <label>
              Print bed
              <select
                value={customBed || !preset ? "custom" : preset.name}
                onChange={(e) => {
                  const next = BEDS.find((b) => b.name === e.target.value);
                  setCustomBed(!next);
                  if (next) onBedChange({ width: next.width, depth: next.depth });
                }}
              >
                {BEDS.map((b) => (
                  <option key={b.name} value={b.name}>
                    {b.name} ({b.width} × {b.depth} mm)
                  </option>
                ))}
                <option value="custom">Custom size…</option>
              </select>
            </label>
            {customBed
              ? (["width", "depth"] as const).map((side) => (
                  <label key={side}>
                    {side === "width" ? "Width (mm)" : "Depth (mm)"}
                    <input
                      type="number"
                      min={50}
                      max={1000}
                      value={bed[side] || ""}
                      onChange={(e) => onBedChange({ ...bed, [side]: Math.min(1000, e.target.valueAsNumber || 0) })}
                    />
                  </label>
                ))
              : null}
          </div>
          <p className={plates ? "hint" : "error"}>
            {plates
              ? `${labels.length} ${labels.length === 1 ? "label" : "labels"} on ${plates.length} ${plates.length === 1 ? "plate" : "plates"}`
              : "This bed is too small for the widest label."}
          </p>
          <div className="button-row">
            <button type="button" disabled={loading || !plates} onClick={() => run(onExportPlates)}>
              {loading ? "Generating..." : plates && plates.length > 1 ? `Download ${plates.length} plates (ZIP)` : "Download plate (STL)"}
            </button>
            <button type="button" className="secondary" disabled={loading} onClick={() => run(() => onExportLabels("stl"))}>
              Separate STLs
            </button>
            <button type="button" className="secondary" disabled={loading} onClick={() => run(() => onExportLabels("png"))}>
              Separate PNGs
            </button>
          </div>
        </>
      )}
    </section>
  );
}
