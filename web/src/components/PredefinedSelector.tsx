import { useMemo, useState } from "react";
import type { LabelCategory, PredefinedLabel } from "../types/label";
import { LabelPreview } from "./LabelPreview";

const CATEGORIES: { id: LabelCategory; title: string }[] = [
  { id: "fasteners", title: "Screws, nuts and washers" },
  { id: "inserts", title: "Heat-set inserts" },
];

/** "M3x10 Screw" → "x10", "M3 Hex Nut" → "Hex Nut": the row already names the size. */
function shortTitle(label: PredefinedLabel): string {
  return label.title.slice(label.size.length).replace(/ (Screw|Insert)$/, "").trim();
}

interface PredefinedSelectorProps {
  labels: PredefinedLabel[];
  onGenerate: (selected: PredefinedLabel[]) => Promise<void>;
  onAddToBatch: (selected: PredefinedLabel[]) => void;
}

export function PredefinedSelector({ labels, onGenerate, onAddToBatch }: PredefinedSelectorProps) {
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const [shownId, setShownId] = useState("m3x10-socket");
  const [useWrenchSize, setUseWrenchSize] = useState(false);
  const [useImageLine2, setUseImageLine2] = useState(false);
  const [loading, setLoading] = useState(false);

  // category → size → labels, in catalog order
  const grouped = useMemo(() => {
    const map = new Map<LabelCategory, Map<string, PredefinedLabel[]>>();
    for (const label of labels) {
      const sizes = map.get(label.category) ?? new Map<string, PredefinedLabel[]>();
      map.set(label.category, sizes);
      sizes.set(label.size, [...(sizes.get(label.size) ?? []), label]);
    }
    return map;
  }, [labels]);

  const applyOptions = (item: PredefinedLabel): PredefinedLabel => ({
    ...item,
    ...(useWrenchSize && item.wrenchSize ? { iconText: item.wrenchSize, iconSvg: "" } : {}),
    line2Svg: useImageLine2 ? item.line2Svg : undefined,
  });

  const shown = labels.find((l) => l.id === shownId) ?? labels[0];
  const preview = useMemo(() => shown && applyOptions(shown), [shown, useWrenchSize, useImageLine2]);
  const selectedLabels = labels.filter((l) => selected.has(l.id!));
  const count = selectedLabels.length;

  const toggle = (items: PredefinedLabel[], on: boolean) => {
    const next = new Set(selected);
    for (const { id } of items) on ? next.add(id!) : next.delete(id!);
    setSelected(next);
    if (on) setShownId(items[0].id!);
  };

  const download = async () => {
    setLoading(true);
    try {
      await onGenerate(selectedLabels.map(applyOptions));
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <section className="stage">
        {preview ? <LabelPreview label={preview} /> : null}
        <div className="stage-bar">
          <p className="stage-count">{count === 0 ? "No labels selected" : `${count} ${count === 1 ? "label" : "labels"} selected`}</p>
          <div className="actions">
            <button type="button" className="btn btn-ghost" disabled={count === 0} onClick={() => onAddToBatch(selectedLabels.map(applyOptions))}>
              Add to print sheet
            </button>
            <button type="button" className="btn btn-solid" disabled={loading || count === 0} onClick={download}>
              {count > 1 ? `Download ${count} STLs` : "Download STL"}
            </button>
          </div>
        </div>
      </section>

      <div className="catalog-options">
        <label className="check">
          <input type="checkbox" checked={useWrenchSize} onChange={(e) => setUseWrenchSize(e.target.checked)} />
          Show the Torx size instead of the symbol
        </label>
        <label className="check">
          <input type="checkbox" checked={useImageLine2} onChange={(e) => setUseImageLine2(e.target.checked)} />
          Draw the screw instead of writing “Screw”
        </label>
      </div>

      {CATEGORIES.map(({ id, title }) => {
        const sizes = grouped.get(id);
        if (!sizes) return null;
        const all = [...sizes.values()].flat();
        const allOn = all.every((l) => selected.has(l.id!));
        return (
          <section key={id} className="catalog" aria-label={title}>
            <div className="chart-head">
              <h3>{title}</h3>
              <button type="button" className="text-button" onClick={() => toggle(all, !allOn)}>
                {allOn ? "Clear" : `Select all ${all.length}`}
              </button>
            </div>
            {[...sizes].map(([size, items]) => {
              const on = items.filter((l) => selected.has(l.id!)).length;
              return (
                <div key={size} className="catalog-row" role="group" aria-label={size}>
                  <label className="check catalog-size">
                    <input
                      type="checkbox"
                      checked={on === items.length}
                      ref={(el) => {
                        if (el) el.indeterminate = on > 0 && on < items.length;
                      }}
                      onChange={() => toggle(items, on < items.length)}
                    />
                    {size}
                  </label>
                  <div className="catalog-items">
                    {items.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        aria-pressed={selected.has(item.id!)}
                        aria-label={item.title}
                        onClick={() => toggle([item], !selected.has(item.id!))}
                      >
                        {shortTitle(item)}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </section>
        );
      })}
    </>
  );
}
