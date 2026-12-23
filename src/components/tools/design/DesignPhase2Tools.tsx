"use client";

import { useMemo, useState } from "react";
import { Check, Copy, Download, RefreshCw } from "lucide-react";
import { ResultActions } from "@/components/tools/developer/ResultActions";
import {
  buildMeshGradientCss,
  buildPlaceholderSvg,
  buildSvgPattern,
  generateColorShades,
  type MeshBlob,
  type SvgPatternKind,
} from "@/lib/engines/designPhase2";

const labelClass = "block text-xs font-medium text-[var(--text-secondary)]";
const inputClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-base text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
const selectClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
const secondaryButton =
  "inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-50";
const cardClass =
  "rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4";

export function ColorShadesGenerator() {
  const [hex, setHex] = useState("#16a34a");
  const [count, setCount] = useState(11);
  const [copiedHex, setCopiedHex] = useState<string | null>(null);

  const { shades, error } = useMemo(() => {
    try {
      return { shades: generateColorShades(hex, count), error: null };
    } catch (err) {
      return {
        shades: [],
        error: err instanceof Error ? err.message : "Invalid HEX color.",
      };
    }
  }, [hex, count]);

  const cssVars = useMemo(
    () => shades.map((s) => `  --color-${s.step}: ${s.hex};`).join("\n"),
    [shades]
  );

  const copyOne = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedHex(value);
      window.setTimeout(() => setCopiedHex(null), 1500);
    } catch {
      // Clipboard may be unavailable.
    }
  };

  return (
    <div className="space-y-4">
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-[var(--danger)] bg-[var(--danger-soft)] px-3.5 py-2.5 text-sm text-[var(--danger)]"
        >
          {error}
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-3 sm:items-end">
        <div className="space-y-1.5">
          <label htmlFor="shades-hex" className={labelClass}>
            Base HEX color
          </label>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={/^#[0-9a-fA-F]{6}$/.test(hex) ? hex : "#16a34a"}
              onChange={(e) => setHex(e.target.value)}
              aria-label="Pick base color"
              className="h-10 w-12 cursor-pointer rounded-lg border border-[var(--border-subtle)] bg-transparent"
            />
            <input
              id="shades-hex"
              type="text"
              value={hex}
              onChange={(e) => setHex(e.target.value)}
              className={inputClass}
            />
          </div>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="shades-count" className={labelClass}>
            Scale stops: {count}
          </label>
          <input
            id="shades-count"
            type="range"
            min={5}
            max={15}
            value={count}
            onChange={(e) => setCount(Number(e.target.value))}
            className="w-full accent-[var(--accent-primary)]"
          />
        </div>
        <div className="flex justify-end">
          <ResultActions value={cssVars} fileName="color-shades.css" mimeType="text/css" />
        </div>
      </div>

      <div className="grid gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
        {shades.map((stop) => (
          <button
            key={stop.step}
            type="button"
            onClick={() => void copyOne(stop.hex)}
            className={`${cardClass} flex items-center gap-3 text-left hover:border-[var(--border-strong)]`}
          >
            <span
              className="size-9 shrink-0 rounded-lg border border-[var(--border-subtle)]"
              style={{ backgroundColor: stop.hex }}
            />
            <div className="min-w-0 flex-1">
              <p className="text-xs text-[var(--text-muted)]">{stop.step}</p>
              <p className="truncate font-mono text-sm font-semibold text-[var(--text-primary)]">
                {stop.hex}
              </p>
            </div>
            {copiedHex === stop.hex ? (
              <Check className="size-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
            ) : (
              <Copy className="size-3.5 text-[var(--text-muted)]" aria-hidden="true" />
            )}
          </button>
        ))}
      </div>
    </div>
  );
}

const DEFAULT_BLOBS: MeshBlob[] = [
  { x: 18, y: 22, color: "#22c55e", spread: 52 },
  { x: 82, y: 20, color: "#0ea5e9", spread: 50 },
  { x: 75, y: 80, color: "#f59e0b", spread: 55 },
  { x: 22, y: 78, color: "#6366f1", spread: 48 },
];

export function MeshGradientGenerator() {
  const [baseColor, setBaseColor] = useState("#0f172a");
  const [blobs, setBlobs] = useState<MeshBlob[]>(DEFAULT_BLOBS);

  const css = useMemo(() => buildMeshGradientCss(baseColor, blobs), [baseColor, blobs]);

  const randomizePositions = () => {
    setBlobs((prev) =>
      prev.map((blob) => ({
        ...blob,
        x: Math.floor(Math.random() * 80) + 10,
        y: Math.floor(Math.random() * 80) + 10,
      }))
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex items-center gap-2">
          <label htmlFor="mesh-base" className={labelClass}>
            Base color
          </label>
          <input
            id="mesh-base"
            type="color"
            value={baseColor}
            onChange={(e) => setBaseColor(e.target.value)}
            className="h-9 w-11 cursor-pointer rounded-lg border border-[var(--border-subtle)] bg-transparent"
          />
        </div>
        <button type="button" onClick={randomizePositions} className={secondaryButton}>
          <RefreshCw className="size-3.5" aria-hidden="true" />
          Shuffle mesh positions
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {blobs.map((blob, idx) => (
          <div key={idx} className={`${cardClass} space-y-2`}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                Node {idx + 1}
              </span>
              <input
                type="color"
                value={blob.color}
                aria-label={`Mesh node ${idx + 1} color`}
                onChange={(e) =>
                  setBlobs((prev) =>
                    prev.map((b, i) => (i === idx ? { ...b, color: e.target.value } : b))
                  )
                }
                className="h-7 w-9 cursor-pointer rounded border border-[var(--border-subtle)] bg-transparent"
              />
            </div>
            <label className="block text-xs text-[var(--text-muted)]">
              Spread: {blob.spread}%
              <input
                type="range"
                min={25}
                max={75}
                value={blob.spread}
                onChange={(e) =>
                  setBlobs((prev) =>
                    prev.map((b, i) =>
                      i === idx ? { ...b, spread: Number(e.target.value) } : b
                    )
                  )
                }
                className="mt-1 w-full accent-[var(--accent-primary)]"
              />
            </label>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div
          className="min-h-56 rounded-2xl border border-[var(--border-subtle)]"
          style={{
            backgroundColor: baseColor,
            backgroundImage: blobs
              .map(
                (b) =>
                  `radial-gradient(at ${b.x}% ${b.y}%, ${b.color} 0px, transparent ${b.spread}%)`
              )
              .join(", "),
          }}
        />
        <div className={cardClass}>
          <div className="flex items-center justify-between gap-2">
            <span className={labelClass}>CSS output</span>
            <ResultActions value={css} fileName="mesh-gradient.css" mimeType="text/css" />
          </div>
          <pre className="mt-3 overflow-x-auto font-mono text-xs leading-relaxed text-[var(--text-primary)]">
            {css}
          </pre>
        </div>
      </div>
    </div>
  );
}

export function PlaceholderImageGenerator() {
  const [width, setWidth] = useState(800);
  const [height, setHeight] = useState(450);
  const [bgColor, setBgColor] = useState("#e2e8f0");
  const [textColor, setTextColor] = useState("#0f172a");
  const [label, setLabel] = useState("");

  const svg = useMemo(
    () => buildPlaceholderSvg({ width, height, bgColor, textColor, label }),
    [width, height, bgColor, textColor, label]
  );

  const downloadPng = () => {
    const img = new Image();
    const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(img, 0, 0);
        canvas.toBlob((pngBlob) => {
          if (pngBlob) {
            const pngUrl = URL.createObjectURL(pngBlob);
            const link = document.createElement("a");
            link.href = pngUrl;
            link.download = `placeholder-${width}x${height}.png`;
            link.click();
            URL.revokeObjectURL(pngUrl);
          }
        }, "image/png");
      }
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className="space-y-1.5">
          <label htmlFor="ph-w" className={labelClass}>
            Width (px)
          </label>
          <input
            id="ph-w"
            type="number"
            min={16}
            max={4000}
            value={width}
            onChange={(e) => setWidth(Math.max(16, Math.min(4000, Number(e.target.value) || 100)))}
            className={inputClass}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="ph-h" className={labelClass}>
            Height (px)
          </label>
          <input
            id="ph-h"
            type="number"
            min={16}
            max={4000}
            value={height}
            onChange={(e) => setHeight(Math.max(16, Math.min(4000, Number(e.target.value) || 100)))}
            className={inputClass}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="ph-label" className={labelClass}>
            Custom text (optional)
          </label>
          <input
            id="ph-label"
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder={`${width} × ${height}`}
            className={inputClass}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="ph-bg" className={labelClass}>
            Background
          </label>
          <input
            id="ph-bg"
            type="color"
            value={bgColor}
            onChange={(e) => setBgColor(e.target.value)}
            className="h-10 w-full cursor-pointer rounded-xl border border-[var(--border-subtle)] bg-transparent"
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="ph-fg" className={labelClass}>
            Text color
          </label>
          <input
            id="ph-fg"
            type="color"
            value={textColor}
            onChange={(e) => setTextColor(e.target.value)}
            className="h-10 w-full cursor-pointer rounded-xl border border-[var(--border-subtle)] bg-transparent"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <button type="button" onClick={downloadPng} className={secondaryButton}>
          <Download className="size-3.5" aria-hidden="true" />
          Download PNG
        </button>
        <ResultActions
          value={svg}
          fileName={`placeholder-${width}x${height}.svg`}
          mimeType="image/svg+xml"
        />
      </div>

      <div className={`${cardClass} flex items-center justify-center overflow-hidden`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`data:image/svg+xml;utf8,${encodeURIComponent(svg)}`}
          alt={`Placeholder ${width} by ${height}`}
          className="max-h-80 w-auto rounded-lg"
        />
      </div>
    </div>
  );
}

export function SvgPatternGenerator() {
  const [kind, setKind] = useState<SvgPatternKind>("dots");
  const [size, setSize] = useState(24);
  const [strokeWidth, setStrokeWidth] = useState(2);
  const [fgColor, setFgColor] = useState("#16a34a");
  const [bgColor, setBgColor] = useState("#f8fafc");
  const [opacity, setOpacity] = useState(0.35);

  const { svg, cssBackground } = useMemo(
    () => buildSvgPattern({ kind, size, strokeWidth, fgColor, bgColor, opacity }),
    [kind, size, strokeWidth, fgColor, bgColor, opacity]
  );

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <div className="space-y-1.5">
          <label htmlFor="pat-kind" className={labelClass}>
            Pattern
          </label>
          <select
            id="pat-kind"
            value={kind}
            onChange={(e) => setKind(e.target.value as SvgPatternKind)}
            className={selectClass}
          >
            <option value="dots">Dots</option>
            <option value="grid">Grid</option>
            <option value="diagonal">Diagonal lines</option>
            <option value="waves">Waves</option>
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="pat-size" className={labelClass}>
            Tile: {size}px
          </label>
          <input
            id="pat-size"
            type="range"
            min={10}
            max={80}
            value={size}
            onChange={(e) => setSize(Number(e.target.value))}
            className="w-full accent-[var(--accent-primary)]"
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="pat-stroke" className={labelClass}>
            Weight: {strokeWidth}
          </label>
          <input
            id="pat-stroke"
            type="range"
            min={1}
            max={8}
            step={0.5}
            value={strokeWidth}
            onChange={(e) => setStrokeWidth(Number(e.target.value))}
            className="w-full accent-[var(--accent-primary)]"
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="pat-op" className={labelClass}>
            Opacity: {opacity.toFixed(2)}
          </label>
          <input
            id="pat-op"
            type="range"
            min={0.1}
            max={1}
            step={0.05}
            value={opacity}
            onChange={(e) => setOpacity(Number(e.target.value))}
            className="w-full accent-[var(--accent-primary)]"
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="pat-fg" className={labelClass}>
            Pattern color
          </label>
          <input
            id="pat-fg"
            type="color"
            value={fgColor}
            onChange={(e) => setFgColor(e.target.value)}
            className="h-9 w-full cursor-pointer rounded-lg border border-[var(--border-subtle)] bg-transparent"
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="pat-bg" className={labelClass}>
            Background
          </label>
          <input
            id="pat-bg"
            type="color"
            value={bgColor}
            onChange={(e) => setBgColor(e.target.value)}
            className="h-9 w-full cursor-pointer rounded-lg border border-[var(--border-subtle)] bg-transparent"
          />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div
          className="min-h-52 rounded-2xl border border-[var(--border-subtle)]"
          style={{
            backgroundColor: bgColor,
            backgroundImage: `url("data:image/svg+xml,${encodeURIComponent(svg).replace(/'/g, "%27").replace(/"/g, "%22")}")`,
          }}
        />
        <div className={cardClass}>
          <div className="flex items-center justify-between gap-2">
            <span className={labelClass}>CSS background</span>
            <ResultActions value={cssBackground} fileName="svg-pattern.css" mimeType="text/css" />
          </div>
          <pre className="mt-3 max-h-44 overflow-auto font-mono text-xs text-[var(--text-primary)]">
            {cssBackground}
          </pre>
        </div>
      </div>
    </div>
  );
}
