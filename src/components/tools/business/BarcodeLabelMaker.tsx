"use client";

import { useMemo, useState } from "react";
import { Download } from "lucide-react";
import { encodeCode39 } from "@/lib/barcode";

export function BarcodeLabelMaker() {
  const [title, setTitle] = useState("");
  const [code, setCode] = useState("");
  const [price, setPrice] = useState("");
  const [barHeight, setBarHeight] = useState(64);

  const encoded = useMemo(
    () => (code.trim() ? encodeCode39(code, 2, 2.5) : null),
    [code]
  );
  const padX = 20;
  const svgWidth = Math.max(240, (encoded?.totalWidth ?? 0) + padX * 2);
  const svgHeight = barHeight + 68;

  // Exported SVG/PNG labels use fixed black-on-white print inks, not UI theme tokens.
  const downloadSvg = () => {
    if (!encoded) return;
    const barsSvg = encoded.bars
      .map(
        (b) =>
          `<rect x="${padX + b.x}" y="30" width="${b.width}" height="${barHeight}" fill="#09090b" />`
      )
      .join("");

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${svgWidth}" height="${svgHeight}" viewBox="0 0 ${svgWidth} ${svgHeight}">
      <rect width="100%" height="100%" fill="#ffffff" rx="8"/>
      <text x="${svgWidth / 2}" y="20" text-anchor="middle" font-family="sans-serif" font-size="12" font-weight="600" fill="#09090b">${title.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</text>
      ${barsSvg}
      <text x="${svgWidth / 2}" y="${30 + barHeight + 16}" text-anchor="middle" font-family="monospace" font-size="12" font-weight="700" fill="#09090b">${encoded.normalizedText}</text>
      <text x="${svgWidth / 2}" y="${30 + barHeight + 31}" text-anchor="middle" font-family="sans-serif" font-size="11" fill="#52525b">${price.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</text>
    </svg>`;

    const blob = new Blob([svg], { type: "image/svg+xml" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${encoded.normalizedText}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadPng = () => {
    if (!encoded) return;
    const scale = 2;
    const canvas = document.createElement("canvas");
    canvas.width = svgWidth * scale;
    canvas.height = svgHeight * scale;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.scale(scale, scale);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, svgWidth, svgHeight);

    ctx.fillStyle = "#09090b";
    ctx.font = "600 12px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(title, svgWidth / 2, 20);

    for (const bar of encoded.bars) {
      ctx.fillRect(padX + bar.x, 30, bar.width, barHeight);
    }

    ctx.font = "700 12px monospace";
    ctx.fillText(encoded.normalizedText, svgWidth / 2, 30 + barHeight + 16);

    ctx.fillStyle = "#52525b";
    ctx.font = "11px sans-serif";
    ctx.fillText(price, svgWidth / 2, 30 + barHeight + 31);

    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = `${encoded.normalizedText}.png`;
    a.click();
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
            SKU / Barcode Value (Code 39)
          </label>
          <input
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="SKU-1048-BLK"
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)]"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
            Product Title
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Organic Cotton Tee · M"
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)]"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
            Price / Subtitle
          </label>
          <input
            type="text"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="MRP ₹799"
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)]"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
            Bar Height ({barHeight}px)
          </label>
          <input
            type="range"
            min={36}
            max={100}
            value={barHeight}
            onChange={(e) => setBarHeight(Number(e.target.value))}
            className="mt-2.5 w-full accent-[var(--accent-primary)]"
          />
        </div>
      </div>

      {/* Live Label Preview */}
      <div className="flex min-w-0 flex-col items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-6 max-sm:p-3">
        <div className="max-w-full overflow-x-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--output-paper)] p-4 shadow-sm">
          <svg
            width={svgWidth}
            height={svgHeight}
            viewBox={`0 0 ${svgWidth} ${svgHeight}`}
            role="img"
            aria-label={
              encoded
                ? `Barcode label for ${encoded.normalizedText}`
                : "Barcode preview"
            }
          >
            {encoded && <text
              x={svgWidth / 2}
              y={20}
              textAnchor="middle"
              fontFamily="sans-serif"
              fontSize="12"
              fontWeight="600"
              fill="#09090b"
            >
              {title}
            </text>}
            {encoded?.bars.map((b, i) => (
              <rect
                key={`${b.x}-${i}`}
                x={padX + b.x}
                y={30}
                width={b.width}
                height={barHeight}
                fill="#09090b"
              />
            ))}
            {encoded && <text
              x={svgWidth / 2}
              y={30 + barHeight + 16}
              textAnchor="middle"
              fontFamily="monospace"
              fontSize="12"
              fontWeight="700"
              fill="#09090b"
            >
              {encoded.normalizedText}
            </text>}
            {encoded && <text
              x={svgWidth / 2}
              y={30 + barHeight + 31}
              textAnchor="middle"
              fontFamily="sans-serif"
              fontSize="11"
              fill="#52525b"
            >
              {price}
            </text>}
          </svg>
        </div>

        {!encoded && (
          <p className="mt-3 text-xs text-[var(--text-muted)]">
            Enter a SKU or barcode value to preview the label.
          </p>
        )}

        <div className="mt-5 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={downloadPng}
            disabled={!encoded}
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-[var(--accent-contrast)] transition hover:bg-[var(--accent-primary-hover)]"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Download PNG</span>
          </button>
          <button
            type="button"
            onClick={downloadSvg}
            disabled={!encoded}
            className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--border-strong)]"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Download SVG</span>
          </button>
        </div>
      </div>
    </div>
  );
}
