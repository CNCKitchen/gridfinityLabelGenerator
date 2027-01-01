import { memo, useEffect, useState } from "react";
import type { Bed } from "../services/batchStore";
import { composeLabel, LABEL_HEIGHT, labelWidthMm } from "../services/labelLayout";
import type { Placement } from "../services/platePacking";
import { polyToSvgPath } from "../services/polys";
import type { LabelInput } from "../types/label";

// The same label object is drawn on every plate and in every copy
const artwork = new WeakMap<LabelInput, Promise<string>>();

function loadArtwork(label: LabelInput): Promise<string> {
  let path = artwork.get(label);
  if (!path) {
    path = composeLabel(label).then(({ polys }) => polys.map((p) => polyToSvgPath(p, LABEL_HEIGHT)).join(""));
    artwork.set(label, path);
  }
  return path;
}

const PlacedLabel = memo(function PlacedLabel({ label, x, y }: { label: LabelInput; x: number; y: number }) {
  const [path, setPath] = useState("");
  useEffect(() => {
    let alive = true;
    loadArtwork(label).then((d) => alive && setPath(d), () => undefined);
    return () => {
      alive = false;
    };
  }, [label]);
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect className="plate-label" width={labelWidthMm(label.labelWidth ?? 1)} height={LABEL_HEIGHT} rx="0.9" />
      <path className="label-raised" fillRule="evenodd" d={path} />
    </g>
  );
});

/** A print bed from above with its labels, to scale. */
export function PlateView({ bed, items, title }: { bed: Bed; items: Placement<LabelInput>[]; title: string }) {
  return (
    <figure className="plate">
      <svg viewBox={`0 0 ${bed.width} ${bed.depth}`} role="img" aria-label={title}>
        {items.map(({ item, x, y }, i) => (
          <PlacedLabel key={i} label={item} x={x} y={bed.depth - y - LABEL_HEIGHT} />
        ))}
      </svg>
      <figcaption>{title}</figcaption>
    </figure>
  );
}
