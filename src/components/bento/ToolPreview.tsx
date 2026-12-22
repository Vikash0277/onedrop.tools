import type { ToolPreview as Preview } from "@/config/tools";

export function ToolPreview({ preview }: { preview: Preview }) {
  return (
    <div className="tool-preview" aria-hidden="true" data-kind={preview.kind}>
      {renderPreview(preview)}
    </div>
  );
}

function renderPreview(preview: Preview) {
  switch (preview.kind) {
    case "equation":
      return (
        <div className="tp-eq">
          {preview.lines.map((line, index) => (
            <div
              key={`${line}-${index}`}
              className={index === preview.lines.length - 1 ? "tp-result" : "tp-line"}
            >
              {line}
            </div>
          ))}
        </div>
      );
    case "before-after":
      return (
        <div className="tp-ba">
          <span className="tp-ba-side">
            {preview.fromLabel && (
              <span className="tp-ba-label">{preview.fromLabel}</span>
            )}
            <span className="tp-from">{preview.from}</span>
          </span>
          <span className="tp-arrow">→</span>
          <span className="tp-ba-side">
            {preview.toLabel && (
              <span className="tp-ba-label">{preview.toLabel}</span>
            )}
            <span className="tp-to">{preview.to}</span>
          </span>
        </div>
      );
    case "mini-doc":
      return (
        <div className="tp-doc">
          <div className="tp-doc-title">{preview.title}</div>
          {Array.from({ length: preview.rows }).map((_, index) => (
            <div key={index} className="tp-doc-row" />
          ))}
          {preview.total && <div className="tp-doc-total">{preview.total}</div>}
          {preview.stamp && <div className="tp-doc-stamp">{preview.stamp}</div>}
        </div>
      );
    case "search":
      return (
        <div className="tp-search">
          <div className="tp-search-box">{preview.query}</div>
          <div className="tp-search-result">{preview.result}</div>
        </div>
      );
    case "badge":
      return (
        <div className="tp-badge" data-status={preview.status}>
          <span className="tp-badge-value">{preview.value}</span>
          <span className="tp-badge-mark">
            {preview.status === "ok" ? "✓" : "✕"}
          </span>
        </div>
      );
    case "pages":
      return (
        <div className="tp-pages">
          <span className="tp-page">{preview.from}</span>
          <span className="tp-arrow">→</span>
          <span className="tp-page">{preview.to}</span>
          {preview.label && <span className="tp-pages-label">{preview.label}</span>}
        </div>
      );
    case "snippet":
      return (
        <div className="tp-snippet">
          {preview.lines.map((line, index) => (
            <div key={`${line}-${index}`} className="tp-snippet-line">
              {line}
            </div>
          ))}
        </div>
      );
    case "swatches":
      return (
        <div className="tp-swatches">
          {preview.colors.map((color, index) => (
            <span
              key={`${color}-${index}`}
              className="tp-swatch"
              style={{ backgroundColor: color }}
            />
          ))}
        </div>
      );
    case "grid":
      return (
        <div className="tp-grid">
          {preview.cells.map((cell, index) => (
            <span
              key={`${cell}-${index}`}
              className="tp-grid-cell"
              data-on={cell === "1" ? "true" : "false"}
            />
          ))}
        </div>
      );
  }
}
