import { useMemo, useState } from "react";
import type { BatchItem, Bed } from "../services/batchStore";
import type { LabelFormat } from "../services/export";
import { storageNote } from "../services/host";
import { packPlates } from "../services/platePacking";
import { PlateView } from "./PlateView";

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

interface PrintSheetProps {
  items: BatchItem[];
  onChange: (items: BatchItem[]) => void;
  bed: Bed;
  onBedChange: (bed: Bed) => void;
  onExportPlates: () => Promise<void>;
  onExportLabels: (format: LabelFormat) => Promise<void>;
}

export function PrintSheet({ items, onChange, bed, onBedChange, onExportPlates, onExportLabels }: PrintSheetProps) {
  const [loading, setLoading] = useState(false);
  const preset = BEDS.find((b) => b.width === bed.width && b.depth === bed.depth);
  const [customBed, setCustomBed] = useState(!preset);

  const plates = useMemo(
    () => packPlates(items.flatMap((i) => Array<BatchItem["label"]>(i.count).fill(i.label)), bed),
    [items, bed]
  );
  const total = items.reduce((n, i) => n + i.count, 0);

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
    <section className="sheet" id="print-sheet">
      <div className="section-head">
        <h2>Print sheet</h2>
        {items.length > 0 ? (
          <>
            <p>{storageNote()}</p>
            <button type="button" className="text-button" onClick={() => onChange([])}>
              Clear the sheet
            </button>
          </>
        ) : (
          <p>Add labels to print them all in one go. They are arranged on your print bed here.</p>
        )}
      </div>
      {items.length > 0 ? (
        <div className="sheet-body">
          <div className="plates">
            {plates ? (
              plates.map((plate, i) => (
                <PlateView
                  key={i}
                  bed={bed}
                  items={plate}
                  title={plates.length > 1 ? `Plate ${i + 1} of ${plates.length}` : `${bed.width} × ${bed.depth} mm`}
                />
              ))
            ) : (
              <p className="notice">This bed is too small for the widest label.</p>
            )}
          </div>

          <div className="sheet-side">
            <label className="field">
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
                <option value="custom">Other size</option>
              </select>
            </label>
            {customBed ? (
              <div className="bed-size">
                {(["width", "depth"] as const).map((side) => (
                  <label key={side} className="field">
                    {side === "width" ? "Width (mm)" : "Depth (mm)"}
                    <input
                      type="number"
                      min={50}
                      max={1000}
                      value={bed[side] || ""}
                      onChange={(e) => onBedChange({ ...bed, [side]: Math.min(1000, e.target.valueAsNumber || 0) })}
                    />
                  </label>
                ))}
              </div>
            ) : null}

            <div className="sheet-actions">
              <button type="button" className="btn btn-solid" disabled={loading || !plates} onClick={() => run(onExportPlates)}>
                {plates && plates.length > 1 ? `Download ${plates.length} plates` : "Download plate"}
              </button>
              <p className="hint">
                Or as single files:{" "}
                <button type="button" className="text-button" disabled={loading} onClick={() => run(() => onExportLabels("stl"))}>
                  STLs
                </button>{" "}
                <button type="button" className="text-button" disabled={loading} onClick={() => run(() => onExportLabels("png"))}>
                  PNGs
                </button>
              </p>
            </div>

            <div className="chart-head">
              <h3>
                {total} {total === 1 ? "label" : "labels"}
              </h3>
              <span className="hint">Copies</span>
            </div>
            <ul className="sheet-list">
              {items.map((i) => (
                <li key={i.key}>
                  <span>
                    {i.label.title}
                    {(i.label.labelWidth ?? 1) > 1 ? <small> {i.label.labelWidth}× wide</small> : null}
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
                    className="row-remove"
                    onClick={() => onChange(items.filter((other) => other.key !== i.key))}
                    aria-label={`Remove ${i.label.title}`}
                    title="Remove"
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : null}
    </section>
  );
}
