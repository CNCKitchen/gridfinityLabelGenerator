// The generator as a part of another page: cnckitchen.com/gridfinity-label-generator
// loads dist/embed/app.js and app.css and calls mount().
import ReactDOM from "react-dom/client";
import { Generator } from "./Generator";
import { configureHost } from "./services/host";

interface MountOptions {
  /** Where app.js is served from, with a trailing slash; the label files are next to it. */
  base: string;
  /** Keep the print sheet and imported icons in localStorage. Off unless the page asks for it. */
  remember?: boolean;
}

/** Draws the generator into `element`; returns a function that removes it. */
export function mount(element: HTMLElement, { base, remember = false }: MountOptions): () => void {
  configureHost({ assetBase: new URL(base, document.baseURI).href, remember });
  const root = ReactDOM.createRoot(element);
  root.render(<Generator />);
  return () => root.unmount();
}
