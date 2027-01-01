import { useEffect, useMemo, useRef, useState } from "react";
import type { LabelFormat } from "../services/export";
import { isPersistent } from "../services/host";
import { iconNameFromFile, loadCustomIcons, saveCustomIcons } from "../services/iconStore";
import { CLIPART_IMAGES, resolveImage, SCREW_IMAGES, SHANK_IMAGES } from "../services/imageRegistry";
import { DEFAULT_TEXT_FORMAT, labelWidthMm } from "../services/labelLayout";
import type { ImageAsset, LabelInput, TextFormat } from "../types/label";
import { IconGallery } from "./IconGallery";
import { LabelPreview } from "./LabelPreview";
import { Segmented } from "./Segmented";
import { TextFormatControls } from "./TextFormatControls";
import { useLabelGraphics } from "./useLabelGraphics";

type Target = "symbol" | "line1" | "line2";

const TARGETS: { value: Target; label: string }[] = [
  { value: "symbol", label: "Left of text" },
  { value: "line1", label: "In line 1" },
  { value: "line2", label: "In line 2" },
];

const WIDTHS = ([1, 2, 3] as const).map((w) => ({
  value: w,
  label: `${w}×`,
  title: `${w}× wide, ${labelWidthMm(w).toFixed(1)} mm`,
}));

// Screws that have a variant with a partially unthreaded shank
const SHANK_VARIANTS = new Map(SHANK_IMAGES.map((i) => [i.id.replace(/-shank$/, ""), i]));

const toPlainText = (s: string) => s.replace(/\$\{([^}]*)\}/g, "$1");

interface LabelFormProps {
  onGenerate: (input: LabelInput, format: LabelFormat) => Promise<void>;
  onAddToBatch: (input: LabelInput) => void;
}

export function LabelForm({ onGenerate, onAddToBatch }: LabelFormProps) {
  const [line1, setLine1] = useState("M3x10");
  const [line2, setLine2] = useState("Screw");
  const [line1Format, setLine1Format] = useState<TextFormat>(DEFAULT_TEXT_FORMAT);
  const [line2Format, setLine2Format] = useState<TextFormat>(DEFAULT_TEXT_FORMAT);
  const [symbols, setSymbols] = useState<string[]>(["Torx"]);
  const [severalSymbols, setSeveralSymbols] = useState(false);
  const [labelWidth, setLabelWidth] = useState<1 | 2 | 3>(1);
  const [target, setTarget] = useState<Target>("symbol");
  const [unthreadedShank, setUnthreadedShank] = useState(false);
  const [customIcons, setCustomIcons] = useState(loadCustomIcons);
  const [importError, setImportError] = useState("");
  const [loading, setLoading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const line1Ref = useRef<HTMLInputElement>(null);
  const line2Ref = useRef<HTMLInputElement>(null);

  const label = useMemo<LabelInput>(() => {
    const inline = [...`${line1} ${line2}`.matchAll(/\$\{([^}]*)\}/g)].map((m) => m[1]);
    const used = new Set([...symbols, ...inline].flatMap((name) => resolveImage(name, customIcons) ?? []));
    return {
      title: toPlainText([line1, line2].filter(Boolean).join(" ")),
      line1,
      line2,
      line1Format,
      line2Format,
      symbols,
      labelWidth,
      icons: [...used],
    };
  }, [line1, line2, line1Format, line2Format, symbols, labelWidth, customIcons]);
  const { graphics } = useLabelGraphics(label);

  const generate = async (format: LabelFormat) => {
    setLoading(true);
    try {
      await onGenerate(label, format);
    } finally {
      setLoading(false);
    }
  };

  // Every button that uses the label goes through the form's validation
  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const action = ((event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null)?.value;
    if (action === "batch") onAddToBatch(label);
    else void generate(action === "png" ? "png" : "stl");
  };

  const handlePick = ({ name }: ImageAsset) => {
    if (target === "symbol") {
      setSymbols((cur) => {
        if (cur.includes(name)) return cur.filter((s) => s !== name);
        return severalSymbols ? [...cur, name] : [name];
      });
      return;
    }
    // Insert where the cursor was last in that line
    const [input, value, setValue] =
      target === "line1" ? [line1Ref.current, line1, setLine1] : [line2Ref.current, line2, setLine2];
    const at = input?.selectionStart ?? value.length;
    const end = input?.selectionEnd ?? at;
    const before = value.slice(0, at);
    const inserted = `${before && !before.endsWith(" ") ? " " : ""}\${${name}}`;
    setValue(before + inserted + value.slice(end));
    requestAnimationFrame(() => {
      input?.focus({ preventScroll: true }); // the preview shows the result
      input?.setSelectionRange(at + inserted.length, at + inserted.length);
    });
  };

  const updateCustomIcons = (next: ImageAsset[]) => {
    setCustomIcons(next);
    setImportError(saveCustomIcons(next) ? "" : "Your browser did not save the icons; they are gone after a reload.");
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (files.length === 0) return;
    const next = [...customIcons];
    const errors: string[] = [];
    try {
      const { convertSvg } = await import("../services/iconImport");
      for (const file of files) {
        try {
          const id = `custom-${Date.now()}-${next.length}`;
          next.push({ id, name: iconNameFromFile(file.name, next), ...convertSvg(await file.text()) });
        } catch (err) {
          errors.push(`${file.name}: ${err instanceof Error ? err.message : "could not be read."}`);
        }
      }
    } catch {
      errors.push("The importer could not be loaded. Please try again.");
    }
    if (next.length > customIcons.length) updateCustomIcons(next);
    if (errors.length) setImportError(errors.join(" "));
  };

  const handleRemoveIcon = ({ id, name }: ImageAsset) => {
    updateCustomIcons(customIcons.filter((i) => i.id !== id));
    setSymbols((cur) => cur.filter((s) => s !== name));
  };

  const screws = unthreadedShank ? SCREW_IMAGES.map((i) => SHANK_VARIANTS.get(i.id) ?? i) : SCREW_IMAGES;
  const selected = target === "symbol" ? symbols : [];

  return (
    <form onSubmit={handleSubmit}>
      <section className="stage">
        <LabelPreview label={label} />
        <div className="stage-bar">
          <div className="stage-width">
            <span className="spec">Width</span>
            <Segmented label="Label width" options={WIDTHS} value={labelWidth} onChange={setLabelWidth} />
          </div>
          <div className="actions">
            <button type="submit" value="batch" className="btn btn-ghost">
              Add to print sheet
            </button>
            <button type="submit" value="png" className="btn btn-ghost" disabled={loading} title="True-size image for label printers">
              PNG
            </button>
            <button type="submit" value="stl" className="btn btn-solid" disabled={loading}>
              Download STL
            </button>
          </div>
        </div>
      </section>

      <div className="editor">
        <div className="editor-text">
          <label className="field">
            Line 1
            <input ref={line1Ref} value={line1} onChange={(e) => setLine1(e.target.value)} required />
          </label>
          <TextFormatControls
            name="Line 1"
            format={line1Format}
            onChange={setLine1Format}
            maxSize={graphics?.maxFontSize.line1}
          />
          <label className="field">
            Line 2
            <input ref={line2Ref} value={line2} onChange={(e) => setLine2(e.target.value)} />
          </label>
          <TextFormatControls
            name="Line 2"
            format={line2Format}
            onChange={setLine2Format}
            maxSize={graphics?.maxFontSize.line2}
          />
          {graphics?.warnings.map((w) => (
            <p key={w} className="notice" role="status">
              {w}
            </p>
          ))}
          <dl className="print-settings">
            <div>
              <dt>Layer height</dt>
              <dd>0.2 mm</dd>
            </div>
            <div>
              <dt>Colour change</dt>
              <dd>Layer 3</dd>
            </div>
            <div>
              <dt>Wall generator</dt>
              <dd>Arachne</dd>
            </div>
          </dl>
        </div>

        <div className="editor-icons">
          <div className="icon-target">
            <span className="field-label">Place icon</span>
            <Segmented label="Place icon" options={TARGETS} value={target} onChange={setTarget} />
            {target === "symbol" ? (
              <label className="check">
                <input
                  type="checkbox"
                  checked={severalSymbols}
                  onChange={(e) => {
                    setSeveralSymbols(e.target.checked);
                    if (!e.target.checked) setSymbols((cur) => cur.slice(0, 1));
                  }}
                />
                Allow several
              </label>
            ) : (
              <span className="hint">Goes in at the cursor, as {"${Name}"}</span>
            )}
          </div>

          <IconGallery title="Top views and drives" images={CLIPART_IMAGES} selected={selected} onPick={handlePick}>
            {target === "symbol" ? (
              <div className="chart-cell">
                <button type="button" aria-pressed={symbols.length === 0} onClick={() => setSymbols([])}>
                  <span className="chart-none" aria-hidden="true" />
                  <span>None</span>
                </button>
              </div>
            ) : null}
          </IconGallery>
          <IconGallery
            title="Side views"
            images={screws}
            selected={selected}
            onPick={handlePick}
            aside={
              <label className="check">
                <input type="checkbox" checked={unthreadedShank} onChange={(e) => setUnthreadedShank(e.target.checked)} />
                Partially unthreaded shank
              </label>
            }
          />
          {customIcons.length > 0 ? (
            <IconGallery title="Your icons" images={customIcons} selected={selected} onPick={handlePick} onRemove={handleRemoveIcon} />
          ) : null}
          <p className="import-line">
            <button type="button" className="text-button" onClick={() => fileRef.current?.click()}>
              Import your own SVG icons
            </button>
            <span className="hint">{isPersistent() ? "They stay in this browser." : "They stay until you reload the page."}</span>
          </p>
          <input ref={fileRef} type="file" accept=".svg,image/svg+xml" multiple hidden onChange={handleImport} />
          {importError ? <p className="error">{importError}</p> : null}
        </div>
      </div>
    </form>
  );
}
