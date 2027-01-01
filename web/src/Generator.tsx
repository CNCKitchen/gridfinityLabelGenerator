import { useEffect, useMemo, useRef, useState } from "react";
import { LabelForm } from "./components/LabelForm";
import { PredefinedSelector } from "./components/PredefinedSelector";
import { PrintSheet } from "./components/PrintSheet";
import { addToBatch, loadBatch, loadBed, saveBatch, saveBed } from "./services/batchStore";
import { getPredefinedLabels } from "./services/catalog";
import { saveBlob } from "./services/download";
import { exportLabels, exportPlates, type ExportFile } from "./services/export";
import type { LabelInput } from "./types/label";
import "./generator.css";

type Tab = "custom" | "store";

/** The generator without a page around it: tabs, editor and print sheet. */
export function Generator() {
  const storeLabels = useMemo(getPredefinedLabels, []);
  const [tab, setTab] = useState<Tab>("custom");
  const [error, setError] = useState("");
  const [batch, setBatch] = useState(loadBatch);
  const [bed, setBed] = useState(loadBed);
  const [added, setAdded] = useState("");

  // Nothing is stored before the visitor changes something
  const loaded = useRef({ batch, bed });
  useEffect(() => {
    if (batch !== loaded.current.batch) saveBatch(batch);
  }, [batch]);
  useEffect(() => {
    if (bed !== loaded.current.bed) saveBed(bed);
  }, [bed]);
  useEffect(() => {
    if (!added) return;
    const timer = setTimeout(() => setAdded(""), 4000);
    return () => clearTimeout(timer);
  }, [added]);

  const download = async (file: Promise<ExportFile>) => {
    setError("");
    try {
      const { blob, name } = await file;
      saveBlob(blob, name);
    } catch (err) {
      setError(err instanceof Error ? err.message : "The download failed");
    }
  };
  const addLabels = (labels: LabelInput[]) => {
    setBatch((cur) => addToBatch(cur, labels));
    setAdded(labels.length === 1 ? `Added “${labels[0].title}”.` : `Added ${labels.length} labels.`);
  };
  const batchLabels = () => batch.flatMap((i) => Array<LabelInput>(i.count).fill(i.label));

  const tabs: { id: Tab; title: string }[] = [
    { id: "custom", title: "Your own label" },
    { id: "store", title: "CNC Kitchen hardware" },
  ];

  return (
    <div className="glg">
      <div className="tabs" role="tablist">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls={`panel-${t.id}`}
            onClick={() => setTab(t.id)}
          >
            {t.title}
          </button>
        ))}
      </div>

      {/* Both panels stay mounted so switching tabs keeps what was entered */}
      <div role="tabpanel" id="panel-custom" aria-labelledby="tab-custom" hidden={tab !== "custom"}>
        <LabelForm
          onGenerate={(label, format) => download(exportLabels([label], format))}
          onAddToBatch={(label) => addLabels([label])}
        />
      </div>
      <div role="tabpanel" id="panel-store" aria-labelledby="tab-store" hidden={tab !== "store"}>
        <PredefinedSelector
          labels={storeLabels}
          onGenerate={(selected) => download(exportLabels(selected, "stl"))}
          onAddToBatch={addLabels}
        />
      </div>

      <PrintSheet
        items={batch}
        onChange={setBatch}
        bed={bed}
        onBedChange={setBed}
        onExportPlates={() => download(exportPlates(batchLabels(), bed))}
        onExportLabels={(format) => download(exportLabels(batch.map((i) => i.label), format))}
      />
      <div className="toast" role="status">
        {added ? (
          <p>
            {added} <a href="#print-sheet">Show print sheet</a>
          </p>
        ) : null}
      </div>
      {error ? (
        <div className="toast toast-error" role="alert">
          <p>
            {error}{" "}
            <button type="button" className="text-button" onClick={() => setError("")}>
              Dismiss
            </button>
          </p>
        </div>
      ) : null}
    </div>
  );
}
