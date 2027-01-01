import { useEffect, useState } from "react";
import { BatchPanel } from "./components/BatchPanel";
import { LabelForm } from "./components/LabelForm";
import { LabelPreview } from "./components/LabelPreview";
import { PredefinedSelector } from "./components/PredefinedSelector";
import { addToBatch, loadBatch, loadBed, saveBatch, saveBed } from "./services/batchStore";
import { fetchPredefined } from "./services/catalog";
import { saveBlob } from "./services/download";
import { exportLabels, exportPlates, type ExportFile } from "./services/export";
import type { LabelInput, PredefinedLabel } from "./types/label";

export function App() {
  const [labels, setLabels] = useState<PredefinedLabel[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [previewLabel, setPreviewLabel] = useState<LabelInput | null>(null);
  const [batch, setBatch] = useState(loadBatch);
  const [bed, setBed] = useState(loadBed);
  const [activePanel, setActivePanel] = useState<"custom" | "predefined">("custom");

  useEffect(() => {
    const run = async () => {
      try {
        setLabels(await fetchPredefined());
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load predefined labels");
      } finally {
        setLoading(false);
      }
    };

    run();
  }, []);

  useEffect(() => saveBatch(batch), [batch]);
  useEffect(() => saveBed(bed), [bed]);

  const download = async (file: Promise<ExportFile>) => {
    setError("");
    try {
      const { blob, name } = await file;
      saveBlob(blob, name);
    } catch (err) {
      setError(err instanceof Error ? err.message : "The download failed");
    }
  };
  const addLabels = (added: LabelInput[]) => setBatch((cur) => addToBatch(cur, added));
  const batchLabels = () => batch.flatMap((i) => Array<LabelInput>(i.count).fill(i.label));

  return (
    <main className="app">
      <a href="https://geni.us/CNCStoreLabelGen" target="_blank" rel="noopener noreferrer">
        <img src={`${import.meta.env.BASE_URL}header.jpg`} alt="CNC Kitchen" className="header-banner" />
      </a>
      <header>
        <h1>Gridfinity Label Generator (Beta)</h1>
      </header>

      <div className="info-box">
        <p>
          Labels are designed for{" "}
          <a href="https://www.printables.com/model/592545-gridfinity-bin-with-printable-label-by-pred-parame" target="_blank" rel="noopener noreferrer">
            the Gridfinity Bin with Printable Label by Pred
          </a>
          . Print at <strong>0.2 mm layer height</strong> with a{" "}
          <strong>color change in layer 3</strong> for best contrast.{" "}
          The <strong>Arachne wall generator</strong> is recommended for sharper detail.
        </p>
        <p>
          Includes pre-defined labels for all <strong>CNC Kitchen fasteners &amp; inserts</strong>.
        </p>
        <p className="info-beta">
          ⚠️ This is a <strong>beta</strong> — found a bug or want a new feature?{" "}
          Open an issue on{" "}
          <a href="https://github.com/CNCKitchen/gridfinityLabelGenerator/issues" target="_blank" rel="noopener noreferrer">GitHub</a>{" "}
          or comment on{" "}
          <a href="https://www.printables.com/model/1635048-gridfinity-label-generator-web-app" target="_blank" rel="noopener noreferrer">Printables</a>.
        </p>
      </div>

      {loading ? <p>Loading predefined labels...</p> : null}
      {error ? <p className="error" role="alert">{error}</p> : null}

      <section className="panel preview-panel">
        <LabelPreview label={previewLabel} />
      </section>

      <div className="layout">
        <LabelForm
          onGenerate={(label, format) => download(exportLabels([label], format))}
          onAddToBatch={(label) => addLabels([label])}
          onPreviewChange={setPreviewLabel}
          isActive={activePanel === "custom"}
          onActivate={() => setActivePanel("custom")}
        />
        <div className="column">
          <PredefinedSelector
            labels={labels}
            onGenerate={(selected) => download(exportLabels(selected, "stl"))}
            onAddToBatch={addLabels}
            onPreviewChange={setPreviewLabel}
            isActive={activePanel === "predefined"}
            onActivate={() => setActivePanel("predefined")}
          />
          <BatchPanel
            items={batch}
            onChange={setBatch}
            bed={bed}
            onBedChange={setBed}
            onExportPlates={() => download(exportPlates(batchLabels(), bed))}
            onExportLabels={(format) => download(exportLabels(batch.map((i) => i.label), format))}
          />
        </div>
      </div>
    </main>
  );
}
