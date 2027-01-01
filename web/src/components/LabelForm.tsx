import { useEffect, useMemo, useRef, useState } from "react";
import type { LabelFormat } from "../services/export";
import { iconNameFromFile, loadCustomIcons, saveCustomIcons } from "../services/iconStore";
import { CLIPART_IMAGES, resolveImage, SCREW_IMAGES, SHANK_IMAGES } from "../services/imageRegistry";
import { DEFAULT_TEXT_FORMAT } from "../services/labelLayout";
import type { ImageAsset, LabelInput, TextFormat } from "../types/label";
import { IconGallery } from "./IconGallery";
import { TextFormatControls } from "./TextFormatControls";
import { useLabelGraphics } from "./useLabelGraphics";

type Target = "symbol" | "line1" | "line2";

const TARGETS: { id: Target; label: string }[] = [
  { id: "symbol", label: "Symbol" },
  { id: "line1", label: "Line 1" },
  { id: "line2", label: "Line 2" },
];

// Screws that have a variant with a partially unthreaded shank
const SHANK_VARIANTS = new Map(SHANK_IMAGES.map((i) => [i.id.replace(/-shank$/, ""), i]));

const toPlainText = (s: string) => s.replace(/\$\{([^}]*)\}/g, "$1");

interface LabelFormProps {
  onGenerate: (input: LabelInput, format: LabelFormat) => Promise<void>;
  onAddToBatch: (input: LabelInput) => void;
  onPreviewChange?: (label: LabelInput) => void;
  isActive?: boolean;
  onActivate?: () => void;
}

export function LabelForm({ onGenerate, onAddToBatch, onPreviewChange, isActive, onActivate }: LabelFormProps) {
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

  // Emit preview on every change, and once on mount
  useEffect(() => onPreviewChange?.(label), [label, onPreviewChange]);

  const handleFocusEnter = (e: React.FocusEvent<HTMLFormElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node)) onPreviewChange?.(label);
  };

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
      input?.focus();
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
    <form
      className={`panel${isActive ? " panel-active" : ""}`}
      onSubmit={handleSubmit}
      onFocus={handleFocusEnter}
      onPointerDown={() => onActivate?.()}
    >
      <h2>Create Your Own Label</h2>
      <label>
        Line 1
        <input ref={line1Ref} value={line1} onChange={(e) => setLine1(e.target.value)} required />
      </label>
      <TextFormatControls
        label="Line 1 size & alignment"
        format={line1Format}
        onChange={setLine1Format}
        maxSize={graphics?.maxFontSize.line1}
      />
      <label>
        Line 2
        <input ref={line2Ref} value={line2} onChange={(e) => setLine2(e.target.value)} />
      </label>
      <TextFormatControls
        label="Line 2 size & alignment"
        format={line2Format}
        onChange={setLine2Format}
        maxSize={graphics?.maxFontSize.line2}
      />

      {graphics?.warnings.map((w) => (
        <p key={w} className="label-warning" role="status">
          ⚠️ {w}
        </p>
      ))}

      <div className="symbol-section">
        <div className="field-row">
          <span>Use icons for</span>
          <div className="mode-toggle">
            {TARGETS.map((t) => (
              <button
                key={t.id}
                type="button"
                className={target === t.id ? "active" : ""}
                aria-pressed={target === t.id}
                onClick={() => setTarget(t.id)}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
        {target === "symbol" ? (
          <label className="list-item">
            <input
              type="checkbox"
              checked={severalSymbols}
              onChange={(e) => {
                setSeveralSymbols(e.target.checked);
                if (!e.target.checked) setSymbols((cur) => cur.slice(0, 1));
              }}
            />
            <span>Combine several symbols</span>
          </label>
        ) : (
          <p className="hint">
            Click an icon to insert it at the cursor. In the text it appears as <code>{"${Name}"}</code>.
          </p>
        )}

        <IconGallery title="Symbols" images={CLIPART_IMAGES} selected={selected} onPick={handlePick}>
          {target === "symbol" ? (
            <div className="symbol-cell">
              <button
                type="button"
                className={`symbol-item${symbols.length === 0 ? " selected" : ""}`}
                aria-pressed={symbols.length === 0}
                onClick={() => setSymbols([])}
                title="No symbol — text uses the full label width"
              >
                <svg viewBox="0 0 40 40" width="40" height="40">
                  <circle cx="20" cy="20" r="13" fill="none" stroke="#94a3b8" strokeWidth="3" />
                  <line x1="10.8" y1="29.2" x2="29.2" y2="10.8" stroke="#94a3b8" strokeWidth="3" />
                </svg>
                <span>None</span>
              </button>
            </div>
          ) : null}
        </IconGallery>
        <IconGallery title="Side views" images={screws} selected={selected} onPick={handlePick} />
        <label className="list-item">
          <input type="checkbox" checked={unthreadedShank} onChange={(e) => setUnthreadedShank(e.target.checked)} />
          <span>Partially unthreaded shank</span>
        </label>
        {customIcons.length > 0 ? (
          <IconGallery
            title="Your icons"
            images={customIcons}
            selected={selected}
            onPick={handlePick}
            onRemove={handleRemoveIcon}
          />
        ) : null}
        <div className="field-row">
          <button type="button" className="secondary" onClick={() => fileRef.current?.click()}>
            Import SVG icons
          </button>
          <span className="hint">Stored only in this browser</span>
          <input ref={fileRef} type="file" accept=".svg,image/svg+xml" multiple hidden onChange={handleImport} />
        </div>
        {importError ? <p className="error hint">{importError}</p> : null}
      </div>

      <div className="field-row">
        <span>Label Width</span>
        <div className="mode-toggle">
          {([1, 2, 3] as const).map((w) => (
            <button
              key={w}
              type="button"
              className={labelWidth === w ? "active" : ""}
              aria-pressed={labelWidth === w}
              onClick={() => setLabelWidth(w)}
              title={`${w}×  (${(37.8 + (w - 1) * 42).toFixed(1)} mm)`}
            >
              {w}×
            </button>
          ))}
        </div>
      </div>
      <button type="submit" value="stl" disabled={loading}>
        {loading ? "Generating..." : "Download STL"}
      </button>
      <div className="button-row">
        <button type="submit" value="png" className="secondary" disabled={loading} title="For label printers, e.g. 12 mm tape">
          Download PNG
        </button>
        <button type="submit" value="batch" className="secondary">
          Add to batch
        </button>
      </div>
    </form>
  );
}
