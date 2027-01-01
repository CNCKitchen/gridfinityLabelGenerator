import { useMemo } from "react";
import { LABEL_HEIGHT, labelWidthMm } from "../services/labelLayout";
import { polyToSvgPath } from "../services/polys";
import type { LabelInput } from "../types/label";
import { useLabelGraphics } from "./useLabelGraphics";

// Label outline extracted from label.svg (Inkscape DXF export, 96 dpi).
// OUTLINE_TRANSFORM maps its px to label mm with Y down.
const PX_TO_MM = 0.264583;
const OUTLINE_TRANSFORM = `scale(${PX_TO_MM}) translate(137.19, -1120.59)`;

// Room around the label for the dimension lines, in mm
const PAD = { left: 7, top: 1, right: 7, bottom: 4.5 };

/**
 * The bare label from above. Rim and side tabs are raised like the text, so
 * they print in the contrast colour. `dx` moves the right half, in outline px.
 */
function LabelBody({ dx }: { dx: number }) {
  return (
    <g transform={OUTLINE_TRANSFORM}>
      <path
        className="label-raised"
        d={`M ${5.669669 + dx},1131.5528 H ${1.889764 + dx} v -7.5591 a 3.401575,3.401575 0 0 0 -3.401575,-3.4016 H -130.01575 a 3.401575,3.401575 0 0 0 -3.40157,3.4016 v 7.5591 h -3.77991 v 21.5433 h 3.77991 v 7.559 a 3.401575,3.401575 0 0 0 3.40157,3.4016 H ${-1.511811 + dx} a 3.401575,3.401575 0 0 0 3.401575,-3.4016 v -7.559 h 3.779905 z`}
      />
      <path
        className="label-base"
        d={`m -130.01575,1122.4819 a 1.511811,1.511811 0 0 0 -1.51181,1.5118 v 10.7128 a 3.779528,3.779528 0 0 0 2.09974,3.3858 4.724409,4.724409 0 0 1 0,8.4643 3.779528,3.779528 0 0 0 -2.09974,3.3857 v 10.7128 a 1.511811,1.511811 0 0 0 1.51181,1.5118 H ${-1.511811 + dx} A 1.511811,1.511811 0 0 0 ${dx},1160.6551 v -10.7128 a 3.779528,3.779528 0 0 0 -2.099738,-3.3857 4.724409,4.724409 0 0 1 0,-8.4643 A 3.779528,3.779528 0 0 0 ${dx},1134.7065 v -10.7128 a 1.511811,1.511811 0 0 0 -1.511811,-1.5118 z`}
      />
      <circle className="label-base" cx="-131.52756" cy="1142.3244" r="2.834646" />
      <circle className="label-base" cx={dx} cy="1142.3244" r="2.834646" />
    </g>
  );
}

function Dimensions({ width }: { width: number }) {
  const y = LABEL_HEIGHT + 2;
  const x = width + 2;
  return (
    <g className={width > labelWidthMm(1) ? "dimensions dimensions-wide" : "dimensions"}>
      <path d={`M0 ${LABEL_HEIGHT + 0.6}V${y + 0.6}M${width} ${LABEL_HEIGHT + 0.6}V${y + 0.6}M0 ${y}H${width}`} />
      <path d={`M${width + 0.6} 0H${x + 0.6}M${width + 0.6} ${LABEL_HEIGHT}H${x + 0.6}M${x} 0V${LABEL_HEIGHT}`} />
      <text x={width / 2} y={y + 0.6} textAnchor="middle" dominantBaseline="hanging">
        {width.toFixed(1)} mm
      </text>
      <text transform={`translate(${x + 0.8} ${LABEL_HEIGHT / 2}) rotate(-90)`} textAnchor="middle" dominantBaseline="hanging">
        {LABEL_HEIGHT} mm
      </text>
    </g>
  );
}

export function LabelPreview({ label }: { label: LabelInput }) {
  const { graphics, error } = useLabelGraphics(label);
  const width = graphics?.width ?? labelWidthMm(1);
  const paths = useMemo(() => graphics?.polys.map((p) => polyToSvgPath(p, LABEL_HEIGHT)) ?? [], [graphics]);

  return (
    <>
      <svg
        className="preview-svg"
        viewBox={`${-PAD.left} ${-PAD.top} ${width + PAD.left + PAD.right} ${LABEL_HEIGHT + PAD.top + PAD.bottom}`}
        role="img"
        aria-label={`Preview of ${label.title}`}
      >
        <LabelBody dx={(width - labelWidthMm(1)) / PX_TO_MM} />
        <g className="label-raised" fillRule="evenodd">
          {paths.map((d, i) => (
            <path key={i} d={d} />
          ))}
        </g>
        <Dimensions width={width} />
      </svg>
      {error ? <p className="error">{error}</p> : null}
    </>
  );
}
