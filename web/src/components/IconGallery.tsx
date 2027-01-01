import type { ReactNode } from "react";
import type { ImageAsset } from "../types/label";

/** Data URL of an icon cropped to its drawing. */
function thumbnail({ svg, viewBox }: ImageAsset): string {
  const cropped = svg
    .replace(/(<svg[^>]*?\s)viewBox="[^"]*"/, `$1viewBox="${viewBox}"`)
    .replace(/(<svg[^>]*?\s)width="[^"]*"/, '$1width="100"')
    .replace(/(<svg[^>]*?\s)height="[^"]*"/, '$1height="100"');
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(cropped)}`;
}

interface IconGalleryProps {
  title: string;
  /** Shown next to the title. */
  aside?: ReactNode;
  images: ImageAsset[];
  selected: string[];
  onPick: (image: ImageAsset) => void;
  onRemove?: (image: ImageAsset) => void;
  /** Cells before the images. */
  children?: ReactNode;
}

export function IconGallery({ title, aside, images, selected, onPick, onRemove, children }: IconGalleryProps) {
  return (
    <div role="group" aria-label={title}>
      <div className="chart-head">
        <h3>{title}</h3>
        {aside}
      </div>
      <div className="chart">
        {children}
        {images.map((image) => (
          <div key={image.id} className="chart-cell">
            <button type="button" aria-pressed={selected.includes(image.name)} onClick={() => onPick(image)}>
              <img src={thumbnail(image)} alt="" />
              <span>{image.name.replace(/ Shank$/, "")}</span>
            </button>
            {onRemove ? (
              <button type="button" className="chart-remove" onClick={() => onRemove(image)} aria-label={`Delete ${image.name}`} title="Delete">
                ×
              </button>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}
