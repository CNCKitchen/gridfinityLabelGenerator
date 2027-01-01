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
  images: ImageAsset[];
  selected: string[];
  onPick: (image: ImageAsset) => void;
  onRemove?: (image: ImageAsset) => void;
  /** Shown before the images. */
  children?: React.ReactNode;
}

export function IconGallery({ title, images, selected, onPick, onRemove, children }: IconGalleryProps) {
  return (
    <div className="symbol-group" role="group" aria-label={title}>
      <span className="options-heading">{title}</span>
      <div className="symbol-picker">
        {children}
        {images.map((image) => (
          <div key={image.id} className="symbol-cell">
            <button
              type="button"
              className={`symbol-item${selected.includes(image.name) ? " selected" : ""}`}
              aria-pressed={selected.includes(image.name)}
              onClick={() => onPick(image)}
              title={image.name}
            >
              <img src={thumbnail(image)} alt="" width="40" height="40" />
              <span>{image.name}</span>
            </button>
            {onRemove ? (
              <button
                type="button"
                className="symbol-remove"
                onClick={() => onRemove(image)}
                aria-label={`Delete ${image.name}`}
                title="Delete from this browser"
              >
                ×
              </button>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}
