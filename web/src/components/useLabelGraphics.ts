import { useEffect, useState } from "react";
import { composeLabel, type LabelGraphics } from "../services/labelLayout";
import type { LabelInput } from "../types/label";

/** The laid-out label; keeps the previous result until the next one is ready. */
export function useLabelGraphics(label: LabelInput | null): { graphics: LabelGraphics | null; error: string } {
  const [state, setState] = useState<{ graphics: LabelGraphics | null; error: string }>({ graphics: null, error: "" });
  useEffect(() => {
    if (!label) return;
    let alive = true;
    composeLabel(label).then(
      (graphics) => alive && setState({ graphics, error: "" }),
      (err) => alive && setState({ graphics: null, error: err instanceof Error ? err.message : "Preview failed" })
    );
    return () => {
      alive = false;
    };
  }, [label]);
  return state;
}
