import { useMemo } from "react";
import { LABEL_HEIGHT, labelWidthMm } from "../services/labelLayout";
import { polyToSvgPath } from "../services/polys";
import type { LabelInput } from "../types/label";
import { useLabelGraphics } from "./useLabelGraphics";

// Label outline extracted from label.svg (Inkscape DXF export, 96 dpi).
// OUTLINE_TRANSFORM maps its px to label mm with Y down.
const PX_TO_MM = 0.264583;
const OUTLINE_TRANSFORM = `scale(${PX_TO_MM}) translate(137.19, -1120.59)`;
const MARGIN = 1; // mm around the label so the outline stroke isn't clipped

/** `dx` moves everything right of the label's middle, in outline px. */
function LabelOutline({ dx }: { dx: number }) {
  return (
    <g transform={OUTLINE_TRANSFORM} strokeLinecap="round" strokeLinejoin="round" stroke="#475569" strokeWidth="1.89">
      {/* Outer body (main rectangle + side tabs) */}
      <path
        d={`M ${5.669669 + dx},1131.5528 H ${1.889764 + dx} v -7.5591 a 3.401575,3.401575 0 0 0 -3.401575,-3.4016 H -130.01575 a 3.401575,3.401575 0 0 0 -3.40157,3.4016 v 7.5591 h -3.77991 v 21.5433 h 3.77991 v 7.559 a 3.401575,3.401575 0 0 0 3.40157,3.4016 H ${-1.511811 + dx} a 3.401575,3.401575 0 0 0 3.401575,-3.4016 v -7.559 h 3.779905 z`}
        fill="#1e293b"
      />
      {/* Inner printed area */}
      <path
        d={`m -130.01575,1122.4819 a 1.511811,1.511811 0 0 0 -1.51181,1.5118 v 10.7128 a 3.779528,3.779528 0 0 0 2.09974,3.3858 4.724409,4.724409 0 0 1 0,8.4643 3.779528,3.779528 0 0 0 -2.09974,3.3857 v 10.7128 a 1.511811,1.511811 0 0 0 1.51181,1.5118 H ${-1.511811 + dx} A 1.511811,1.511811 0 0 0 ${dx},1160.6551 v -10.7128 a 3.779528,3.779528 0 0 0 -2.099738,-3.3857 4.724409,4.724409 0 0 1 0,-8.4643 A 3.779528,3.779528 0 0 0 ${dx},1134.7065 v -10.7128 a 1.511811,1.511811 0 0 0 -1.511811,-1.5118 z`}
        fill="#0f172a"
        stroke="none"
      />
      {/* Mounting pins */}
      <circle cx="-131.52756" cy="1142.3244" r="2.834646" fill="none" />
      <circle cx={dx} cy="1142.3244" r="2.834646" fill="none" />
    </g>
  );
}

export function LabelPreview({ label }: { label: LabelInput | null }) {
  const { graphics, error } = useLabelGraphics(label);
  const width = graphics?.width ?? labelWidthMm(1);
  const paths = useMemo(() => graphics?.polys.map((p) => polyToSvgPath(p, LABEL_HEIGHT)) ?? [], [graphics]);

  return (
    <>
      <svg
        className="preview-svg"
        viewBox={`${-MARGIN} ${-MARGIN} ${width + 2 * MARGIN} ${LABEL_HEIGHT + 2 * MARGIN}`}
        role="img"
        aria-label={label ? `Preview of ${label.title}` : "Label preview"}
      >
        <LabelOutline dx={(width - labelWidthMm(1)) / PX_TO_MM} />
        <g fill="#e2e8f0" fillRule="evenodd">
          {paths.map((d, i) => (
            <path key={i} d={d} />
          ))}
        </g>
      </svg>
      {error ? <p className="error">{error}</p> : null}
    </>
  );
}
